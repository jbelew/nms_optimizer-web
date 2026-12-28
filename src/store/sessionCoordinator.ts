import type { RecommendedBuild, TechTree, TechTreeItem } from "@/types/tech";
import type { SaveBuildParams } from "@/utils/build/buildSerializer";
import type { BuildFile } from "@/utils/validation/dataValidation";
import { API_URL } from "@/constants";
import { sendEvent } from "@/utils/analytics/tracking";
import { apiCall } from "@/utils/api/network";
import { Logger } from "@/utils/system/monitoring";
import { getTechTreeMaps } from "@/utils/tech/techTreeUtils";
import { isValidRecommendedBuild } from "@/utils/validation/dataValidation";

import type { ApiResponse, Grid } from "./grid/gridStore";
import type { BonusStatusData } from "./tech/techStore";
import { usePlatformStore } from "./app/platformStore";
import { assignModuleToCell } from "./grid/gridFactories";
import { deserialize, serialize } from "./grid/gridSerializer";
import { createEmptyCell, createGrid, resetCellContent, useGridStore } from "./grid/gridStore";
import { useTechStore } from "./tech/techStore";
import { useUiStore } from "./ui/uiStore";

/**
 * External dependencies injected into {@link createSessionCoordinator}.
 *
 * @see {@link createSessionCoordinator}
 *
 * @category State
 */
export interface SessionCoordinatorDeps {
	/** Fetches the Technology Category catalog for a given Platform Type identifier. */
	fetchTechTree?: (shipType: string) => Promise<TechTree>;
}

/**
 * Orchestrates the calculation of bonus status data based on max bonus.
 *
 * @remarks
 * Delegates Solve Quality classification to {@link resolveSolveQuality} and computes
 * the rounded percentage delta from `100%`.
 *
 * @param maxBonus - The maximum bonus value to evaluate.
 *
 * @returns The calculated icon and percentage.
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const status = computeBonusStatus(105);
 * // returns { icon: "lightning", percent: 5 }
 * ```
 */
export function computeBonusStatus(maxBonus: number): BonusStatusData {
	const roundedMaxBonus = Math.round(maxBonus * 100) / 100;
	const quality = resolveSolveQuality(roundedMaxBonus);

	if (quality === "insufficient_space") {
		const percent = Math.round((100 - roundedMaxBonus) * 100) / 100;

		return { icon: "warning", percent };
	}

	if (quality === "standard") {
		return { icon: "check", percent: 0 };
	}

	const percent = Math.round((roundedMaxBonus - 100) * 100) / 100;

	return { icon: "lightning", percent };
}

/**
 * Creates a workspace session coordinator backed by the active Zustand stores and an
 * injectable TechTree catalog fetcher.
 *
 * @remarks
 * Centralizes every cross-store workspace transition: TechTree hydration, atomic
 * Platform Type switches, Session Reset, Technology Reset, Recommended Builds,
 * optimization result commits, Build File snapshot/restore, and Shared Grid codecs.
 *
 * @param [deps] - Optional dependency overrides (primarily used for in-memory test adapters).
 *
 * @returns Coordinator instance with multi-store transaction methods.
 *
 * @see {@link SessionCoordinatorDeps}
 * @see {@link sessionCoordinator}
 * @see {@link ./sessionCoordinator.test.ts Tests}
 *
 * @category State
 *
 * @example
 * ```ts
 * const coordinator = createSessionCoordinator({ fetchTechTree: fakeFetcher });
 * // returns coordinator bound to real stores with an injectable catalog adapter
 * ```
 */
