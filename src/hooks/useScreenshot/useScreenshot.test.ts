import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createGrid } from "@/store/grid/gridFactories";
import { useGridStore } from "@/store/grid/gridStore";
import { useUiStore } from "@/store/ui/uiStore";

import { useScreenshot } from "./useScreenshot";

const mockToCanvas = vi.fn();

vi.mock("html-to-image", () => ({
	toCanvas: (...args: unknown[]) => mockToCanvas(...args),
}));

vi.mock("react-i18next", () => ({
	useTranslation: () => ({
		t: (key: string) => key,
	}),
}));

vi.mock("@/components/Toast/toastStore", () => ({
	showError: vi.fn(),
	showSuccess: vi.fn(),
}));

vi.mock("@/utils/analytics/tracking", () => ({
	sendEvent: vi.fn(),
}));

describe("useScreenshot", () => {
	let mockCtx: {
		arcTo: ReturnType<typeof vi.fn>;
		beginPath: ReturnType<typeof vi.fn>;
		fill: ReturnType<typeof vi.fn>;
		fillStyle: string;
		fillText: ReturnType<typeof vi.fn>;
		font: string;
		globalCompositeOperation: string;
		lineTo: ReturnType<typeof vi.fn>;
		lineWidth: number;
		measureText: ReturnType<typeof vi.fn>;
		moveTo: ReturnType<typeof vi.fn>;
		restore: ReturnType<typeof vi.fn>;
		roundRect: ReturnType<typeof vi.fn>;
		save: ReturnType<typeof vi.fn>;
		scale: ReturnType<typeof vi.fn>;
		stroke: ReturnType<typeof vi.fn>;
		strokeStyle: string;
		textAlign: string;
		textBaseline: string;
	};

	let mockCanvas: HTMLCanvasElement;

	beforeEach(() => {
		vi.clearAllMocks();

		mockCtx = {
			arcTo: vi.fn(),
			beginPath: vi.fn(),
			fill: vi.fn(),
			fillStyle: "",
			fillText: vi.fn(),
			font: "",
			globalCompositeOperation: "",
			lineTo: vi.fn(),
			lineWidth: 0,
			measureText: vi.fn(() => ({ width: 100 })),
			moveTo: vi.fn(),
			restore: vi.fn(),
			roundRect: vi.fn(),
			save: vi.fn(),
			scale: vi.fn(),
			stroke: vi.fn(),
			strokeStyle: "",
			textAlign: "",
			textBaseline: "",
		};

		mockCanvas = document.createElement("canvas");
		mockCanvas.width = 640;
		mockCanvas.height = 425;
		Object.defineProperty(mockCanvas, "getContext", {
			configurable: true,
			value: vi.fn(() => mockCtx),
		});
		vi.spyOn(mockCanvas, "toDataURL").mockReturnValue("data:image/png;base64,fake");

		mockToCanvas.mockResolvedValue(mockCanvas);

		vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

		act(() => {
			useGridStore.getState().resetGrid();
			useGridStore.setState({
				buildName: "",
				grid: createGrid(4, 2),
			});
			useUiStore.setState({
				hoveredGridTech: null,
				hoveredTech: null,
			});
		});
	});

	it("keeps original canvas height and omits badge legend when no ranked modules are present", async () => {
		const element = document.createElement("div");
		Object.defineProperty(element, "offsetWidth", { value: 600 });
		Object.defineProperty(element, "offsetHeight", { value: 400 });

		const { result } = renderHook(() => useScreenshot());

		await act(async () => {
			await result.current.handleScreenshot(element);
		});

		expect(mockToCanvas).toHaveBeenCalledWith(
			element,
			expect.objectContaining({
				height: 425,
				pixelRatio: 2,
				width: 640,
			}),
		);
		expect(mockCtx.save).toHaveBeenCalledTimes(1);
		expect(mockCtx.scale).toHaveBeenCalledWith(2, 2);
		expect(mockCtx.restore).toHaveBeenCalledTimes(1);
		expect(mockCtx.fillText).toHaveBeenCalledTimes(2);
	});

	it("clears hoveredTech, expands canvas height by 20px, and draws compact legend when ranked modules are present", async () => {
		const grid = createGrid(4, 2);
		grid.cells[0][0] = {
			...grid.cells[0][0],
			active: true,
			label: "Medusa-Class Reactor Theta",
			module: "reactor-1",
		};
		grid.cells[0][1] = {
			...grid.cells[0][1],
			active: true,
			label: "Sigma Upgrade",
			module: "up-3",
		};

		act(() => {
			useGridStore.setState({ grid });
			useUiStore.setState({ hoveredGridTech: "pulse", hoveredTech: "pulse" });
		});

		const element = document.createElement("div");
		Object.defineProperty(element, "offsetWidth", { value: 600 });
		Object.defineProperty(element, "offsetHeight", { value: 400 });

		const { result } = renderHook(() => useScreenshot());

		await act(async () => {
			await result.current.handleScreenshot(element);
		});

		expect(useUiStore.getState().hoveredGridTech).toBeNull();
		expect(useUiStore.getState().hoveredTech).toBeNull();
		expect(mockToCanvas).toHaveBeenCalledWith(
			element,
			expect.objectContaining({
				height: 445,
				pixelRatio: 2,
				width: 640,
			}),
		);
		expect(mockCtx.scale).toHaveBeenCalledWith(2, 2);
		expect(mockCtx.fillText).toHaveBeenCalledWith(
			"1–3: Upgrades · R1–R3: Reactors",
			320,
			425,
			600,
		);
	});

	it("promotes srcset images to their 2x source and awaits decode before toCanvas, then restores attributes", async () => {
		const element = document.createElement("div");
		Object.defineProperty(element, "offsetWidth", { value: 600 });
		Object.defineProperty(element, "offsetHeight", { value: 400 });

		const img = document.createElement("img");
		img.setAttribute("src", "/assets/img/grid/starship/pulse.webp?v=1");
		img.setAttribute(
			"srcset",
			"/assets/img/grid/starship/pulse.webp?v=1 1x, /assets/img/grid/starship/pulse@2x.webp?v=1 2x",
		);

		let decoded = false;
		const decodeMock = vi.fn(async () => {
			decoded = true;
		});
		Object.defineProperty(img, "decode", { configurable: true, value: decodeMock });
		element.appendChild(img);

		mockToCanvas.mockImplementationOnce(async () => {
			expect(decoded).toBe(true);
			expect(img.getAttribute("src")).toBe("/assets/img/grid/starship/pulse@2x.webp?v=1");
			expect(img.hasAttribute("srcset")).toBe(false);

			return mockCanvas;
		});

		const { result } = renderHook(() => useScreenshot());

		await act(async () => {
			await result.current.handleScreenshot(element);
		});

		expect(decodeMock).toHaveBeenCalledTimes(1);
		expect(img.getAttribute("src")).toBe("/assets/img/grid/starship/pulse.webp?v=1");
		expect(img.getAttribute("srcset")).toBe(
			"/assets/img/grid/starship/pulse.webp?v=1 1x, /assets/img/grid/starship/pulse@2x.webp?v=1 2x",
		);
	});

	it("restores original src and srcset when toCanvas rejects", async () => {
		const element = document.createElement("div");
		Object.defineProperty(element, "offsetWidth", { value: 600 });
		Object.defineProperty(element, "offsetHeight", { value: 400 });

		const img = document.createElement("img");
		img.setAttribute("src", "/assets/img/grid/starship/pulse.webp?v=1");
		img.setAttribute(
			"srcset",
			"/assets/img/grid/starship/pulse.webp?v=1 1x, /assets/img/grid/starship/pulse@2x.webp?v=1 2x",
		);
		Object.defineProperty(img, "decode", {
			configurable: true,
			value: vi.fn().mockResolvedValue(undefined),
		});
		element.appendChild(img);

		mockToCanvas.mockRejectedValueOnce(new Error("capture failed"));

		const { result } = renderHook(() => useScreenshot());

		await act(async () => {
			await result.current.handleScreenshot(element);
		});

		expect(img.getAttribute("src")).toBe("/assets/img/grid/starship/pulse.webp?v=1");
		expect(img.getAttribute("srcset")).toBe(
			"/assets/img/grid/starship/pulse.webp?v=1 1x, /assets/img/grid/starship/pulse@2x.webp?v=1 2x",
		);
	});
});
