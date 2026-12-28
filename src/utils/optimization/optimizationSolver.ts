import type { ManagerOptions, SocketOptions } from "socket.io-client";

import type { ApiResponse, Grid } from "@/store/grid/gridStore";
import type { OptimizeWarningReason } from "@/store/ui/uiStore";
import { WS_URL } from "@/constants";
import { usePlatformStore } from "@/store/app/platformStore";
import { useGridStore } from "@/store/grid/gridStore";
import { resolveSolveQuality, sessionCoordinator } from "@/store/sessionCoordinator";
import { useTechStore } from "@/store/tech/techStore";
import { useUiStore } from "@/store/ui/uiStore";
import { sendEvent } from "@/utils/analytics/tracking";
import { scrollGridIntoView } from "@/utils/browser/scrollGridIntoView";
import { Logger } from "@/utils/system/monitoring";

/** Maximum number of silent transport retries before surfacing the error dialog. */
const MAX_TRANSPORT_RETRIES = 2;

/** Transient transport-level errors retried silently before surfacing an error. */
const TRANSPORT_ERROR_MESSAGES = new Set(["timeout", "websocket error"]);

/**
 * Standard configuration options for the production Socket.IO solver adapter.
 *
 * @category Utilities
 */
const SOCKET_OPTIONS: Partial<ManagerOptions & SocketOptions> = {
	forceNew: true,
	reconnection: false,
	timeout: 20000,
	transports: ["websocket", "polling"],
};

/**
 * Optional dependency overrides accepted by {@link createOptimizationSolver}.
 *
 * @see {@link createOptimizationSolver}
 *
 * @category Utilities
 */
export interface OptimizationSolverDeps {
	/** Transport adapter factory (defaults to lazy Socket.IO connection). */
	createTransport?: SolverTransportPort;
	/** Lazy viewport check determining whether intermediate grid updates are streamed. */
	isLargeViewport?: () => boolean;
	/** Viewport scroll callback triggered when a solve starts. */
	scrollToGrid?: (options?: { skipOnLargeScreens?: boolean }) => void;
	/** Analytics event emitter (defaults to `sendEvent`). */
	trackEvent?: typeof sendEvent;
}

/**
 * Minimal socket connection contract required by the Optimization Solver seam.
 *
 * @see {@link SolverTransportPort}
 *
 * @category Utilities
 */
export interface SolverConnection {
	/** Whether the transport connection is currently open. */
	readonly connected: boolean;
	/** Disconnects the underlying transport connection. */
	disconnect: () => void;
	/** Emits a named event payload to the solver backend. */
	emit: (event: string, payload: unknown) => void;
	/** Removes all registered event listeners. */
	off: () => void;
	/** Subscribes to recurring events from the solver backend. */
	on: (event: string, listener: (...args: unknown[]) => void) => void;
	/** Subscribes once to a named event from the solver backend. */
	once: (event: string, listener: (...args: unknown[]) => void) => void;
}

/**
 * Factory port that opens a {@link SolverConnection} for an optimization solve.
 *
 * @see {@link createOptimizationSolver}
 *
 * @category Utilities
 */
type SolverTransportPort = () => Promise<null | SolverConnection>;

/**
 * Creates a deep Optimization Solver module governing Technology Category solve execution
 * behind an injectable transport seam.
 *
 * @remarks
 * Owns single-flight locking, full-grid Slot Restriction shake checks, pre-solve
 * Technology Reset, silent transport retries, wire normalization, Pattern No Fit /
 * Supercharged No Fit warning transitions, Forced Solve re-dispatch, Photonix Core Override
 * analytics, atomic commits via {@link sessionCoordinator}, and automatic cancellation
 * whenever `useUiStore.sessionRevision` advances (Platform Type switch or Session Reset).
 *
 * @param [deps] - Optional dependency overrides for transport and viewport adapters.
 *
 * @returns Imperative solver interface (`optimize`, `forceCurrentWarningOptimize`, `clearOptimizationWarning`, `cancelOptimization`).
 *
 * @see {@link OptimizationSolverDeps}
 * @see {@link optimizationSolver}
 * @see {@link ./optimizationSolver.test.ts Tests}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const solver = createOptimizationSolver({ createTransport: fakeTransport });
 * await solver.optimize("pulse");
 * // dispatches solve through fakeTransport and commits result to stores
 * ```
 */