export function createSessionCoordinator(deps: SessionCoordinatorDeps = {}) {
	const fetchCatalog = deps.fetchTechTree ?? fetchTechTreeAsync;

	const coordinator = {
		/**
		 * Validates and applies one of the Recommended Builds to the workspace grid.
		 *
		 * @param build - Recommended Build configuration to apply.
		 * @param techTree - Complete technology tree payload for module lookup.
		 *
		 * @returns `true` if valid and applied to `useGridStore`; otherwise `false`.
		 */
		applyRecommendedBuild(build: RecommendedBuild, techTree: TechTree): boolean {
			if (!isValidRecommendedBuild(build)) {
				Logger.error("Invalid RecommendedBuild object received:", undefined, { build });

				return false;
			}

			if (!build.layout || build.layout.length === 0) {
				return false;
			}

			const { modulesMap } = getTechTreeMaps(techTree);
			const newGrid = createGrid(10, 6);
			const layout = build.layout as (null | {
				active?: boolean;
				adjacency_bonus?: number;
				module?: null | string;
				supercharged?: boolean;
				tech?: null | string;
			})[][];

			for (let r = 0; r < layout.length; r++) {
				for (let c = 0; c < layout[r].length; c++) {
					const cellData = layout[r][c];

					if (cellData) {
						const cell = createEmptyCell(
							cellData.supercharged ?? false,
							cellData.active ?? true,
						);

						cell.tech = cellData.tech ?? null;
						cell.module = cellData.module ?? null;

						if (cellData.tech && cellData.module) {
							const module = modulesMap.get(`${cellData.tech}/${cellData.module}`);

							if (module) {
								assignModuleToCell(cell, module);
							} else {
								resetCellContent(cell);
							}
						}

						cell.adjacency_bonus = cellData.adjacency_bonus ?? 0.0;
						newGrid.cells[r][c] = cell;
					} else {
						newGrid.cells[r][c] = createEmptyCell();
					}
				}
			}

			useGridStore.getState().setGrid(newGrid);

			return true;
		},

		/**
		 * Commits an optimization solve result atomically across grid and technology stores.
		 *
		 * @param data - Optimization result returned by the solver.
		 * @param tech - Technology Category identifier (e.g., `"pulse"`).
		 *
		 * @returns Side-effects only.
		 */
		commitOptimizationResult(data: ApiResponse, tech: string): void {
			const gridStore = useGridStore.getState();
			const techStore = useTechStore.getState();

			gridStore.setResult(data);

			if (data?.grid) {
				gridStore.setGrid(data.grid);
			}

			if (data) {
				const status = computeBonusStatus(data.maxBonus);

				techStore.setTechResult(tech, {
					bonusStatus: status,
					maxBonus: data.maxBonus,
					solvedBonus: data.solvedBonus,
					solveMethod: data.solveMethod,
				});
			}
		},

		/**
		 * Fetches the active Platform Type's TechTree, decodes a Shared Grid token using the
		 * pure codec, and commits the resulting colors and grid layout.
		 *
		 * @param serializedGrid - Encoded Shared Grid token from the `grid` query parameter.
		 *
		 * @returns Resolves when deserialization and store updates complete.
		 */
		async deserializeSharedGrid(serializedGrid: string): Promise<void> {
			const targetPlatform = usePlatformStore.getState().selectedPlatform;
			const techTreeData = await fetchCatalog(targetPlatform);
			const decoded = deserialize(serializedGrid, techTreeData);

			if (decoded) {
				useTechStore.getState().setTechColors(decoded.techColors);
				const gridStore = useGridStore.getState();
				gridStore.setGrid(decoded.grid);
				gridStore.setIsSharedGrid(true);
				sendEvent({
					action: "load_build",
					category: "engagement",
					method: "shared_url",
					nonInteraction: true,
					platform: targetPlatform,
				});
			} else {
				Logger.warn("Deserialization failed, grid not set.");
			}
		},

		/**
		 * Extracts a complete multi-store snapshot of the active build for Build File export.
		 *
		 * @param buildName - Display name assigned to the saved build.
		 *
		 * @returns Snapshot ready for `buildSerializer.saveBuild`.
		 */
		getBuildSnapshot(buildName: string): SaveBuildParams {
			const gridStoreState = useGridStore.getState();
			const techStoreState = useTechStore.getState();
			const platformStoreState = usePlatformStore.getState();

			return {
				buildName,
				gridState: {
					grid: gridStoreState.grid,
					gridFixed: gridStoreState.gridFixed,
					initialGridDefinition: gridStoreState.initialGridDefinition,
					isSharedGrid: gridStoreState.isSharedGrid,
					result: gridStoreState.result,
					superchargedFixed: gridStoreState.superchargedFixed,
				},
				shipType: platformStoreState.selectedPlatform,
				techState: {
					bonusStatus: techStoreState.bonusStatus,
					checkedModules: techStoreState.checkedModules,
					maxBonus: techStoreState.maxBonus,
					solvedBonus: techStoreState.solvedBonus,
					solveMethod: techStoreState.solveMethod,
				},
			};
		},

		/**
		 * Generates a shareable URL containing the active Platform Type and encoded Shared Grid token.
		 *
		 * @returns Shareable URL string.
		 */
		getShareUrl(): string {
			const { grid } = useGridStore.getState();
			const { selectedPlatform } = usePlatformStore.getState();
			const serializedGrid = serialize(grid);

			try {
				const url = new URL(window.location.href);
				url.searchParams.set("grid", serializedGrid);
				url.searchParams.set("platform", selectedPlatform);

				return url.toString();
			} catch (error) {
				Logger.warn("sessionCoordinator: Failed to create share URL", { error });

				return `/?platform=${selectedPlatform}&grid=${encodeURIComponent(serializedGrid)}`;
			}
		},

		/**
		 * Hydrates the fetched TechTree into `useTechStore`, initializes the Default Grid Layout
		 * when no modules are placed, and clears the TechTree loading flag.
		 *
		 * @param data - Fetched `TechTree` payload.
		 * @param [maps] - Optional precomputed result of `getTechTreeMaps(data)`.
		 *
		 * @returns Side-effects only.
		 */
		hydrateTechTree(data: TechTree, maps?: ReturnType<typeof getTechTreeMaps>): void {
			if (!data || Object.keys(data).length === 0) {
				return;
			}

			const { activeGroups, techColors, techGroups } = maps ?? getTechTreeMaps(data);
			const initialCheckedModules = computeInitialCheckedModules(techGroups);

			useTechStore
				.getState()
				.initializeTechTree(techColors, techGroups, activeGroups, initialCheckedModules);

			const gridStore = useGridStore.getState();

			if (data.grid_definition && !gridStore.hasModulesInGrid) {
				gridStore.setInitialGridDefinition(data.grid_definition);
				gridStore.setGridFromInitialDefinition(data.grid_definition);
			}

			useUiStore.getState().setTechTreeLoading(false);
		},

		/**
		 * Performs a full Session Reset across grid, technology, and UI stores atomically.
		 *
		 * @returns Side-effects only.
		 */
		resetSession(): void {
			useGridStore.getState().resetGrid();
			useTechStore.getState().resetSession();
			useUiStore.getState().resetSession();
		},

		/**
		 * Performs a Technology Reset for a single Technology Category while preserving its Module Selection.
		 *
		 * @param tech - Technology Category identifier to reset.
		 * @param [options] - Optional reset flags.
		 * @param [options.preserveHover] - When `true`, keeps `hoveredTech` active (used when clearing prior cells right before a re-solve).
		 *
		 * @returns Side-effects only.
		 */
		resetTechnology(tech: string, options?: { preserveHover?: boolean }): void {
			useUiStore.getState().clearHoveredGridTech(tech);

			if (!options?.preserveHover) {
				useUiStore.getState().clearHoveredTech(tech);
			}

			useGridStore.getState().resetGridTech(tech);
			useTechStore.getState().clearTechResult(tech);
		},

		/**
		 * Restores a checksum-verified Build File snapshot across platform, grid, and tech stores.
		 *
		 * @param buildData - Validated Build File payload.
		 *
		 * @returns Side-effects only.
		 */
		restoreBuildSnapshot(buildData: BuildFile): void {
			const platformState = usePlatformStore.getState();

			if (buildData.shipType !== platformState.selectedPlatform) {
				platformState.setSelectedPlatform(buildData.shipType);
			}

			useGridStore.getState().restoreGridState({
				...buildData.gridState,
				buildName: buildData.name,
			});

			useTechStore.getState().restoreTechState({
				bonusState: buildData.bonusState,
				moduleState: buildData.moduleState,
				techState: buildData.techState,
			});
		},

		/**
		 * Switches the active Platform Type with one batched reset write per store.
		 *
		 * @param platform - Target Platform Type identifier.
		 * @param [newGrid=createGrid(10, 6)] - Initial Default Grid Layout for the platform.
		 *
		 * @returns Side-effects only.
		 */
		switchPlatform(platform: string, newGrid: Grid = createGrid(10, 6)): void {
			usePlatformStore.getState().setSelectedPlatform(platform);
			useGridStore.getState().resetForPlatform(newGrid);
			useTechStore.getState().resetForPlatform();
			useUiStore.getState().resetSession();
		},

		/**
		 * Synchronizes workspace state with `platform` and `grid` URL query parameters.
		 *
		 * @param params - Extracted URL query parameters.
		 * @param params.gridFromUrl - Serialized Shared Grid token, if present.
		 * @param params.platformFromUrl - Target Platform Type identifier, if present.
		 *
		 * @returns Promise when restoring a Shared Grid, otherwise `void`.
		 */
		syncStateFromUrl(params: {
			gridFromUrl: null | string;
			platformFromUrl: null | string;
		}): Promise<void> | void {
			const { gridFromUrl, platformFromUrl } = params;
			const platformStore = usePlatformStore.getState();
			const currentPlatform = platformStore.selectedPlatform;
			const wasSharedGrid = useGridStore.getState().isSharedGrid;

			if (platformFromUrl && platformFromUrl !== currentPlatform) {
				if (platformStore.isValidPlatform(platformFromUrl)) {
					if (gridFromUrl) {
						platformStore.setSelectedPlatform(platformFromUrl);
					} else {
						coordinator.switchPlatform(platformFromUrl);
					}
				} else {
					Logger.warn(
						`sessionCoordinator: Invalid platform from URL: ${platformFromUrl}.`,
					);
				}
			}

			if (gridFromUrl) {
				return coordinator.deserializeSharedGrid(gridFromUrl);
			}

			const { isSharedGrid: currentIsSharedGrid } = useGridStore.getState();

			if (currentIsSharedGrid || wasSharedGrid) {
				coordinator.resetSession();
			}
		},
	};

	return coordinator;
}

