import { describe, expect, it } from "vitest";

import { createGrid } from "@/store/grid/gridFactories";

import { formatScreenshotBadgeLegend, resolveModuleRankBadge } from "./moduleRankBadge";

describe("resolveModuleRankBadge", () => {
	it.each([
		["Salvaged Theta Module", { kind: "salvaged", label: "S1" }],
		["Salvaged Tau Module", { kind: "salvaged", label: "S2" }],
		["Salvaged Sigma Module", { kind: "salvaged", label: "S3" }],
		["Forbidden Theta Module", { kind: "forbidden", label: "F1" }],
		["Forbidden Tau Module", { kind: "forbidden", label: "F2" }],
		["Forbidden Sigma Module", { kind: "forbidden", label: "F3" }],
		["Reactor Theta Module", { kind: "reactor", label: "R1" }],
		["Reactor Tau Module", { kind: "reactor", label: "R2" }],
		["Reactor Sigma Module", { kind: "reactor", label: "R3" }],
		["Theta Booster", { kind: "cosmetic", label: "C1" }],
		["Arcadia Heavy Booster Tau", { kind: "cosmetic", label: "C2" }],
		["Sigma Ion Barrier", { kind: "cosmetic", label: "C3" }],
		["Theta Upgrade", { kind: "upgrade", label: "1" }],
		["Tau Upgrade", { kind: "upgrade", label: "2" }],
		["Sigma Upgrade", { kind: "upgrade", label: "3" }],
		["[3] Minotaur Cannon Upgrade Sigma", { kind: "upgrade", label: "3" }],
		["Salvaged Forbidden Reactor Theta", { kind: "salvaged", label: "S1" }],
		["Forbidden Reactor Tau", { kind: "forbidden", label: "F2" }],
	])("classifies %s accurately", (label, expected) => {
		expect(resolveModuleRankBadge(label)).toEqual(expected);
	});

	it.each([undefined, "", "Pulse Drive", "Hazard Protection", "Regular Theta Module"])(
		"returns null for non-ranked label %s",
		(label) => {
			expect(resolveModuleRankBadge(label)).toBeNull();
		},
	);
});

describe("formatScreenshotBadgeLegend", () => {
	it("returns null for an empty grid", () => {
		expect(formatScreenshotBadgeLegend(createGrid(4, 2))).toBeNull();
	});

	it("returns null when only core or non-ranked modules are placed", () => {
		const grid = createGrid(4, 2);
		grid.cells[0][0] = {
			...grid.cells[0][0],
			active: true,
			label: "Pulse Engine",
			module: "pulse-core",
		};

		expect(formatScreenshotBadgeLegend(grid)).toBeNull();
	});

	it("ignores inactive cells and cells without a placed module", () => {
		const grid = createGrid(4, 2);
		grid.cells[0][0] = {
			...grid.cells[0][0],
			active: false,
			label: "Reactor Theta Module",
			module: "reactor-1",
		};
		grid.cells[0][1] = {
			...grid.cells[0][1],
			active: true,
			label: "Theta Upgrade",
			module: null,
		};

		expect(formatScreenshotBadgeLegend(grid)).toBeNull();
	});

	it("formats upgrades-only legend", () => {
		const grid = createGrid(4, 2);
		grid.cells[0][0] = {
			...grid.cells[0][0],
			active: true,
			label: "Theta Upgrade",
			module: "up-1",
		};

		expect(formatScreenshotBadgeLegend(grid)).toBe("1–3: Upgrades");
	});

	it("formats Corvette legend in canonical order regardless of placement order", () => {
		const grid = createGrid(4, 2);
		grid.cells[0][0] = {
			...grid.cells[0][0],
			active: true,
			label: "Arcadia Heavy Booster Theta",
			module: "cos-1",
		};
		grid.cells[0][1] = {
			...grid.cells[0][1],
			active: true,
			label: "Reactor Sigma Module",
			module: "rec-1",
		};
		grid.cells[0][2] = {
			...grid.cells[0][2],
			active: true,
			label: "Tau Upgrade",
			module: "up-2",
		};

		expect(formatScreenshotBadgeLegend(grid)).toBe(
			"1–3: Upgrades · R1–R3: Reactors · C1–C3: Cosmetics",
		);
	});

	it("formats Exosuit legend with upgrades, salvaged, and forbidden modules", () => {
		const grid = createGrid(4, 2);
		grid.cells[0][0] = {
			...grid.cells[0][0],
			active: true,
			label: "Forbidden Tau Module",
			module: "forb-2",
		};
		grid.cells[0][1] = {
			...grid.cells[0][1],
			active: true,
			label: "Salvaged Theta Module",
			module: "salv-1",
		};
		grid.cells[0][2] = {
			...grid.cells[0][2],
			active: true,
			label: "Sigma Upgrade",
			module: "up-3",
		};

		expect(formatScreenshotBadgeLegend(grid)).toBe(
			"1–3: Upgrades · S1–S3: Salvaged · F1–F3: Forbidden",
		);
	});
});
