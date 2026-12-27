import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TechTree } from "@/types/tech";
import { usePlatformStore } from "@/store/app/platformStore";
import { serialize } from "@/store/grid/gridSerializer";
import { createGrid, useGridStore } from "@/store/grid/gridStore";
import { useTechStore } from "@/store/tech/techStore";
import { useUiStore } from "@/store/ui/uiStore";
import { sendEvent } from "@/utils/analytics/tracking";
import { Logger } from "@/utils/system/monitoring";

import {
	computeBonusStatus,
	createSessionCoordinator,
	resolveSolveQuality,
	sessionCoordinator,
} from "./sessionCoordinator";

vi.mock("@/utils/analytics/tracking", () => ({
	sendDeferredEvent: vi.fn(),
	sendEvent: vi.fn(),
	syncAnalyticsPlatformProperty: vi.fn(),
}));

const sampleTechTree: TechTree = {
	grid_definition: {
		grid: Array.from({ length: 6 }, () =>
			Array.from({ length: 10 }, () => ({
				active: true,
				adjacency: "none",
				adjacency_bonus: 0,
				bonus: 0,
				group_adjacent: false,
				id: "",
				image: "",
				label: "",
				module: null,
				sc_eligible: false,
				supercharged: false,
				tech: "",
				total: 0,
				type: "",
				value: 0,
			})),
		),
		gridFixed: false,
		superchargedFixed: false,
	},
	Propulsion: [
		{
			color: "blue",
			image: null,
			key: "pulse",
			label: "Pulse Engine",
			module_count: 2,
			modules: [
				{
					active: true,
					adjacency: "none",
					adjacency_bonus: 0,
					bonus: 1,
					checked: true,
					id: "PE",
					image: "pe.webp",
					label: "Pulse Engine",
					sc_eligible: false,
					supercharged: false,
					tech: "pulse",
					type: "core",
					value: 1,
				},
				{
					active: true,
					adjacency: "none",
					adjacency_bonus: 0,
					bonus: 2,
					checked: false,
					id: "PC",
					image: "pc.webp",
					label: "Photonix Core",
					sc_eligible: true,
					supercharged: false,
					tech: "pulse",
					type: "bonus",
					value: 2,
				},
			],
			type: "normal",
		},
	],
};