/**
 * Resolves the canonical Solve Quality tier from a solve's maximum bonus score.
 *
 * @remarks
 * Rounds `maxBonus` to two decimal places before classifying into `"boosted"` (`> 100`),
 * `"insufficient_space"` (`< 100`), or `"standard"` (`100`).
 *
 * @param maxBonus - The maximum bonus percentage returned by the solver.
 *
 * @returns `"boosted"` (`> 100`), `"insufficient_space"` (`< 100`), or `"standard"` (`100`).
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const quality = resolveSolveQuality(105);
 * // returns "boosted"
 * ```
 */
export function resolveSolveQuality(
	maxBonus: number | undefined,
): "boosted" | "insufficient_space" | "standard" {
	const roundedMaxBonus = Math.round((maxBonus ?? 100) * 100) / 100;

	if (roundedMaxBonus > 100) return "boosted";
	if (roundedMaxBonus < 100) return "insufficient_space";

	return "standard";
}

/**
 * Computes initial checked modules per Technology Category from persisted selections and defaults.
 *
 * @param techGroups - Technology variants grouped by Technology Category identifier.
 *
 * @returns Mapping of Technology Category identifiers to initial checked module IDs.
 */
function computeInitialCheckedModules(techGroups: { [key: string]: TechTreeItem[] }) {
	const techStore = useTechStore.getState();

	return Object.keys(techGroups).reduce(
		(acc, tech) => {
			const group = techGroups[tech]?.[0];

			if (group) {
				const persistedSelection = techStore.getModuleSelection(tech);

				if (persistedSelection && persistedSelection.length > 0) {
					acc[tech] = persistedSelection;
				} else {
					acc[tech] = group.modules.filter((m) => m.checked).map((m) => m.id);
				}
			}

			return acc;
		},
		{} as { [key: string]: string[] },
	);
}