export function createOptimizationSolver(deps: OptimizationSolverDeps = {}) {
	const createTransport = deps.createTransport ?? createSocketIoTransport;
	const isLargeViewport = deps.isLargeViewport ?? defaultIsLargeViewport;
	const scrollToGrid = deps.scrollToGrid ?? scrollGridIntoView;
	const trackEvent: typeof sendEvent = (event) =>
		deps.trackEvent ? deps.trackEvent(event) : sendEvent(event);

	let isOptimizingActive = false;
	let activeCancel: (() => void) | null = null;

	const cancelOptimization = (): void => {
		if (activeCancel) {
			activeCancel();
		}
	};

	const clearOptimizationWarning = (): void => {
		useUiStore.getState().setPatternNoFitTech(null);
	};

	const optimize = async (tech: string, forced: boolean = false): Promise<void> => {
		performance.mark("optimize-start");
		const solveStartMs = performance.now();

		if (isOptimizingActive) {
			Logger.warn("Optimization already in progress, ignoring request");

			return;
		}

		const initialGridState = useGridStore.getState();
		const isGridFull = Boolean(initialGridState.isGridFull);
		const hasTechInGrid = Boolean(initialGridState.activeTechs?.has?.(tech));
		const isCustomGrid =
			initialGridState.isDefaultGrid !== undefined ? !initialGridState.isDefaultGrid : false;

		if (isGridFull && !hasTechInGrid) {
			useUiStore.getState().triggerShake();

			return;
		}

		sessionCoordinator.resetTechnology(tech, { preserveHover: true });

		const { grid, setGrid } = useGridStore.getState();
		const { activeGroups, checkedModules, techGroups } = useTechStore.getState();
		const ship = usePlatformStore.getState().selectedPlatform;
		const availableModules = checkedModules[tech] || [];
		const solveType = techGroups[tech]?.length > 1 ? activeGroups[tech] : undefined;
		const startSessionRevision = useUiStore.getState().sessionRevision;

		isOptimizingActive = true;
		useUiStore.getState().setSolving(true);
		scrollToGrid({ skipOnLargeScreens: true });

		Logger.info(`Optimization started for ${tech}`, {
			forced,
			platform: ship,
			tech,
		});

		let isCleaningUp = false;
		let currentSocket: null | SolverConnection = null;

		const cleanupSocket = () => {
			if (currentSocket) {
				currentSocket.off();
				currentSocket.disconnect();
				currentSocket = null;
			}
		};

		let unsubscribeRevision = () => {};

		const finishSolve = () => {
			if (isCleaningUp) return;
			isCleaningUp = true;
			unsubscribeRevision();
			cleanupSocket();
			isOptimizingActive = false;
			activeCancel = null;
			useUiStore.getState().setSolving(false);
		};

		unsubscribeRevision = useUiStore.subscribe((state) => {
			const isFatalError =
				state.optimizeStatus.type === "error" && state.optimizeStatus.severity === "fatal";

			if (state.sessionRevision !== startSessionRevision || isFatalError) {
				Logger.info(
					isFatalError ?
						`Cancelling active optimization for ${tech} due to fatal error`
					:	`Cancelling active optimization for ${tech} due to session change`,
				);
				finishSolve();
			}
		});

		activeCancel = finishSolve;

		const connectAndSolve = async (retryCount: number): Promise<void> => {
			const nextSocket = await createTransport();

			if (isCleaningUp) {
				nextSocket?.off();
				nextSocket?.disconnect();

				return;
			}

			if (!nextSocket) {
				useUiStore
					.getState()
					.setShowError(
						true,
						"recoverable",
						new Error("Failed to initialize WebSocket connection"),
					);
				finishSolve();

				return;
			}

			currentSocket = nextSocket;

			currentSocket.on("progress", (rawData: unknown) => {
				if (isCleaningUp) return;
				const data = rawData as {
					best_grid?: Grid;
					bestGrid?: Grid;
					progress_percent?: number;
					progressPercent?: number;
				};
				const bestGrid = data.best_grid ?? data.bestGrid;
				const progressPercent = data.progress_percent ?? data.progressPercent ?? 0;
				useUiStore.getState().setProgressPercent(progressPercent);
				if (bestGrid) setGrid(bestGrid);
			});

			currentSocket.once("optimization_result", (rawData: unknown) => {
				if (isCleaningUp) return;
				const data = rawData as Record<string, unknown>;
				const translatedData = parseOptimizationResult(data);

				if (translatedData) {
					const isSuperchargedNoFit =
						translatedData.solveMethod === "Supercharged No Fit";
					const isPlacementWarning =
						(translatedData.solveMethod === "Pattern No Fit" || isSuperchargedNoFit)
						&& !forced;

					if (isPlacementWarning) {
						const nextWarningReason: OptimizeWarningReason =
							isSuperchargedNoFit ? "supercharged_no_fit" : "pattern_no_fit";

						Logger.info(`Optimization "${translatedData.solveMethod}" for ${tech}`, {
							platform: usePlatformStore.getState().selectedPlatform,
							tech,
						});
						useUiStore.getState().setPatternNoFitTech(tech, nextWarningReason);
						trackEvent({
							action: "no_fit_warning",
							category: "ui",
							module_count: availableModules.length,
							nonInteraction: false,
							platform: usePlatformStore.getState().selectedPlatform,
							reason: nextWarningReason,
							tech: resolveAnalyticsTechName(tech, checkedModules),
						});
					} else {
						performance.mark("optimize-complete");
						const measureEntry = performance.measure(
							"optimize-to-complete",
							"optimize-start",
							"optimize-complete",
						) as PerformanceMeasure | undefined;
						const solveDurationMs = Math.max(
							0,
							Math.round(measureEntry?.duration ?? performance.now() - solveStartMs),
						);

						const currentStatus = useUiStore.getState().optimizeStatus;

						if (currentStatus.type === "warning" && currentStatus.tech === tech) {
							useUiStore.getState().setPatternNoFitTech(null);
						}

						Logger.info(`Optimization complete for ${tech}`, {
							bonus: translatedData.maxBonus,
							method: translatedData.solveMethod,
							tech,
						});

						sessionCoordinator.commitOptimizationResult(translatedData, tech);
						const techState = useTechStore.getState();
						const gridAfterCommit = useGridStore.getState();
						const gaTech = resolveAnalyticsTechName(tech, techState.checkedModules);

						if (translatedData.grid) {
							trackEvent({
								action: "optimize_tech",
								active_tech_count: gridAfterCommit.activeTechs?.size ?? 1,
								bonus_status: resolveSolveQuality(translatedData.maxBonus),
								category: "ui",
								forced,
								is_custom_grid: isCustomGrid,
								is_custom_modules:
									techState.isDefaultModuleSelection !== undefined ?
										!techState.isDefaultModuleSelection
									:	false,
								max_bonus:
									typeof translatedData.maxBonus === "number" ?
										Math.round(translatedData.maxBonus)
									:	undefined,
								module_count: availableModules.length,
								nonInteraction: false,
								platform: usePlatformStore.getState().selectedPlatform,
								solve_duration_ms: solveDurationMs,
								solve_method: translatedData.solveMethod,
								...(solveType ? { solve_type: solveType } : {}),
								supercharged:
									typeof translatedData.maxBonus === "number"
									&& translatedData.maxBonus > 100,
								tech: gaTech,
							});
						}
					}
				} else {
					Logger.error("Invalid API response format", undefined, { data });
					useUiStore
						.getState()
						.setShowError(
							true,
							"recoverable",
							new Error("Invalid API response format"),
						);
				}

				finishSolve();
			});

			const handleError = (err: unknown) => {
				if (isCleaningUp) return;

				const errMessage = err instanceof Error ? err.message : String(err);
				const isTransportError = TRANSPORT_ERROR_MESSAGES.has(errMessage);

				if (isTransportError && retryCount < MAX_TRANSPORT_RETRIES) {
					Logger.warn(
						`Optimization transport failure for ${tech} — retrying (${retryCount + 1}/${MAX_TRANSPORT_RETRIES})`,
						{ error: errMessage },
					);
					cleanupSocket();
					void connectAndSolve(retryCount + 1);

					return;
				}

				Logger.error(`Optimization WebSocket error for ${tech}`, err);
				const normalizedError = err instanceof Error ? err : new Error(String(err));
				useUiStore.getState().setShowError(true, "recoverable", normalizedError);
				finishSolve();
			};

			currentSocket.once("connect_error", handleError);
			currentSocket.once("error", handleError);

			currentSocket.on("disconnect", (rawReason: unknown) => {
				const reason = String(rawReason);

				if (reason === "io client disconnect" || isCleaningUp) {
					return;
				}

				if (reason === "transport close") {
					Logger.info("Socket disconnected during optimization (transport close)", {
						reason,
					});
					finishSolve();

					return;
				}

				Logger.warn("Socket disconnected during optimization", { reason });
				handleError(new Error(`Disconnected: ${reason}`));
			});

			const emitOptimize = () => {
				if (!currentSocket || isCleaningUp) return;

				currentSocket.emit("optimize", {
					available_modules: availableModules,
					forced,
					grid,
					send_grid_updates: isLargeViewport(),
					ship,
					solve_type: solveType,
					tech,
				});
			};

			if (currentSocket.connected) {
				emitOptimize();
			} else {
				currentSocket.once("connect", emitOptimize);
			}
		};

		await connectAndSolve(0);
	};

	const forceCurrentWarningOptimize = async (): Promise<void> => {
		const status = useUiStore.getState().optimizeStatus;

		if (status.type === "warning") {
			await optimize(status.tech, true);
		}
	};

	return {
		cancelOptimization,
		clearOptimizationWarning,
		forceCurrentWarningOptimize,
		optimize,
	};
}

