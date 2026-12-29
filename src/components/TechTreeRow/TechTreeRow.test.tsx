import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { fromPartial } from "@total-typescript/shoehorn";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GridStore } from "@/store/grid/gridStore";
import type { BonusStatusData, TechStore } from "@/store/tech/techStore";
import type { UiStore } from "@/store/ui/uiStore";
import type { TechTreeRowProps } from "@/types/props";
import { useGridStore } from "@/store/grid/gridStore";
import { sessionCoordinator } from "@/store/sessionCoordinator";
import { useTechStore } from "@/store/tech/techStore";
import { useUiStore } from "@/store/ui/uiStore";
import { sendDeferredEvent } from "@/utils/analytics/tracking";
import { optimizationSolver } from "@/utils/optimization/optimizationSolver";

import { TechTreeRow } from "./TechTreeRow";

// Mock the stores and hooks
vi.mock("@/store/grid/gridStore", () => ({ useGridStore: vi.fn() }));
vi.mock("@/store/tech/techStore", () => ({ useTechStore: vi.fn() }));
vi.mock("@/store/ui/uiStore", () => ({
	useUiStore: vi.fn(),
}));
vi.mock("@/utils/analytics/tracking", () => ({
	sendDeferredEvent: vi.fn(),
	sendEvent: vi.fn(),
	syncAnalyticsPlatformProperty: vi.fn(),
}));
vi.mock("@/utils/optimization/optimizationSolver", () => ({
	optimizationSolver: {
		cancelOptimization: vi.fn(),
		clearOptimizationWarning: vi.fn(),
		forceCurrentWarningOptimize: vi.fn(),
		optimize: vi.fn().mockResolvedValue(undefined),
	},
	resolveAnalyticsTechName: (
		tech: string,
		checkedModules: Record<string, string[] | undefined>,
	) => (tech === "pulse" && checkedModules[tech]?.includes("PC") ? "photonix" : tech),
}));

