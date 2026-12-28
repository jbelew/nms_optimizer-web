import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePlatformStore } from "@/store/app/platformStore";
import { createGrid, useGridStore } from "@/store/grid/gridStore";
import { sessionCoordinator } from "@/store/sessionCoordinator";
import { useTechStore } from "@/store/tech/techStore";
import { useUiStore } from "@/store/ui/uiStore";
import { Logger } from "@/utils/system/monitoring";

import type { SolverConnection } from "./optimizationSolver";
import { createOptimizationSolver, resolveAnalyticsTechName } from "./optimizationSolver";

type Listener = (...args: unknown[]) => void;

class FakeSolverConnection implements SolverConnection {
	connected: boolean;
	disconnect = vi.fn();
	emit = vi.fn();
	private listeners = new Map<string, Listener[]>();
	private onceListeners = new Map<string, Listener[]>();

	off = vi.fn(() => {
		this.listeners.clear();
		this.onceListeners.clear();
	});

	on = vi.fn((event: string, listener: Listener) => {
		const list = this.listeners.get(event) ?? [];
		list.push(listener);
		this.listeners.set(event, list);
	});

	once = vi.fn((event: string, listener: Listener) => {
		const list = this.onceListeners.get(event) ?? [];
		list.push(listener);
		this.onceListeners.set(event, list);
	});

	constructor(connected = true) {
		this.connected = connected;
	}

	trigger(event: string, ...args: unknown[]): void {
		const once = this.onceListeners.get(event) ?? [];
		this.onceListeners.delete(event);
		once.forEach((fn) => fn(...args));

		const recurring = this.listeners.get(event) ?? [];
		recurring.forEach((fn) => fn(...args));
	}
}

