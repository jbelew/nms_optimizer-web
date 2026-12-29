import type { TechTree } from "@/types/tech";
import { assignModuleToCell, resetCellContent } from "@/store/grid/gridFactories";
import { createGrid } from "@/store/grid/gridStore";
import { Logger } from "@/utils/system/monitoring";
import { getTechTreeMaps } from "@/utils/tech/techTreeUtils";

import type { Grid } from "./gridTypes";

/**
 * Current version prefix of the Shared Grid serialization format.
 */
const SERIALIZATION_VERSION = "v1";

/**
 * Character codes and delimiters used in the Shared Grid wire format.
 */
const GRID_SERIALIZATION_CONSTANTS = {
	DELIMITER_CHAR: "|",
	DELIMITER_CODE: 124,
	MODULE_START_CODE: 65,
	TECH_START_CODE: 123,
};

/**
 * Result returned by {@link deserialize} when decoding a Shared Grid token.
 *
 * @see {@link deserialize}
 * @see {@link ./gridSerializer.test.ts Unit Tests}
 *
 * @category State
 */
export interface DeserializedGrid {
	/** Reconstructed 10×6 grid layout populated from the active TechTree. */
	grid: Grid;
	/** Technology Category color registry derived from the provided TechTree. */
	techColors: Record<string, string>;
}

/**
 * Compresses a string using Run-Length Encoding (RLE).
 *
 * @param input - Raw string to compress.
 *
 * @returns RLE-compressed string.
 */
const compressRLE = (input: string): string => {
	if (!input) return "";
	let compressed = "";
	let count = 1;

	for (let i = 0; i < input.length; i++) {
		if (i + 1 < input.length && input[i] === input[i + 1]) {
			count++;
		} else {
			compressed += input[i];

			if (count > 1) {
				compressed += count.toString();
			}

			count = 1;
		}
	}

	return compressed;
};

/**
 * Decompresses a Run-Length Encoded (RLE) string produced by {@link compressRLE}.
 *
 * @param input - Compressed string to expand.
 *
 * @returns Expanded original string.
 */
const decompressRLE = (input: string): string => {
	if (!input) return "";
	let decompressed = "";
	let i = 0;

	while (i < input.length) {
		const currentChar = input[i];
		i++;
		let countStr = "";

		while (i < input.length && input[i] >= "0" && input[i] <= "9") {
			countStr += input[i];
			i++;
		}

		const count = countStr ? parseInt(countStr, 10) : 1;
		decompressed += currentChar.repeat(count);
	}

	return decompressed;
};

/**
 * Serializes a grid layout into a compact, URL-safe Shared Grid token.
 *
 * @remarks
 * Format: `v1:<grid>|<techRle>|<moduleRle>|<adjBonusRle>|<techMap>|<moduleMap>`.
 *
 * @param grid - Active grid state to encode.
 *
 * @returns Encoded Shared Grid token string.
 *
 * @see {@link deserialize}
 * @see {@link Grid}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const token = serialize(currentGrid);
 * // returns "v1:111000...|...|...|...|...|..."
 * ```
 */
