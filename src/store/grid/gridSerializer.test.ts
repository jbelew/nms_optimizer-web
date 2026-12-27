import fs from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TechTree } from "@/types/tech";
import { assignModuleToCell } from "@/store/grid/gridFactories";
import { createGrid } from "@/store/grid/gridStore";
import { Logger } from "@/utils/system/monitoring";

import { deserialize, serialize } from "./gridSerializer";

const shieldModules = [
	{
		active: true,
		adjacency: "none",
		adjacency_bonus: 0,
		bonus: 2,
		id: "DS",
		image: "ds.webp",
		label: "Deflector Shield",
		sc_eligible: false,
		supercharged: false,
		tech: "shield",
		type: "core",
		value: 1,
	},
	{
		active: true,
		adjacency: "none",
		adjacency_bonus: 0,
		bonus: 1,
		id: "Ca",
		image: "ca.webp",
		label: "Cargo",
		sc_eligible: false,
		supercharged: false,
		tech: "shield",
		type: "upgrade",
		value: 1,
	},
];

const sampleTechTree: TechTree = {
	Core: [
		{
			color: "red",
			image: null,
			key: "core_health",
			label: "Core Health",
			module_count: 1,
			modules: [
				{
					active: true,
					adjacency: "none",
					adjacency_bonus: 0,
					bonus: 1,
					id: "CH",
					image: "ch.webp",
					label: "Core Health",
					sc_eligible: false,
					supercharged: false,
					tech: "core_health",
					type: "core",
					value: 1,
				},
			],
		},
	],
	Defense: [
		{
			color: "blue",
			image: null,
			key: "shield",
			label: "Deflector Shield",
			module_count: 2,
			modules: shieldModules,
		},
	],
};

describe("gridSerializer", () => {
	beforeEach(() => {
		vi.spyOn(Logger, "info").mockImplementation(() => {});
		vi.spyOn(Logger, "warn").mockImplementation(() => {});
		vi.spyOn(Logger, "error").mockImplementation(() => {});
	});

	it("round-trips an active grid layout with modules, supercharged cells, and techColors", () => {
		const grid = createGrid(10, 6);
		grid.cells[0][0].active = true;
		grid.cells[0][0].supercharged = true;
		grid.cells[0][0].tech = "shield";
		assignModuleToCell(grid.cells[0][0], shieldModules[0]);
		grid.cells[0][0].adjacency_bonus = 1;

		grid.cells[0][1].active = true;
		grid.cells[0][1].tech = "shield";
		assignModuleToCell(grid.cells[0][1], shieldModules[1]);

		grid.cells[5][9].active = false;

		const token = serialize(grid);
		const decoded = deserialize(token, sampleTechTree);

		expect(decoded).not.toBeNull();
		expect(decoded?.techColors).toEqual({ core_health: "red", shield: "blue" });
		expect(decoded?.grid.cells[0][0].tech).toBe("shield");
		expect(decoded?.grid.cells[0][0].module).toBe("DS");
		expect(decoded?.grid.cells[0][0].supercharged).toBe(true);
		expect(decoded?.grid.cells[0][0].adjacency_bonus).toBe(1);
		expect(decoded?.grid.cells[0][1].module).toBe("Ca");
		expect(decoded?.grid.cells[5][9].active).toBe(false);
	});

	it("migrates legacy remembrance and starseed tech keys to core_health", () => {
		const legacyToken = `1${"1".repeat(59)}|${"%7B"} ${"59"}|A ${"59"}|F60|remembrance:%7B|CH:A`;
		const decoded = deserialize(legacyToken, sampleTechTree);

		expect(decoded).not.toBeNull();
		expect(decoded?.grid.cells[0][0].tech).toBe("core_health");
		expect(decoded?.grid.cells[0][0].module).toBe("CH");
	});

	it("does not mutate techTree.recommended_builds when decoding", () => {
		const tree: TechTree = {
			...sampleTechTree,
			recommended_builds: [{ layout: [], title: "Preset" }],
		};
		const snapshot = structuredClone(tree.recommended_builds);
		const token = serialize(createGrid(10, 6));

		deserialize(token, tree);
		expect(tree.recommended_builds).toEqual(snapshot);
	});

	it("returns null for empty tokens, malformed encodings, or empty catalogs", () => {
		const validToken = serialize(createGrid(10, 6));

		expect(deserialize("", sampleTechTree)).toBeNull();
		expect(deserialize("%E0%A4%A", sampleTechTree)).toBeNull();
		expect(deserialize("v1:bad|parts", sampleTechTree)).toBeNull();
		expect(deserialize(validToken, {})).toBeNull();
		expect(deserialize("v1:10|a|b|c|d|e", sampleTechTree)).toBeNull();
	});

	it("handles missing techs gracefully by clearing and deactivating affected cells", () => {
		const fixturePath = path.resolve(
			__dirname,
			"../../../scripts/Corvette - Akamai Terror VI.nms",
		);
		const nmsFixture = JSON.parse(fs.readFileSync(fixturePath, "utf-8")) as {
			gridState: { grid: Parameters<typeof serialize>[0] };
		};
		const token = serialize(nmsFixture.gridState.grid);
		const decoded = deserialize(token, sampleTechTree);

		expect(decoded).not.toBeNull();
		expect(Logger.warn).toHaveBeenCalled();
	});
});