describe("optimizationSolver", () => {
	let trackEvent: ReturnType<typeof vi.fn>;
	let scrollToGrid: ReturnType<typeof vi.fn>;
	let connections: FakeSolverConnection[];

	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
		connections = [];
		trackEvent = vi.fn();
		scrollToGrid = vi.fn();
		vi.spyOn(Logger, "info").mockImplementation(() => {});
		vi.spyOn(Logger, "warn").mockImplementation(() => {});
		vi.spyOn(Logger, "error").mockImplementation(() => {});

		usePlatformStore.setState({ selectedPlatform: "standard" });
		useGridStore.setState({
			activeTechs: new Set(),
			buildName: null,
			grid: createGrid(10, 6),
			gridFixed: false,
			hasModulesInGrid: false,
			initialGridDefinition: undefined,
			isDefaultGrid: true,
			isGridFull: false,
			isSharedGrid: false,
			result: null,
			superchargedFixed: false,
		});
		useTechStore.setState({
			activeGroups: { pulse: "normal" },
			bonusStatus: {},
			checkedModules: { pulse: ["PE", "PC"] },
			isDefaultModuleSelection: true,
			maxBonus: {},
			solvedBonus: {},
			solveMethod: {},
			techColors: { pulse: "blue" },
			techGroups: {},
		});
		useUiStore.setState({
			optimizeStatus: { type: "idle" },
			sessionRevision: 0,
			shakeCount: 0,
		});
	});

	const makeSolver = (options?: {
		connected?: boolean;
		isLarge?: boolean;
		returnNull?: boolean;
	}) =>
		createOptimizationSolver({
			createTransport: async () => {
				if (options?.returnNull) return null;
				const conn = new FakeSolverConnection(options?.connected ?? true);
				connections.push(conn);

				return conn;
			},
			isLargeViewport: () => options?.isLarge ?? false,
			scrollToGrid: scrollToGrid as (options?: { skipOnLargeScreens?: boolean }) => void,
			trackEvent: trackEvent as Parameters<typeof createOptimizationSolver>[0] extends (
				infer D | undefined
			) ?
				D extends { trackEvent?: infer T } ?
					T
				:	never
			:	never,
		});

	it("maps Photonix Core Override to photonix for analytics", () => {
		expect(resolveAnalyticsTechName("pulse", { pulse: ["PC", "PE"] })).toBe("photonix");
		expect(resolveAnalyticsTechName("pulse", { pulse: ["PE"] })).toBe("pulse");
		expect(resolveAnalyticsTechName("shield", { shield: ["PC"] })).toBe("shield");
	});

	it("emits optimize, streams progress, commits result, and attributes photonix", async () => {
		const solver = makeSolver({ isLarge: true });
		await solver.optimize("pulse");

		expect(useUiStore.getState().optimizeStatus).toEqual({ progress: 0, type: "solving" });
		expect(scrollToGrid).toHaveBeenCalledWith({ skipOnLargeScreens: true });
		expect(connections[0].emit).toHaveBeenCalledWith(
			"optimize",
			expect.objectContaining({
				available_modules: ["PE", "PC"],
				forced: false,
				send_grid_updates: true,
				ship: "standard",
				tech: "pulse",
			}),
		);

		const solvedGrid = createGrid(10, 6);
		solvedGrid.cells[0][0].tech = "pulse";
		solvedGrid.cells[0][0].module = "PE";

		connections[0].trigger("progress", { best_grid: solvedGrid, progress_percent: 45 });
		expect(useUiStore.getState().optimizeStatus).toEqual({ progress: 45, type: "solving" });

		connections[0].trigger("optimization_result", {
			grid: solvedGrid,
			max_bonus: 112,
			solve_method: "Simulated Annealing",
			solved_bonus: 105,
		});

		expect(useUiStore.getState().optimizeStatus).toEqual({ type: "idle" });
		expect(useTechStore.getState().bonusStatus.pulse).toEqual({
			icon: "lightning",
			percent: 12,
		});
		expect(trackEvent).toHaveBeenCalledWith(
			expect.objectContaining({
				action: "optimize_tech",
				bonus_status: "boosted",
				tech: "photonix",
			}),
		);
	});

	it("handles Pattern No Fit and Supercharged No Fit warnings and supports Forced Solve", async () => {
		const solver = makeSolver();
		await solver.optimize("pulse");

		connections[0].trigger("optimization_result", {
			grid: null,
			max_bonus: 100,
			solve_method: "Supercharged No Fit",
			solved_bonus: 100,
		});

		expect(useUiStore.getState().optimizeStatus).toEqual({
			reason: "supercharged_no_fit",
			tech: "pulse",
			type: "warning",
		});

		await solver.forceCurrentWarningOptimize();
		expect(connections[1].emit).toHaveBeenCalledWith(
			"optimize",
			expect.objectContaining({ forced: true, tech: "pulse" }),
		);

		connections[1].trigger("optimization_result", {
			grid: createGrid(10, 6),
			max_bonus: 100,
			solve_method: "Simulated Annealing",
			solved_bonus: 100,
		});

		expect(useUiStore.getState().optimizeStatus).toEqual({ type: "idle" });
	});

	it("retries transient transport errors silently and surfaces error after exhausting retries", async () => {
		const solver = makeSolver();
		await solver.optimize("pulse");

		connections[0].trigger("connect_error", new Error("websocket error"));
		await vi.waitFor(() => expect(connections).toHaveLength(2));

		connections[1].trigger("error", new Error("timeout"));
		await vi.waitFor(() => expect(connections).toHaveLength(3));

		connections[2].trigger("connect_error", new Error("timeout"));
		expect(useUiStore.getState().optimizeStatus.type).toBe("error");
	});

	it("handles null transport and malformed payloads cleanly", async () => {
		const nullSolver = makeSolver({ returnNull: true });
		await nullSolver.optimize("pulse");
		expect(useUiStore.getState().optimizeStatus.type).toBe("error");

		useUiStore.setState({ optimizeStatus: { type: "idle" } });
		const solver = makeSolver();
		await solver.optimize("pulse");
		connections[0].trigger("optimization_result", { bad: true });
		expect(useUiStore.getState().optimizeStatus.type).toBe("error");
	});

	it("ignores concurrent optimize calls while a solve is active and handles transport close silently", async () => {
		const solver = makeSolver();
		await solver.optimize("pulse");
		await solver.optimize("pulse");

		expect(connections).toHaveLength(1);
		connections[0].trigger("disconnect", "transport close");
		expect(useUiStore.getState().optimizeStatus).toEqual({ type: "idle" });
	});

	it("shakes and aborts when grid is full and tech is not placed", async () => {
		const fullGrid = createGrid(1, 1);
		fullGrid.cells[0][0].active = true;
		fullGrid.cells[0][0].tech = "shield";
		fullGrid.cells[0][0].module = "DS";
		useGridStore.getState().setGrid(fullGrid);

		const solver = makeSolver();
		await solver.optimize("pulse");

		expect(connections).toHaveLength(0);
		expect(useUiStore.getState().shakeCount).toBe(1);
	});

	it("cancels in-flight solve automatically on Platform Type switch or Session Reset", async () => {
		const solver = makeSolver();
		await solver.optimize("pulse");
		expect(useUiStore.getState().optimizeStatus.type).toBe("solving");

		sessionCoordinator.switchPlatform("corvette", createGrid(10, 6));

		expect(connections[0].disconnect).toHaveBeenCalledTimes(1);
		expect(useUiStore.getState().optimizeStatus).toEqual({ type: "idle" });

		// Late payload after cancellation must not commit
		connections[0].trigger("optimization_result", {
			grid: createGrid(10, 6),
			max_bonus: 120,
			solve_method: "Pattern",
			solved_bonus: 120,
		});
		expect(useTechStore.getState().bonusStatus.pulse).toBeUndefined();
	});

	it("cancels in-flight solve on fatal error and preserves fatal status against late socket events", async () => {
		const solver = makeSolver();
		await solver.optimize("pulse");
		expect(useUiStore.getState().optimizeStatus.type).toBe("solving");

		const fatalError = new Error("Server Error");
		useUiStore.getState().setShowError(true, "fatal", fatalError);

		expect(connections[0].disconnect).toHaveBeenCalledTimes(1);
		expect(useUiStore.getState().optimizeStatus).toEqual({
			details: fatalError,
			severity: "fatal",
			type: "error",
		});

		// Late warning or transport error events must not overwrite fatal status
		connections[0].trigger("optimization_result", {
			grid: null,
			max_bonus: 100,
			solve_method: "Pattern No Fit",
			solved_bonus: 100,
		});
		connections[0].trigger("connect_error", new Error("late error"));

		expect(useUiStore.getState().optimizeStatus).toEqual({
			details: fatalError,
			severity: "fatal",
			type: "error",
		});
	});
});