const techTreeCache = new Map<string, Promise<TechTree>>();

/**
 * Clears the cached TechTree promise map used by {@link fetchTechTreeAsync}.
 *
 * @remarks
 * Used by tests and explicit invalidation flows to force subsequent fetches to hit the
 * catalog adapter instead of reusing memoized promises.
 *
 * @returns Side-effects only.
 *
 * @see {@link fetchTechTreeAsync}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * clearTechTreeCache();
 * // clears cached TechTree fetch promises
 * ```
 */
export const clearTechTreeCache = (): void => {
	techTreeCache.clear();
};

/**
 * Fetches and caches the Technology Category catalog for a given Platform Type.
 *
 * @remarks
 * Validates `recommended_builds` entries via {@link isValidRecommendedBuild}, updates
 * `useUiStore.isTechTreeLoading`, and caches the resulting promise per Platform Type.
 *
 * @param [shipType="standard"] - Target Platform Type identifier.
 *
 * @returns Promise resolving to the fetched `TechTree` payload (or `{}` on failure).
 *
 * @see {@link clearTechTreeCache}
 * @see {@link createSessionCoordinator}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const tree = await fetchTechTreeAsync("solar");
 * // returns fetched and cached TechTree payload
 * ```
 */
export function fetchTechTreeAsync(shipType: string = "standard"): Promise<TechTree> {
	if (!techTreeCache.has(shipType)) {
		queueMicrotask(() => {
			useUiStore.getState().setTechTreeLoading(true);
		});

		const baseUrl =
			API_URL ?
				API_URL.endsWith("/") ?
					API_URL
				:	`${API_URL}/`
			:	"/";
		const promise = apiCall<TechTree>(`${baseUrl}tech_tree/${shipType}`, {}, 10000)
			.then((data) => {
				if (data.recommended_builds && Array.isArray(data.recommended_builds)) {
					data.recommended_builds = data.recommended_builds.filter(
						(build: RecommendedBuild) => {
							if (!isValidRecommendedBuild(build)) {
								Logger.error(
									"Invalid recommended build found in tech tree:",
									build,
								);

								return false;
							}

							return true;
						},
					);
				}

				useUiStore.getState().setTechTreeLoading(false);

				return data;
			})
			.catch((error) => {
				Logger.error("Error fetching tech tree:", error);
				useUiStore.getState().setTechTreeLoading(false);

				return {} as TechTree;
			});

		techTreeCache.set(shipType, promise);
	}

	return techTreeCache.get(shipType)!;
}

/**
 * Default singleton coordinator bound to the production TechTree catalog fetcher.
 *
 * @see {@link createSessionCoordinator}
 *
 * @category State
 */
export const sessionCoordinator = createSessionCoordinator();