describe("sessionCoordinator", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
		vi.spyOn(Logger, "error").mockImplementation(() => {});
		vi.spyOn(Logger, "warn").mockImplementation(() => {});
		vi.spyOn(Logger, "info").mockImplementation(() => {});

		usePlatformStore.setState({
			platforms: {
				corvette: { label: "Corvette", type: "Starship" },
				solar: { label: "Solar", type: "Starship" },
				standard: { label: "Standard", type: "Starship" },
			},
			selectedPlatform: "standard",
		});
		useGridStore.setState({
			buildName: null,
			grid: createGrid(10, 6),
			gridFixed: false,
			initialGridDefinition: undefined,
			isSharedGrid: false,
			result: null,
			superchargedFixed: false,
		});
		useTechStore.setState({
			activeGroups: {},
			bonusStatus: {},
			checkedModules: {},
			isDefaultModuleSelection: true,
			maxBonus: {},
			solvedBonus: {},
			solveMethod: {},
			techColors: {},
			techGroups: {},
		});
		useUiStore.setState({
			gridFixedCount: 0,
			isTechTreeLoading: true,
			moduleLockedCount: 0,
			rowLimitCount: 0,
			sessionRevision: 0,
			superchargedFixedCount: 0,
			superchargedLimitCount: 0,
		});
	});

	describe("resolveSolveQuality and computeBonusStatus", () => {
		it("classifies boosted, standard, and insufficient_space tiers cleanly", () => {
			expect(resolveSolveQuality(105.123)).toBe("boosted");
			expect(resolveSolveQuality(100)).toBe("standard");
			expect(resolveSolveQuality(92.4)).toBe("insufficient_space");

			expect(computeBonusStatus(105.12)).toEqual({ icon: "lightning", percent: 5.12 });
			expect(computeBonusStatus(100)).toEqual({ icon: "check", percent: 0 });
			expect(computeBonusStatus(92.4)).toEqual({ icon: "warning", percent: 7.6 });
		});
	});

	describe("hydrateTechTree", () => {
		it("hydrates tech metadata, respects persisted selections, initializes default grid, and clears loading", () => {
			useTechStore.setState({ checkedModules: { pulse: ["PE", "PC"] } });

			sessionCoordinator.hydrateTechTree(sampleTechTree);

			expect(useTechStore.getState().techColors).toEqual({ pulse: "blue" });
			expect(useTechStore.getState().checkedModules).toEqual({ pulse: ["PE", "PC"] });
			expect(useGridStore.getState().initialGridDefinition).toBeDefined();
			expect(useUiStore.getState().isTechTreeLoading).toBe(false);
		});

		it("falls back to TechTree default checked modules when no selection is persisted", () => {
			sessionCoordinator.hydrateTechTree(sampleTechTree);

			expect(useTechStore.getState().checkedModules).toEqual({ pulse: ["PE"] });
		});
	});

	describe("switchPlatform", () => {
		it("updates platform and resets grid, tech, and UI in one batched notification per store", () => {
			sessionCoordinator.hydrateTechTree(sampleTechTree);
			useGridStore.setState({ buildName: "My Build", isSharedGrid: true });
			useTechStore.getState().setTechResult("pulse", {
				bonusStatus: { icon: "lightning", percent: 10 },
				maxBonus: 110,
				solvedBonus: 105,
				solveMethod: "Pattern",
			});

			const gridListener = vi.fn();
			const techListener = vi.fn();
			const unsubGrid = useGridStore.subscribe(gridListener);
			const unsubTech = useTechStore.subscribe(techListener);

			try {
				const newGrid = createGrid(10, 6);
				const prevRevision = useUiStore.getState().sessionRevision;

				sessionCoordinator.switchPlatform("corvette", newGrid);

				expect(gridListener).toHaveBeenCalledTimes(1);
				expect(techListener).toHaveBeenCalledTimes(1);
				expect(usePlatformStore.getState().selectedPlatform).toBe("corvette");
				expect(useGridStore.getState().isSharedGrid).toBe(false);
				expect(useGridStore.getState().buildName).toBeNull();
				expect(useTechStore.getState().techGroups).toEqual({});
				expect(useTechStore.getState().checkedModules).toEqual({});
				expect(useUiStore.getState().sessionRevision).toBe(prevRevision + 1);
			} finally {
				unsubGrid();
				unsubTech();
			}
		});
	});

	describe("commitOptimizationResult and resetTechnology", () => {
		it("commits solve results across grid and tech stores and resets only the target technology", () => {
			sessionCoordinator.hydrateTechTree(sampleTechTree);
			const solvedGrid = createGrid(10, 6);
			solvedGrid.cells[0][0].tech = "pulse";
			solvedGrid.cells[0][0].module = "PE";

			sessionCoordinator.commitOptimizationResult(
				{
					grid: solvedGrid,
					maxBonus: 112.5,
					solvedBonus: 108,
					solveMethod: "Pattern",
				},
				"pulse",
			);

			expect(useGridStore.getState().hasModulesInGrid).toBe(true);
			expect(useTechStore.getState().bonusStatus.pulse).toEqual({
				icon: "lightning",
				percent: 12.5,
			});

			sessionCoordinator.resetTechnology("pulse");

			expect(useGridStore.getState().hasModulesInGrid).toBe(false);
			expect(useTechStore.getState().bonusStatus.pulse).toBeUndefined();
			expect(useTechStore.getState().checkedModules.pulse).toEqual(["PE"]);
		});
	});

	describe("resetSession", () => {
		it("resets grid, tech results, default selections, and increments sessionRevision", () => {
			sessionCoordinator.hydrateTechTree(sampleTechTree);
			useTechStore.getState().setCheckedModules("pulse", () => ["PE", "PC"]);
			useTechStore.getState().setTechResult("pulse", {
				bonusStatus: { icon: "check", percent: 0 },
				maxBonus: 100,
				solvedBonus: 100,
				solveMethod: "Pattern",
			});
			const prevRevision = useUiStore.getState().sessionRevision;

			sessionCoordinator.resetSession();

			expect(useTechStore.getState().checkedModules.pulse).toEqual(["PE"]);
			expect(useTechStore.getState().bonusStatus).toEqual({});
			expect(useUiStore.getState().sessionRevision).toBe(prevRevision + 1);
		});
	});

	describe("applyRecommendedBuild", () => {
		it("returns false and leaves grid unchanged when build is invalid", () => {
			const result = sessionCoordinator.applyRecommendedBuild(
				null as unknown as Parameters<typeof sessionCoordinator.applyRecommendedBuild>[0],
				sampleTechTree,
			);

			expect(result).toBe(false);
			expect(useGridStore.getState().hasModulesInGrid).toBe(false);
		});

		it("populates grid from a valid Recommended Build", () => {
			const applied = sessionCoordinator.applyRecommendedBuild(
				{
					layout: [[{ active: true, module: "PE", supercharged: true, tech: "pulse" }]],
					title: "Starter",
				},
				sampleTechTree,
			);

			expect(applied).toBe(true);
			expect(useGridStore.getState().grid.cells[0][0].module).toBe("PE");
			expect(useGridStore.getState().grid.cells[0][0].supercharged).toBe(true);
		});
	});

	describe("Shared Grid and URL sync via injected catalog adapter", () => {
		it("round-trips a Shared Grid using an in-memory catalog adapter", async () => {
			const fetchTechTree = vi.fn(async () => sampleTechTree);
			const coordinator = createSessionCoordinator({ fetchTechTree });

			const sourceGrid = createGrid(10, 6);
			sourceGrid.cells[0][0].active = true;
			sourceGrid.cells[0][0].tech = "pulse";
			sourceGrid.cells[0][0].module = "PE";
			const token = serialize(sourceGrid);

			await coordinator.syncStateFromUrl({
				gridFromUrl: token,
				platformFromUrl: "solar",
			});

			expect(fetchTechTree).toHaveBeenCalledWith("solar");
			expect(usePlatformStore.getState().selectedPlatform).toBe("solar");
			expect(useTechStore.getState().techColors).toEqual({ pulse: "blue" });
			expect(useGridStore.getState().isSharedGrid).toBe(true);
			expect(useGridStore.getState().grid.cells[0][0].module).toBe("PE");
			expect(sendEvent).toHaveBeenCalledWith(
				expect.objectContaining({
					action: "load_build",
					method: "shared_url",
					platform: "solar",
				}),
			);
		});

		it("resets session when navigating away from a Shared Grid URL", () => {
			const prevRevision = useUiStore.getState().sessionRevision;
			useGridStore.setState({ isSharedGrid: true });

			sessionCoordinator.syncStateFromUrl({
				gridFromUrl: null,
				platformFromUrl: null,
			});

			expect(useGridStore.getState().isSharedGrid).toBe(false);
			expect(useUiStore.getState().sessionRevision).toBe(prevRevision + 1);
		});
	});

	describe("restoreBuildSnapshot", () => {
		it("restores legacy moduleState.moduleSelections fallback from older Build Files", () => {
			sessionCoordinator.restoreBuildSnapshot({
				bonusState: {},
				checksum: "abc",
				gridState: {
					grid: createGrid(10, 6),
					gridFixed: false,
					isSharedGrid: false,
					superchargedFixed: false,
				},
				moduleState: { moduleSelections: { pulse: ["PE"] } },
				name: "Legacy Build",
				shipType: "corvette",
				techState: {},
				timestamp: Date.now(),
			});

			expect(usePlatformStore.getState().selectedPlatform).toBe("corvette");
			expect(useGridStore.getState().buildName).toBe("Legacy Build");
			expect(useTechStore.getState().checkedModules).toEqual({ pulse: ["PE"] });
		});
	});
});
