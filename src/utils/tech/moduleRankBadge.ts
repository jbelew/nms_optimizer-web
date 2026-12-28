/**
 * Shared Module Rank Order badge classification and screenshot legend formatting utilities.
 *
 * @see {@link ./moduleRankBadge.test.ts Unit Tests}
 *
 * @module utils/tech/moduleRankBadge
 */

import type { Grid } from "@/store/grid/gridStore";

/** Word-boundary regular expressions for Module Rank Order tier matching (avoids matching `"tau"` inside `"Minotaur"`). */
const TIER_SIGMA_REGEX = /\bsigma\b/;
const TIER_TAU_REGEX = /\btau\b/;
const TIER_THETA_REGEX = /\btheta\b/;

/** Canonical legend ordering and labels rendered in exported PNG screenshot footers. */
const SCREENSHOT_LEGEND_ENTRIES: readonly (readonly [ModuleRankBadgeKind, string])[] = [
	["upgrade", "1–3: Upgrades"],
	["reactor", "R1–R3: Reactors"],
	["cosmetic", "C1–C3: Cosmetics"],
	["salvaged", "S1–S3: Salvaged"],
	["forbidden", "F1–F3: Forbidden"],
];

/**
 * Semantic classification and display text for a Module Rank Order badge.
 *
 * @category Utilities
 */
export interface ModuleRankBadge {
	/** Semantic Module Group category controlling color hierarchy. */
	kind: ModuleRankBadgeKind;
	/** Short badge code rendered inside the cell (`S1`–`S3`, `F1`–`F3`, `R1`–`R3`, `C1`–`C3`, `1`–`3`). */
	label: string;
}

/**
 * Semantic Module Group kind associated with a Module Rank Order badge.
 */
type ModuleRankBadgeKind = "cosmetic" | "forbidden" | "reactor" | "salvaged" | "upgrade";

/**
 * Formats a compact one-line legend describing only the Module Rank Order badge kinds
 * currently placed in active slots on the grid.
 *
 * @remarks
 * Inspects only active occupied slots with labels and emits entries in fixed canonical
 * order so exported PNG screenshot footers stay compact and predictable across builds.
 *
 * @param grid - The inventory grid to inspect for active ranked modules.
 *
 * @returns A `" · "`-separated legend string, or `null` if no ranked badges are present.
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const legend = formatScreenshotBadgeLegend(grid);
 * // returns "1–3: Upgrades · R1–R3: Reactors · C1–C3: Cosmetics"
 * ```
 */
export function formatScreenshotBadgeLegend(grid: Grid): null | string {
	const presentKinds = new Set<ModuleRankBadgeKind>();

	for (const row of grid.cells) {
		for (const cell of row) {
			if (!cell.active || !cell.module || !cell.label) {
				continue;
			}

			const badge = resolveModuleRankBadge(cell.label);

			if (badge) {
				presentKinds.add(badge.kind);
			}
		}
	}

	if (presentKinds.size === 0) {
		return null;
	}

	const parts: string[] = [];

	for (const [kind, text] of SCREENSHOT_LEGEND_ENTRIES) {
		if (presentKinds.has(kind)) {
			parts.push(text);
		}
	}

	return parts.join(" · ");
}

/**
 * Determines the short Module Rank Order badge (`S1`–`S3`, `F1`–`F3`, `R1`–`R3`, `C1`–`C3`, `1`–`3`)
 * from a technology module's display label based on its tier (Theta, Tau, Sigma).
 *
 * @remarks
 * Uses word-boundary regexes for tier detection (preventing `"tau"` inside `"Minotaur"`
 * from matching) and evaluates Salvaged/Forbidden/Reactor prefixes before Cosmetic and
 * procedural Upgrade fallbacks.
 *
 * @param label - The display label of the technology module.
 *
 * @returns The structured Module Rank Order badge, or `null` if not applicable.
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * resolveModuleRankBadge("Reactor Theta Module");
 * // returns { kind: "reactor", label: "R1" }
 * ```
 */
export function resolveModuleRankBadge(label: string | undefined): ModuleRankBadge | null {
	if (!label) return null;

	const lowerLabel = label.toLowerCase();

	let tier = "";
	if (TIER_THETA_REGEX.test(lowerLabel)) tier = "1";
	else if (TIER_TAU_REGEX.test(lowerLabel)) tier = "2";
	else if (TIER_SIGMA_REGEX.test(lowerLabel)) tier = "3";

	if (!tier) return null;

	if (lowerLabel.includes("salvaged")) return { kind: "salvaged", label: `S${tier}` };
	if (lowerLabel.includes("forbidden")) return { kind: "forbidden", label: `F${tier}` };
	if (lowerLabel.includes("reactor")) return { kind: "reactor", label: `R${tier}` };

	const isBooster =
		lowerLabel.includes("booster")
		|| lowerLabel.includes("habitation")
		|| lowerLabel.includes("array")
		|| lowerLabel.includes("arcadia")
		|| lowerLabel.includes("ion barrier")
		|| lowerLabel.includes("deflector shield")
		|| lowerLabel.includes("mag-field")
		|| lowerLabel.includes("thunderbird")
		|| lowerLabel.includes("torpedo")
		|| lowerLabel.includes("landing")
		|| lowerLabel.includes("platform")
		|| lowerLabel.includes("defense cannon")
		|| lowerLabel.includes("deadeye");

	if (isBooster) return { kind: "cosmetic", label: `C${tier}` };
	if (lowerLabel.includes("upgrade")) return { kind: "upgrade", label: tier };

	return null;
}