export const serialize = (grid: Grid): string => {
	const techMap: Record<string, string> = {};
	const moduleMap: Record<string, string> = {};

	let nextTechCode = GRID_SERIALIZATION_CONSTANTS.TECH_START_CODE;
	let nextModuleCode = 0;

	const allCells = grid.cells.flat();

	const gridString = allCells
		.map((cell) =>
			cell.active ?
				cell.supercharged ?
					"2"
				:	"1"
			:	"0",
		)
		.join("");

	const techString = allCells
		.map((cell) => {
			if (!cell.tech) return " ";
			if (techMap[cell.tech]) return techMap[cell.tech];

			if (nextTechCode === GRID_SERIALIZATION_CONSTANTS.DELIMITER_CODE) nextTechCode++;
			const code = String.fromCharCode(nextTechCode++);
			techMap[cell.tech] = code;

			return code;
		})
		.join("");

	const moduleString = allCells
		.map((cell) =>
			cell.module ?
				moduleMap[cell.module]
				|| (moduleMap[cell.module] = String.fromCharCode(
					nextModuleCode++ + GRID_SERIALIZATION_CONSTANTS.MODULE_START_CODE,
				))
			:	" ",
		)
		.join("");

	const adjBonusString = allCells
		.map((cell) => ((cell.adjacency_bonus ?? 0) !== 0 ? "T" : "F"))
		.join("");

	const compressedTech = compressRLE(techString);
	const compressedModule = compressRLE(moduleString);
	const compressedAdjBonus = compressRLE(adjBonusString);

	const techMapString = Object.entries(techMap)
		.map(([key, value]) => `${key}:${value}`)
		.join(",");
	const moduleMapString = Object.entries(moduleMap)
		.map(([key, value]) => `${key}:${value}`)
		.join(",");

	const payload = `${gridString}|${compressedTech}|${compressedModule}|${compressedAdjBonus}|${techMapString}|${moduleMapString}`;

	return `${SERIALIZATION_VERSION}:${payload}`;
};

/**
 * Pure Shared Grid codec that decodes an encoded token against a pre-fetched `TechTree`.
 *
 * @remarks
 * Performs no network requests and triggers no store mutations. Validates technologies
 * and modules against `techTreeData`, maps legacy `remembrance`/`starseed` keys to
 * `core_health`, and skips cells referencing removed technologies cleanly.
 *
 * @param serializedGrid - Encoded Shared Grid token from the `grid` query parameter.
 * @param techTreeData - Already-fetched and validated `TechTree` catalog for the target Platform Type.
 *
 * @returns Decoded {@link DeserializedGrid}, or `null` when the token or catalog is invalid.
 *
 * @see {@link serialize}
 * @see {@link DeserializedGrid}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const decoded = deserialize(token, techTree);
 * // returns { grid: { width: 10, height: 6, cells: [...] }, techColors: { ... } } | null
 * ```
 */