/**
 * Resolves the analytics identifier for a Technology Category based on its active Module Selection.
 *
 * @remarks
 * Maps Pulse Engine (`"pulse"`) layouts containing the Photonix Core (`"PC"`) module to
 * `"photonix"` so solver telemetry and `/userstats/` charts attribute Photonix Core Override
 * solves distinctly from standard Pulse Engine solves.
 *
 * @param tech - Technology Category identifier.
 * @param checkedModules - Map of Technology Category identifiers to checked module IDs.
 *
 * @returns `"photonix"` for Photonix Core Override, otherwise `tech`.
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * resolveAnalyticsTechName("pulse", { pulse: ["PC", "PE"] });
 * // returns "photonix"
 * ```
 */
export function resolveAnalyticsTechName(
	tech: string,
	checkedModules: Record<string, string[] | undefined>,
): string {
	return tech === "pulse" && checkedModules[tech]?.includes("PC") ? "photonix" : tech;
}

/**
 * Production Socket.IO adapter implementing {@link SolverTransportPort}.
 */
async function createSocketIoTransport(): Promise<null | SolverConnection> {
	try {
		Logger.info("Creating new WebSocket connection", { url: WS_URL });

		const socketModule = await import("socket.io-client");

		if (typeof socketModule?.io !== "function") {
			return new Promise<never>(() => {});
		}

		return socketModule.io(WS_URL, SOCKET_OPTIONS) as unknown as SolverConnection;
	} catch (error) {
		Logger.error("Failed to create WebSocket instance", error);

		return null;
	}
}

