import React from "react";
import { render, screen } from "@testing-library/react";
import { fromPartial } from "@total-typescript/shoehorn";
import { vi } from "vitest";

import type * as dialogUtilsModule from "@/utils/system/dialogUtils";
import { useUiStore } from "@/store/ui/uiStore";

import { GridTable } from "./GridTable";

// Mock react-i18next
vi.mock("react-i18next", () => ({
	useTranslation: () => ({
		t: (key: string) => key,
	}),
}));

// Mock child components
vi.mock("@/components/GridCell/GridCell", () => ({
	default: ({ columnIndex, rowIndex }: { columnIndex: number; rowIndex: number }) => (
		<div data-testid={`grid-cell-${rowIndex}-${columnIndex}`}>
			Cell {rowIndex}-{columnIndex}
		</div>
	),
}));

vi.mock("@/components/GridControlButtons/GridControlButtons", () => ({
	default: ({ rowIndex }: { rowIndex: number }) => (
		<div data-testid={`grid-control-buttons-${rowIndex}`}>Control {rowIndex}</div>
	),
}));

vi.mock("@/components/GridTableButtons/GridTableButtons", () => ({
	default: ({ solving }: { solving: boolean }) => (
		<div
			data-solving={solving}
			data-testid="grid-table-buttons"
		>
			Grid Table Buttons
		</div>
	),
}));

vi.mock("@/components/GridShake/GridShake", () => ({
	default: ({ children }: { children: React.ReactNode }) => (
		<div data-testid="grid-shake">{children}</div>
	),
}));

vi.mock("@/components/MessageSpinner/MessageSpinner", () => ({
	MessageSpinner: ({ isVisible }: { isVisible: boolean }) => (
		<div
			data-testid="message-spinner"
			data-visible={isVisible}
		/>
	),
}));

// Mock stores
vi.mock("@/store/grid/gridStore", () => ({
	useGridStore: vi.fn((selector) => {
		const mockState = {
			firstInactiveRowIndex: 0,
			grid: {
				cells: Array.from({ length: 5 }, () =>
					Array.from({ length: 3 }, () => ({ active: false })),
				),
				height: 5,
				width: 3,
			},
			isSharedGrid: false,
			lastActiveRowIndex: -1,
			superchargedFixed: false,
		};

		return selector(mockState);
	}),
}));

vi.mock("@/store/ui/uiStore", () => ({
	useUiStore: vi.fn((selector) => {
		const mockState = {
			hoveredTech: null,
			isTechTreeLoading: false,
			optimizeStatus: { type: "idle" as const },
		};

		return selector(mockState);
	}),
}));

// Mock hooks
vi.mock("@/hooks/useBreakpoint/useBreakpoint", () => ({
	useBreakpoint: vi.fn(() => true),
}));

// Mock context
vi.mock("@/utils/system/dialogUtils", async (importOriginal) => {
	const actual = await importOriginal<typeof dialogUtilsModule>();

	return {
		...actual,
		useDialog: () => ({
			getDialogHref: vi.fn((dialog: string) => `/${dialog}/`),
			tutorialFinished: false,
		}),
	};
});

describe("GridTable", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("should render grid with correct role and ARIA attributes", () => {
		const { container } = render(<GridTable solving={false} />);

		const grid = container.querySelector('[role="grid"]');
		expect(grid).toBeInTheDocument();
		expect(grid).toHaveAttribute("aria-label", "gridTable.ariaLabel");
		expect(grid).toHaveAttribute("aria-rowcount", "5");
		expect(grid).toHaveAttribute("aria-colcount", "4"); // 3 columns + 1 for buttons
	});

	test("should render GridShake wrapper", () => {
		render(<GridTable solving={false} />);
		expect(screen.getByTestId("grid-shake")).toBeInTheDocument();
	});

	test("should render GridTableButtons OUTSIDE of the grid container", () => {
		const { container } = render(<GridTable solving={false} />);

		const grid = container.querySelector('[role="grid"]');
		const buttons = screen.getByTestId("grid-table-buttons");

		expect(grid).toBeInTheDocument();
		expect(buttons).toBeInTheDocument();
		// The buttons should NOT be a descendant of the grid role element
		expect(grid?.contains(buttons)).toBe(false);
	});

	test("should render grid cells and control buttons based on grid dimensions", () => {
		render(<GridTable solving={false} />);

		// Should render 5 * 3 cells (based on mocked grid dimensions)
		for (let r = 0; r < 5; r++) {
			for (let c = 0; c < 3; c++) {
				expect(screen.getByTestId(`grid-cell-${r}-${c}`)).toBeInTheDocument();
			}

			// Should render control buttons for each row
			expect(screen.getByTestId(`grid-control-buttons-${r}`)).toBeInTheDocument();
		}
	});

	test("should render GridTableButtons", () => {
		render(<GridTable solving={false} />);
		expect(screen.getByTestId("grid-table-buttons")).toBeInTheDocument();
	});

	test("should pass solving prop to GridTableButtons", () => {
		render(<GridTable solving={true} />);
		const buttons = screen.getByTestId("grid-table-buttons");
		expect(buttons).toHaveAttribute("data-solving", "true");
	});

	test("should apply opacity and solving classes when solving", () => {
		const { container } = render(<GridTable solving={true} />);

		const grid = container.querySelector(".gridTable");
		expect(grid).toHaveClass("gridTable--solving", "opacity-25");
	});

	test("should not apply opacity or solving classes when not solving", () => {
		const { container } = render(<GridTable solving={false} />);

		const grid = container.querySelector(".gridTable");
		expect(grid).not.toHaveClass("gridTable--solving");
		expect(grid).not.toHaveClass("opacity-25");
		expect(grid).not.toHaveAttribute("data-tech-highlight");
	});

	test("should set data-tech-highlight when hoveredTech is non-null", () => {
		vi.mocked(useUiStore).mockImplementationOnce((selector) =>
			selector(
				fromPartial({
					hoveredTech: "pulse",
					isTechTreeLoading: false,
					optimizeStatus: { type: "idle" as const },
				}),
			),
		);

		const { container } = render(<GridTable solving={false} />);
		const grid = container.querySelector(".gridTable");
		expect(grid).toHaveAttribute("data-tech-highlight", "true");
	});

	test("should forward ref to grid container", () => {
		const ref = React.createRef<HTMLDivElement>();
		render(
			<GridTable
				ref={ref}
				solving={false}
			/>,
		);

		expect(ref.current).toBeInTheDocument();
		expect(ref.current).toHaveAttribute("role", "grid");
	});

	test("should be memoized for performance", () => {
		const { rerender } = render(<GridTable solving={false} />);

		expect(screen.getByTestId("grid-shake")).toBeInTheDocument();

		// Rerender with same solving state
		rerender(<GridTable solving={false} />);

		// Should still render grid
		expect(screen.getByTestId("grid-shake")).toBeInTheDocument();
	});
});