vi.mock("@/components/Tooltip/ConditionalTooltip", () => ({
	ConditionalTooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("react-i18next", () => ({
	useTranslation: () => ({
		t: (key: string, options?: { count?: number; techName?: string }) => {
			if (key === "technologies.test") return "Test Tech Name";
			if (key === "techTree.tooltips.solve") return "Optimize";
			if (key === "techTree.tooltips.reset") return "Reset";
			if (key === "techTree.tooltips.update") return "Update";
			if (key === "techTree.tooltips.gridFull") return "Grid Full";
			if (key === "moduleSelection.tooltip")
				return `${options?.techName ?? "Technology"} Module Selection`;

			return key;
		},
	}),
}));

const mockUseGridStore = vi.mocked(useGridStore);
const mockUseTechStore = vi.mocked(useTechStore);
const mockUseUiStore = vi.mocked(useUiStore);
const mockOptimize = vi.mocked(optimizationSolver.optimize);

const defaultProps: TechTreeRowProps = {
	tech: "testTech",
	techColor: "blue",
	techImage: "test.webp",
};

const renderWithProviders = (ui: React.ReactElement) => {
	return render(ui);
};

const mockClearHoveredTech = vi.fn();
const mockResetGridTech = vi.fn();
const mockOpenDialog = vi.fn();
const mockSetHoveredTech = vi.fn();

const setupMocks = (
	hasTechInGrid: boolean,
	solving = false,
	isGridFull = false,
	hoveredGridTech: null | string = null,
) => {
	mockOptimize.mockResolvedValue(undefined);

	const gridState: Partial<GridStore> = {
		activeTechs: hasTechInGrid ? new Set(["testTech"]) : new Set(),
		isGridFull,
		resetGridTech: mockResetGridTech,
	};
	mockUseGridStore.mockImplementation((selector?: (state: GridStore) => unknown) => {
		return selector ? selector(gridState as GridStore) : (gridState as GridStore);
	});
	Object.assign(mockUseGridStore, { getState: () => gridState });

	mockUseTechStore.mockImplementation((selector?: (state: TechStore) => unknown) => {
		const state: Partial<TechStore> = {
			bonusStatus: {},
			checkedModules: { testTech: ["module1"] },
			maxBonus: {},
			solvedBonus: {},
			techGroups: {
				testTech: [
					{
						color: "blue",
						image: null,
						key: "testTech",
						label: "Test Tech Group",
						module_count: 1,
						modules: [
							{
								active: false,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 0,
								id: "module1",
								image: "",
								label: "Module 1",
								sc_eligible: false,
								supercharged: false,
								tech: "testTech",
								type: "",
								value: 0,
							},
						],
					},
				],
			},
		};

		return selector ? selector(state as TechStore) : (state as TechStore);
	});

	mockUseUiStore.mockImplementation((selector?: (state: UiStore) => unknown) => {
		const state = fromPartial<UiStore>({
			clearHoveredTech: mockClearHoveredTech,
			hoveredGridTech,
			openModuleSelectionDialog: mockOpenDialog,
			optimizeStatus: solving ? { progress: 0, type: "solving" } : { type: "idle" },
			setHoveredTech: mockSetHoveredTech,
		});

		return selector ? selector(state) : state;
	});
};

describe("TechTreeRow", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("should have Solve enabled and Reset disabled when tech is not in grid", () => {
		setupMocks(false);
		renderWithProviders(<TechTreeRow {...defaultProps} />);

		expect(screen.getByText("Test Tech Name")).toBeInTheDocument();
		const solveButton = screen.getByRole("button", { name: "Optimize Test Tech Name" });
		const resetButton = screen.getByRole("button", { name: "Reset Test Tech Name" });
		expect(solveButton).not.toBeDisabled();
		expect(resetButton).toBeDisabled();
	});

	it("should have Update enabled and Reset enabled when tech is in grid", () => {
		setupMocks(true);
		renderWithProviders(<TechTreeRow {...defaultProps} />);

		expect(screen.getByText("Test Tech Name")).toBeInTheDocument();
		const updateButton = screen.getByRole("button", { name: "Update Test Tech Name" });
		const resetButton = screen.getByRole("button", { name: "Reset Test Tech Name" });
		expect(updateButton).not.toBeDisabled();
		expect(resetButton).not.toBeDisabled();
	});

	it("should disable optimize button with Grid Full label when grid is full and tech is not in grid", () => {
		setupMocks(false, false, true);
		renderWithProviders(<TechTreeRow {...defaultProps} />);

		const gridFullButton = screen.getByRole("button", { name: "Grid Full Test Tech Name" });
		expect(gridFullButton).toBeDisabled();
	});

	it("should gracefully handle missing tech in techStore and disable solve when 0 modules are checked", () => {
		setupMocks(false);
		mockUseTechStore.mockImplementation((selector?: (state: TechStore) => unknown) => {
			const state: Partial<TechStore> = {
				bonusStatus: {},
				checkedModules: {},
				solvedBonus: {},
				techGroups: {},
			};

			return selector ? selector(state as TechStore) : (state as TechStore);
		});

		renderWithProviders(
			<TechTreeRow
				{...defaultProps}
				techImage={null}
			/>,
		);

		const solveButton = screen.getByRole("button", {
			name: "Optimize technologies.testTech",
		});
		expect(solveButton).toBeDisabled();
		const moduleButton = screen.getByRole("button", {
			name: "x0 - technologies.testTech Module Selection",
		});
		expect(moduleButton).toHaveTextContent("x0");
	});

	it("should call handleOptimize when the solve button is clicked", () => {
		const handleOptimizeMock = vi.fn().mockResolvedValue(undefined);
		setupMocks(false);
		mockOptimize.mockImplementation(handleOptimizeMock);

		renderWithProviders(<TechTreeRow {...defaultProps} />);

		const solveButton = screen.getByRole("button", { name: "Optimize Test Tech Name" });
		fireEvent.click(solveButton);

		expect(handleOptimizeMock).toHaveBeenCalledWith("testTech");
	});

	it("should disable buttons when solving", () => {
		setupMocks(true, true);
		renderWithProviders(<TechTreeRow {...defaultProps} />);

		const updateButton = screen.getByRole("button", { name: "Update Test Tech Name" });
		const resetButton = screen.getByRole("button", { name: "Reset Test Tech Name" });
		expect(updateButton).toBeDisabled();
		expect(resetButton).toBeDisabled();
	});

	it("should dispatch deferred analytics and defer Technology Reset until after next paint when reset is clicked", async () => {
		const resetTechSpy = vi
			.spyOn(sessionCoordinator, "resetTechnology")
			.mockImplementation(() => {});
		setupMocks(true);
		Object.assign(mockUseTechStore, {
			getState: () => ({
				checkedModules: { testTech: ["module1"] },
			}),
		});
		renderWithProviders(<TechTreeRow {...defaultProps} />);

		const resetButton = screen.getByRole("button", { name: "Reset Test Tech Name" });
		fireEvent.click(resetButton);

		expect(resetTechSpy).not.toHaveBeenCalled();
		expect(sendDeferredEvent).toHaveBeenCalledWith({
			action: "reset_grid",
			category: "ui",
			nonInteraction: false,
			platform: "standard",
			reset_scope: "technology",
			tech: "testTech",
		});

		await waitFor(() => {
			expect(resetTechSpy).toHaveBeenCalledWith("testTech");
		});
		resetTechSpy.mockRestore();
	});

	it("should initiate solve transition without executing synchronous layout queries", () => {
		const handleOptimizeMock = vi.fn().mockResolvedValue(undefined);
		setupMocks(false);
		mockOptimize.mockImplementation(handleOptimizeMock);

		const scrollToMock = vi.fn();
		Object.defineProperty(window, "scrollTo", {
			configurable: true,
			value: scrollToMock,
			writable: true,
		});

		renderWithProviders(<TechTreeRow {...defaultProps} />);

		const solveButton = screen.getByRole("button", { name: "Optimize Test Tech Name" });
		fireEvent.click(solveButton);

		expect(handleOptimizeMock).toHaveBeenCalledWith("testTech");
		expect(scrollToMock).not.toHaveBeenCalled();
	});

	it("should render module count button with accessible name including visible text for WCAG 2.5.3", () => {
		setupMocks(false);
		renderWithProviders(<TechTreeRow {...defaultProps} />);

		const moduleButton = screen.getByRole("button", {
			name: "x1 - Test Tech Name Module Selection",
		});
		expect(moduleButton).toBeInTheDocument();
		expect(moduleButton).toHaveTextContent("x1");
	});

	it("should open Module Selection Dialog after next paint without flashing button state when module count button is clicked", async () => {
		setupMocks(false);
		mockUseTechStore.mockImplementation((selector?: (state: TechStore) => unknown) => {
			const state: Partial<TechStore> = {
				bonusStatus: {},
				checkedModules: { testTech: ["module1", "module2"] },
				maxBonus: {},
				solvedBonus: {},
				techGroups: {
					testTech: [
						{
							color: "blue",
							image: null,
							key: "testTech",
							label: "Test Tech Group",
							module_count: 2,
							modules: [
								{
									active: false,
									adjacency: "",
									adjacency_bonus: 0,
									bonus: 0,
									id: "module1",
									image: "",
									label: "Module 1",
									sc_eligible: false,
									supercharged: false,
									tech: "testTech",
									type: "",
									value: 0,
								},
								{
									active: false,
									adjacency: "",
									adjacency_bonus: 0,
									bonus: 0,
									id: "module2",
									image: "",
									label: "Module 2",
									sc_eligible: false,
									supercharged: false,
									tech: "testTech",
									type: "",
									value: 0,
								},
							],
							type: "normal",
						},
					],
				},
			};

			return selector ? selector(state as TechStore) : (state as TechStore);
		});

		renderWithProviders(<TechTreeRow {...defaultProps} />);

		const moduleButton = screen.getByRole("button", {
			name: "x2 - Test Tech Name Module Selection",
		});
		expect(moduleButton).not.toBeDisabled();
		fireEvent.click(moduleButton);

		// Frame 1: Button remains enabled without flash and openDialog has not fired yet
		expect(moduleButton).not.toBeDisabled();
		expect(mockOpenDialog).not.toHaveBeenCalled();

		await waitFor(() => {
			expect(mockOpenDialog).toHaveBeenCalledTimes(1);
			expect(mockOpenDialog).toHaveBeenCalledWith({
				tech: "testTech",
				techColor: "blue",
				techImage: "test.webp",
			});
		});
	});

	it("should not render BonusStatusIcon for single-module tech group even if in grid and solved", () => {
		setupMocks(true);
		const mockValidStatus: BonusStatusData = { icon: "check", percent: 0 };
		mockUseTechStore.mockImplementation((selector?: (state: TechStore) => unknown) => {
			const state: Partial<TechStore> = {
				bonusStatus: { testTech: mockValidStatus },
				checkedModules: { testTech: ["module1"] },
				maxBonus: { testTech: 100 },
				solvedBonus: { testTech: 100 },
				techGroups: {
					testTech: [
						{
							color: "blue",
							image: null,
							key: "testTech",
							label: "Test Tech Group",
							module_count: 1,
							modules: [
								{
									active: false,
									adjacency: "",
									adjacency_bonus: 0,
									bonus: 0,
									id: "module1",
									image: "",
									label: "Module 1",
									sc_eligible: false,
									supercharged: false,
									tech: "testTech",
									type: "",
									value: 0,
								},
							],
							type: "normal",
						},
					],
				},
			};

			return selector ? selector(state as TechStore) : (state as TechStore);
		});

		renderWithProviders(<TechTreeRow {...defaultProps} />);

		expect(
			screen.queryByRole("button", { name: "techTree.tooltips.validSolve" }),
		).not.toBeInTheDocument();
	});

	it("should render BonusStatusIcon for multi-module tech group when in grid and solved", () => {
		setupMocks(true);
		const mockValidStatus: BonusStatusData = { icon: "check", percent: 0 };
		mockUseTechStore.mockImplementation((selector?: (state: TechStore) => unknown) => {
			const state: Partial<TechStore> = {
				bonusStatus: { testTech: mockValidStatus },
				checkedModules: { testTech: ["module1", "module2"] },
				maxBonus: { testTech: 100 },
				solvedBonus: { testTech: 100 },
				techGroups: {
					testTech: [
						{
							color: "blue",
							image: null,
							key: "testTech",
							label: "Test Tech Group",
							module_count: 2,
							modules: [
								{
									active: false,
									adjacency: "",
									adjacency_bonus: 0,
									bonus: 0,
									id: "module1",
									image: "",
									label: "Module 1",
									sc_eligible: false,
									supercharged: false,
									tech: "testTech",
									type: "",
									value: 0,
								},
								{
									active: false,
									adjacency: "",
									adjacency_bonus: 0,
									bonus: 0,
									id: "module2",
									image: "",
									label: "Module 2",
									sc_eligible: false,
									supercharged: false,
									tech: "testTech",
									type: "",
									value: 0,
								},
							],
							type: "normal",
						},
					],
				},
			};

			return selector ? selector(state as TechStore) : (state as TechStore);
		});

		renderWithProviders(<TechTreeRow {...defaultProps} />);

		expect(
			screen.getByRole("button", { name: "techTree.tooltips.validSolve" }),
		).toBeInTheDocument();
	});

	it("should render BonusStatusIcon for multi-module tech group when bonusStatus is hydrated from legacy localStorage without solvedBonus", () => {
		setupMocks(true);
		const mockValidStatus: BonusStatusData = { icon: "check", percent: 0 };
		mockUseTechStore.mockImplementation((selector?: (state: TechStore) => unknown) => {
			const state: Partial<TechStore> = {
				bonusStatus: { testTech: mockValidStatus },
				checkedModules: { testTech: ["module1", "module2"] },
				maxBonus: {},
				solvedBonus: {},
				techGroups: {
					testTech: [
						{
							color: "blue",
							image: null,
							key: "testTech",
							label: "Test Tech Group",
							module_count: 2,
							modules: [
								{
									active: false,
									adjacency: "",
									adjacency_bonus: 0,
									bonus: 0,
									id: "module1",
									image: "",
									label: "Module 1",
									sc_eligible: false,
									supercharged: false,
									tech: "testTech",
									type: "",
									value: 0,
								},
								{
									active: false,
									adjacency: "",
									adjacency_bonus: 0,
									bonus: 0,
									id: "module2",
									image: "",
									label: "Module 2",
									sc_eligible: false,
									supercharged: false,
									tech: "testTech",
									type: "",
									value: 0,
								},
							],
							type: "normal",
						},
					],
				},
			};

			return selector ? selector(state as TechStore) : (state as TechStore);
		});

		renderWithProviders(<TechTreeRow {...defaultProps} />);

		expect(
			screen.getByRole("button", { name: "techTree.tooltips.validSolve" }),
		).toBeInTheDocument();
	});

	describe("Sidebar-to-grid hover cross-highlighting", () => {
		it("sets hoveredTech immediately when hovering the module count indicator and ignores the outer row", () => {
			setupMocks(true);
			const { container } = renderWithProviders(<TechTreeRow {...defaultProps} />);
			const row = container.querySelector(".optimizationButton")!;
			const optimizeButton = screen.getByRole("button", { name: "Update Test Tech Name" });
			const moduleCount = container.querySelector(".techRow__moduleCount")!;

			fireEvent.pointerEnter(row, { pointerType: "mouse" });
			fireEvent.pointerEnter(optimizeButton, { pointerType: "mouse" });
			expect(mockSetHoveredTech).not.toHaveBeenCalled();

			fireEvent.pointerEnter(moduleCount, { pointerType: "mouse" });
			expect(mockSetHoveredTech).toHaveBeenCalledWith("testTech");

			fireEvent.pointerLeave(moduleCount);
			expect(mockClearHoveredTech).toHaveBeenCalledWith("testTech");
		});

		it("still triggers hoveredTech for placed single-module techs with a disabled x1 button", () => {
			setupMocks(true, false, false, null);
			mockUseTechStore.mockImplementation((selector?: (state: TechStore) => unknown) => {
				const state = fromPartial<TechStore>({
					activeGroups: { testTech: "normal" },
					bonusStatus: {},
					checkedModules: { testTech: ["mod1"] },
					solvedBonus: {},
					techGroups: {
						testTech: [
							{
								color: "blue",
								image: "test.webp",
								key: "testTech",
								label: "Test Tech Name",
								module_count: 1,
								modules: [
									{
										active: true,
										adjacency: "",
										adjacency_bonus: 0,
										bonus: 0,
										checked: true,
										id: "mod1",
										image: "",
										label: "Module 1",
										sc_eligible: false,
										supercharged: false,
										tech: "testTech",
										type: "",
										value: 0,
									},
								],
								type: "normal",
							},
						],
					},
				});

				return selector ? selector(state) : state;
			});

			const { container } = renderWithProviders(<TechTreeRow {...defaultProps} />);
			const moduleCount = container.querySelector(".techRow__moduleCount")!;
			const badgeButton = moduleCount.querySelector("button")!;

			expect(badgeButton).toBeDisabled();
			fireEvent.pointerEnter(moduleCount, { pointerType: "mouse" });
			expect(mockSetHoveredTech).toHaveBeenCalledWith("testTech");
		});

		it("does not set hoveredTech when tech is not in grid or on touch pointer events, and preserves hover while solving", () => {
			setupMocks(false);
			const { container, rerender } = renderWithProviders(<TechTreeRow {...defaultProps} />);
			const moduleCount = container.querySelector(".techRow__moduleCount")!;

			fireEvent.pointerEnter(moduleCount, { pointerType: "mouse" });
			expect(mockSetHoveredTech).not.toHaveBeenCalled();

			setupMocks(true, true);
			rerender(
				<TechTreeRow
					{...defaultProps}
					techColor="cyan"
				/>,
			);
			expect(mockSetHoveredTech).toHaveBeenCalledWith("testTech");
			mockSetHoveredTech.mockClear();

			setupMocks(true, false);
			rerender(
				<TechTreeRow
					{...defaultProps}
					techColor="blue"
				/>,
			);
			mockSetHoveredTech.mockClear();
			fireEvent.pointerEnter(moduleCount, { pointerType: "touch" });
			expect(mockSetHoveredTech).not.toHaveBeenCalled();
		});

		it("applies techRow--placed when in grid and techRow--highlighted when hoveredGridTech matches", () => {
			setupMocks(false, false, false, null);
			const first = renderWithProviders(<TechTreeRow {...defaultProps} />);
			expect(first.container.querySelector(".techRow")).not.toHaveClass("techRow--placed");
			expect(first.container.querySelector(".techRow")).not.toHaveClass(
				"techRow--highlighted",
			);
			first.unmount();

			setupMocks(true, false, false, "otherTech");
			const second = renderWithProviders(<TechTreeRow {...defaultProps} />);
			expect(second.container.querySelector(".techRow")).toHaveClass("techRow--placed");
			expect(second.container.querySelector(".techRow")).not.toHaveClass(
				"techRow--highlighted",
			);
			second.unmount();

			setupMocks(true, false, false, "testTech");
			const third = renderWithProviders(<TechTreeRow {...defaultProps} />);
			expect(third.container.querySelector(".techRow")).toHaveClass(
				"techRow--placed",
				"techRow--highlighted",
			);
		});

		it("restores hover highlight when optimization completes while pointer remains inside the module count indicator", () => {
			setupMocks(false, false);
			const { container, rerender } = renderWithProviders(<TechTreeRow {...defaultProps} />);
			const moduleCount = container.querySelector(".techRow__moduleCount")!;

			fireEvent.pointerEnter(moduleCount, { pointerType: "mouse" });
			expect(mockSetHoveredTech).not.toHaveBeenCalled();

			setupMocks(true, false);
			rerender(
				<TechTreeRow
					{...defaultProps}
					techColor="cyan"
				/>,
			);
			expect(mockSetHoveredTech).toHaveBeenCalledWith("testTech");
		});

		it("does not restore hover highlight if pointer left the module count indicator before optimization completed", () => {
			setupMocks(true, true);
			const { container, rerender } = renderWithProviders(<TechTreeRow {...defaultProps} />);
			const moduleCount = container.querySelector(".techRow__moduleCount")!;

			fireEvent.pointerEnter(moduleCount, { pointerType: "mouse" });
			fireEvent.pointerLeave(moduleCount);
			mockSetHoveredTech.mockClear();

			setupMocks(true, false);
			rerender(
				<TechTreeRow
					{...defaultProps}
					techColor="cyan"
				/>,
			);
			expect(mockSetHoveredTech).not.toHaveBeenCalled();
		});

		it("clears hoveredTech if solve ends without placing the tech in grid", () => {
			setupMocks(false, true);
			const { container, rerender } = renderWithProviders(<TechTreeRow {...defaultProps} />);
			const moduleCount = container.querySelector(".techRow__moduleCount")!;

			fireEvent.pointerEnter(moduleCount, { pointerType: "mouse" });
			mockClearHoveredTech.mockClear();

			setupMocks(false, false);
			rerender(
				<TechTreeRow
					{...defaultProps}
					techColor="cyan"
				/>,
			);
			expect(mockClearHoveredTech).toHaveBeenCalledWith("testTech");
		});

		it("does not clear hoveredTech on blur while pointer remains inside the module count indicator, but clears on keyboard blur outside", () => {
			setupMocks(true, false);
			const { container } = renderWithProviders(<TechTreeRow {...defaultProps} />);
			const moduleCount = container.querySelector(".techRow__moduleCount")!;
			const badgeButton = moduleCount.querySelector("button")!;

			fireEvent.pointerEnter(moduleCount, { pointerType: "mouse" });
			mockClearHoveredTech.mockClear();

			fireEvent.blur(badgeButton, { relatedTarget: null });
			expect(mockClearHoveredTech).not.toHaveBeenCalled();

			fireEvent.pointerLeave(moduleCount);
			mockClearHoveredTech.mockClear();

			fireEvent.blur(badgeButton, { relatedTarget: null });
			expect(mockClearHoveredTech).toHaveBeenCalledWith("testTech");
		});
	});
});