export const deserialize = (
	serializedGrid: string,
	techTreeData: TechTree,
): DeserializedGrid | null => {
	try {
		if (!serializedGrid) {
			Logger.warn("No serialized grid data found. Skipping deserialization.");

			return null;
		}

		if (!techTreeData || Object.keys(techTreeData).length === 0) {
			Logger.error("Tech tree data is empty. Fetch likely failed.");

			return null;
		}

		let decoded: string;

		try {
			decoded = decodeURIComponent(serializedGrid);
		} catch (decodeError) {
			Logger.warn("Failed to decodeURIComponent. Skipping deserialization.", {
				error: decodeError,
			});

			return null;
		}

		if (!decoded) {
			Logger.warn("Failed to decodeURIComponent. Skipping deserialization.");

			return null;
		}

		let payload = decoded;
		const isVersioned = /^v\d+:/.test(decoded);
		const version = isVersioned ? decoded.substring(0, decoded.indexOf(":")) : "v0";

		if (isVersioned) {
			payload = decoded.substring(decoded.indexOf(":") + 1);
			Logger.info(`Deserializing grid with version: ${version}`);
		} else {
			Logger.info(`Deserializing legacy grid (${version})`);
		}

		const parts = payload.split(GRID_SERIALIZATION_CONSTANTS.DELIMITER_CHAR);

		if (parts.length !== 6) {
			Logger.warn("Invalid serialized grid format", {
				expected: 6,
				received: parts.length,
			});

			return null;
		}

		const [
			gridString,
			compressedTech,
			compressedModule,
			compressedAdjBonus,
			techMapString,
			moduleMapString,
		] = parts;

		if (
			[
				gridString,
				compressedTech,
				compressedModule,
				compressedAdjBonus,
				techMapString,
				moduleMapString,
			].some((part) => part === undefined)
		) {
			Logger.warn("Invalid serialized grid format. Missing parts. Skipping deserialization.");

			return null;
		}

		const newGrid = createGrid(10, 6);
		const expectedLength = newGrid.width * newGrid.height;

		const decompressedTech = decompressRLE(compressedTech);
		const decompressedModule = decompressRLE(compressedModule);
		const decompressedAdjBonus = decompressRLE(compressedAdjBonus);

		if (
			gridString.length !== expectedLength
			|| decompressedTech.length !== expectedLength
			|| decompressedModule.length !== expectedLength
			|| decompressedAdjBonus.length !== expectedLength
		) {
			Logger.warn(
				`Invalid serialized grid format: String length mismatch. Expected ${expectedLength}. Got Grid: ${gridString.length}, Tech: ${decompressedTech.length}, Module: ${decompressedModule.length}, AdjBonus: ${decompressedAdjBonus.length}. Skipping deserialization.`,
			);

			return null;
		}

		const techMap = new Map<string, string>();

		for (const entry of (techMapString || "").split(",")) {
			if (!entry) continue;
			const [key, value] = entry.split(":");

			if (key && value) {
				const migratedKey =
					key === "remembrance" || key === "starseed" ? "core_health" : key;
				techMap.set(value, migratedKey);
			}
		}

		const moduleMap = new Map<string, string>();

		for (const entry of (moduleMapString || "").split(",")) {
			if (!entry) continue;
			const [key, value] = entry.split(":");

			if (key && value) {
				moduleMap.set(value, key);
			}
		}

		const { modulesMap, techColors, validTechKeys } = getTechTreeMaps(techTreeData);

		const missingTechs = new Set<string>();

		for (const techChar of techMap.values()) {
			if (techChar !== " " && !validTechKeys.has(techChar)) {
				missingTechs.add(techChar);
			}
		}

		if (missingTechs.size > 0) {
			Logger.warn(
				`Grid deserialization warning: The following techs no longer exist in the API: ${Array.from(missingTechs).join(", ")}. They will be skipped. This may be due to API changes since the grid was shared.`,
			);
		}

		let index = 0;
		let skippedCellsCount = 0;

		for (let r = 0; r < newGrid.height; r++) {
			for (let c = 0; c < newGrid.width; c++) {
				const cell = newGrid.cells[r][c];
				const gridChar = gridString[index];
				cell.active = gridChar !== "0";
				cell.supercharged = gridChar === "2";

				const techChar = decompressedTech[index];
				const techName = techChar === " " ? null : (techMap.get(techChar) ?? null);
				const moduleChar = decompressedModule[index];
				const moduleId = moduleChar === " " ? null : (moduleMap.get(moduleChar) ?? null);
				const adjBonusChar = decompressedAdjBonus[index];

				resetCellContent(cell);
				cell.adjacency_bonus = adjBonusChar === "T" ? 1.0 : 0.0;

				if (techName && !validTechKeys.has(techName)) {
					Logger.warn(
						`Cell [${r},${c}] references missing tech: ${techName}. Skipping cell content.`,
					);
					cell.tech = null;
					cell.active = false;
					skippedCellsCount++;
				} else {
					cell.tech = techName;
				}

				if (moduleId && techName) {
					const moduleData = modulesMap.get(`${techName}/${moduleId}`);

					if (moduleData) {
						assignModuleToCell(cell, moduleData);
					} else {
						Logger.warn(
							`Module data not found for tech: ${techName}, module ID: ${moduleId}. Cell state might be incomplete.`,
						);
					}
				}

				index++;
			}
		}

		if (skippedCellsCount > 0) {
			Logger.warn(
				`Grid deserialization: Skipped ${skippedCellsCount} cells due to missing techs in API.`,
			);
		}

		return { grid: newGrid, techColors };
	} catch (error: unknown) {
		if (error instanceof Error) {
			Logger.error("Error deserializing grid:", error);
		} else {
			Logger.error("An unknown error occurred during grid deserialization:", error);
		}

		return null;
	}
};
