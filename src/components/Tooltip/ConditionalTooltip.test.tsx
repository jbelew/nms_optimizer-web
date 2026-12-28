import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isTouchDevice } from "@/utils/browser/environment";

import { ConditionalTooltip } from "./ConditionalTooltip";
import { __resetTooltipStore, useTooltipStore } from "./tooltipStore";

vi.mock("@/utils/browser/environment", () => ({
	isTouchDevice: vi.fn(),
}));

describe("ConditionalTooltip", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.useFakeTimers();
		__resetTooltipStore();
		vi.mocked(isTouchDevice).mockReturnValue(false);
	});

	afterEach(() => {
		__resetTooltipStore();
		vi.useRealTimers();
	});

	it("renders children without attaching tooltip handlers on touch devices", () => {
		vi.mocked(isTouchDevice).mockReturnValue(true);

		render(
			<ConditionalTooltip label="Test Label">
				<button>Click me</button>
			</ConditionalTooltip>,
		);

		fireEvent.pointerEnter(screen.getByText("Click me"));
		vi.advanceTimersByTime(600);
		expect(useTooltipStore.getState().isOpen).toBe(false);
	});

	it("shows tooltip after delay on pointer enter and hides on pointer leave", () => {
		render(
			<ConditionalTooltip label="Test Label">
				<button>Hover me</button>
			</ConditionalTooltip>,
		);

		fireEvent.pointerEnter(screen.getByText("Hover me"));
		expect(useTooltipStore.getState().isOpen).toBe(false);
		expect(useTooltipStore.getState().label).toBe("Test Label");

		vi.advanceTimersByTime(500);
		expect(useTooltipStore.getState().isOpen).toBe(true);

		fireEvent.pointerLeave(screen.getByText("Hover me"));
		expect(useTooltipStore.getState().isOpen).toBe(false);
	});

	it("reopens immediately while inside the 500ms warm threshold", () => {
		render(
			<ConditionalTooltip label="Warm Label">
				<button>Trigger</button>
			</ConditionalTooltip>,
		);

		const trigger = screen.getByText("Trigger");
		fireEvent.pointerEnter(trigger);
		vi.advanceTimersByTime(500);
		expect(useTooltipStore.getState().isOpen).toBe(true);

		fireEvent.pointerLeave(trigger);
		vi.advanceTimersByTime(200);
		fireEvent.pointerEnter(trigger);
		expect(useTooltipStore.getState().isOpen).toBe(true);
	});

	it("hides tooltip on click and preserves child handlers", () => {
		const onClick = vi.fn();
		const onPointerEnter = vi.fn();
		const onPointerLeave = vi.fn();

		render(
			<ConditionalTooltip
				delayDuration={250}
				label="Delayed"
			>
				<button
					onClick={onClick}
					onPointerEnter={onPointerEnter}
					onPointerLeave={onPointerLeave}
				>
					Action
				</button>
			</ConditionalTooltip>,
		);

		const button = screen.getByText("Action");
		fireEvent.pointerEnter(button);
		vi.advanceTimersByTime(250);
		expect(useTooltipStore.getState().isOpen).toBe(true);

		fireEvent.click(button);
		expect(useTooltipStore.getState().isOpen).toBe(false);
		fireEvent.pointerLeave(button);

		expect(onPointerEnter).toHaveBeenCalledTimes(1);
		expect(onClick).toHaveBeenCalledTimes(1);
		expect(onPointerLeave).toHaveBeenCalledTimes(1);
	});
});