/**
 * Default lazy viewport width probe (`>= 1024px`) without live `matchMedia` listeners.
 */
function defaultIsLargeViewport(): boolean {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
		return false;
	}

	return window.matchMedia("(min-width: 1024px)").matches;
}

/**
 * Runtime guard validating that a translated payload matches {@link ApiResponse}.
 */
function isApiResponse(value: unknown): value is ApiResponse {
	if (value === null || typeof value !== "object") return false;
	const obj = value as Record<string, unknown>;
	if (typeof obj.solveMethod !== "string") return false;

	if (obj.grid !== null) {
		if (typeof obj.grid !== "object" || !obj.grid) return false;
		const gridCandidate = obj.grid as Record<string, unknown>;
		if (!Array.isArray(gridCandidate.cells) || typeof gridCandidate.width !== "number")
			return false;
	}

	if (obj.maxBonus !== undefined && typeof obj.maxBonus !== "number") return false;
	if (obj.solvedBonus !== undefined && typeof obj.solvedBonus !== "number") return false;

	return true;
}

/**
 * Normalizes a raw `optimization_result` payload from snake_case or camelCase into {@link ApiResponse}.
 */
function parseOptimizationResult(data: Record<string, unknown>): ApiResponse | null {
	const translatedData: ApiResponse = {
		grid: data.grid as ApiResponse["grid"],
		maxBonus: (data.maxBonus ?? data.max_bonus) as number,
		solvedBonus: (data.solvedBonus ?? data.solved_bonus) as number,
		solveMethod: (data.solveMethod ?? data.solve_method) as string,
	};

	return isApiResponse(translatedData) ? translatedData : null;
}

/**
 * Default singleton Optimization Solver wired to the production Socket.IO adapter.
 *
 * @see {@link createOptimizationSolver}
 *
 * @category Utilities
 */
export const optimizationSolver = createOptimizationSolver();
