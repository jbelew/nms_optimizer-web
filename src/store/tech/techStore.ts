// src/store/tech/techStore.ts
import type { StorageValue } from "zustand/middleware";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { shallow } from "zustand/shallow";

import type { TechTreeItem } from "@/types/tech";
import { debounceSetItem } from "@/store/shared/debouncedStorage";
import { safeGetItem, safeRemoveItem, safeSetItem } from "@/utils/browser/environment";

import { resolveActiveTechVariant, validateModuleSelections } from "./techRules";

/**
 * Metadata representing the calculated bonus status for a specific technology.
 */
export type BonusStatusData = {
	/** Identifier for the icon to display in the UI. */
	icon: "check" | "lightning" | "warning" | null;
	/** The calculated efficiency percentage. */
	percent: number;
};

/**
 * Batched solve-result payload for a single Technology Category.
 *
 * @see {@link BonusStatusData}
 * @see {@link TechStore}
 *
 * @category State
 */
interface TechResultUpdate {
	/** Calculated Solve Quality icon and delta percentage. */
	bonusStatus: BonusStatusData;
	/** Theoretical maximum bonus percentage returned by the solver. */
	maxBonus: number;
	/** Actual bonus percentage achieved by the solver. */
	solvedBonus: number;
	/** Identifier of the solver method used. */
	solveMethod: string;
}

const debouncedStorage = {
	getItem: (name: string) => {
		const item = safeGetItem(name);

		return item ? JSON.parse(item) : null;
	},
	removeItem: (name: string) => {
		safeRemoveItem(name);
	},
	setItem: debounceSetItem<Partial<TechStore>>(
		async (name: string, value: StorageValue<Partial<TechStore>>) => {
			safeSetItem(name, JSON.stringify(value));
		},
		500,
		"Failed to save TechStore to localStorage",
	),
};

/**
 * Combined type representing both the state and actions of the global technology store.
 *
 * @remarks
 * This store maintains the "inventory" of technology groups and the user's
 * current module selections. It also caches the last successful solve results
 * for each tech category.
 *
 * @see {@link useTechStore}
 * @see {@link TechTreeItem}
 *
 * @category State
 */
export interface TechStore {
	/** The currently active Technology Variant identifier for each technology. */
	activeGroups: { [key: string]: string };
	/** Mapping of technology keys to their calculated status data. */
	bonusStatus: Record<string, BonusStatusData>;
	/** User-selected module IDs for each technology, used as input for the solver. */
	checkedModules: { [key: string]: string[] };
	/** Resets all technology status mappings. */
	clearAllBonusStatus: () => void;
	/**
	 * Resets all technologies to their default module selections.
	 *
	 * @remarks
	 * Automatically respects the active Technology Variant for each technology
	 * to fetch the correct default checked module states.
	 *
	 * @returns {void} Updates the store state in place.
	 */
	clearAllCheckedModules: () => void;
	/** Resets the entire module selection registry. */
	clearAllModuleSelections: () => void;

	/**
	 * Deselects all modules for a specific technology.
	 *
	 * @param {string} tech - The technology key.
	 */
	clearCheckedModules: (tech: string) => void;
	/** Purges all previous optimization results (max bonus and solved bonus). */
	clearResult: () => void;
	/** Purges all technology metadata, active groups, and module selections. */
	clearTechGroups: () => void;
	/**
	 * Atomically clears bonus status, max bonus, solved bonus, and solve method for a technology.
	 *
	 * @param tech - The Technology Category identifier to clear.
	 */
	clearTechResult: (tech: string) => void;
	/** Retrieves the currently selected module IDs for a given technology. */
	getModuleSelection: (tech: string) => null | string[];
	/**
	 * Returns the color assigned to a specific technology.
	 *
	 * @param {string} tech - The technology key.
	 *
	 * @returns {string|undefined} The assigned color, or `undefined` if not found.
	 */
	getTechColor: (tech: string) => string | undefined;
	/**
	 * Initializes the entire technology store from API metadata.
	 *
	 * @param {Record<string, string>} colors - Tech-to-color mapping.
	 * @param {Record<string, TechTreeItem[]>} techGroups - Tech-to-groups mapping.
	 * @param {Record<string, string>} activeGroups - Tech-to-active-group-ID mapping.
	 * @param {Record<string, string[]>} initialCheckedModules - Initial module selections.
	 */
	initializeTechTree: (
		colors: { [key: string]: string },
		techGroups: { [key: string]: TechTreeItem[] },
		activeGroups: { [key: string]: string },
		initialCheckedModules: { [key: string]: string[] },
	) => void;
	/** Whether all currently checked modules match the default checked modules for each technology's active Technology Variant. */
	isDefaultModuleSelection: boolean;
	/**
	 * Mapping of technology keys to their theoretical maximum bonus.
	 * @type {Record<string, number>}
	 */
	maxBonus: { [key: string]: number };
	/** Atomically clears all technology metadata, selections, and solved results for a Platform Type switch. */
	resetForPlatform: () => void;
	/**
	 * Atomically resets all solved results, bonus statuses, and checked modules in a single batch.
	 *
	 * @remarks
	 * Consolidates what previously required multiple separate store mutations into a single `set()` invocation,
	 * preventing redundant subscriber notifications and associated INP rendering latency.
	 *
	 * @returns {void} Updates the store state in place.
	 */
	resetSession: () => void;
	/**
	 * Restores the technology state from saved build parameters.
	 *
	 * @remarks
	 * This action merges the saved `techState`, `bonusState`, and `moduleState` into the
	 * store, keeping fallback support for legacy `.nms` Build Files storing `moduleState.moduleSelections`.
	 *
	 * @param {object} params - The state components to restore.
	 * @param {Record<string, unknown>} params.techState - The serialized main tech state (checkedModules, maxBonus, solvedBonus, solveMethod).
	 * @param {Record<string, unknown>} [params.bonusState] - The serialized bonus status map.
	 * @param {Record<string, unknown>} [params.moduleState] - The serialized legacy module selection fallback state.
	 *
	 * @returns {void} Updates the store state in place.
	 *
	 * @see {@link ./techStore.test.ts Unit Tests}
	 */
	restoreTechState: (params: {
		bonusState?: Record<string, unknown>;
		moduleState?: Record<string, unknown>;
		techState: Record<string, unknown>;
	}) => void;
	/**
	 * Sets the active Technology Variant for a technology.
	 *
	 * @param {string} tech - The technology key.
	 * @param {string} groupType - The identifier for the new Technology Variant (e.g., `'normal'`, `'proc'`).
	 */
	setActiveGroup: (tech: string, groupType: string) => void;
	/**
	 * Batch updates the active Technology Variants for multiple technologies.
	 *
	 * @param {Record<string, string>} groups - Mapping of tech keys to their new Technology Variant identifiers.
	 */
	setActiveGroups: (groups: { [key: string]: string }) => void;
	/**
	 * Functional update for a technology's checked modules.
	 *
	 * @remarks
	 * Runs the proposed module selection updates through the validation rules engine
	 * (`validateModuleSelections`) to handle cascading de-selections. This action
	 * dynamically queries the active variant's full module list from the store.
	 *
	 * @param {string} tech - The technology key.
	 * @param {function(string[]): string[]} updater - Function that receives current modules and returns updated ones.
	 *
	 * @returns {void} Updates the store state in place.
	 *
	 * @see {@link validateModuleSelections} for the validation rules logic.
	 */
	setCheckedModules: (tech: string, updater: (prev?: string[]) => string[]) => void;
	/**
	 * Updates the global technology color registry.
	 *
	 * @param {Record<string, string>} colors - Mapping of tech keys to hex or CSS color names.
	 */
	setTechColors: (colors: { [key: string]: string }) => void;
	/**
	 * Updates the available technology groups.
	 *
	 * Re-initializes checked modules based on the new groups and existing module selections.
	 *
	 * @param {Record<string, TechTreeItem[]>} techGroups - The new technology groups mapping.
	 * @param {Record<string, string[]>} initialCheckedModules - Initial module selections.
	 */
	setTechGroups: (
		techGroups: { [key: string]: TechTreeItem[] },
		initialCheckedModules: { [key: string]: string[] },
	) => void;
	/**
	 * Atomically commits bonus status, max bonus, solved bonus, and solve method for a technology.
	 *
	 * @param tech - The Technology Category identifier.
	 * @param result - The batched solve-result payload.
	 */
	setTechResult: (tech: string, result: TechResultUpdate) => void;

	/**
	 * Mapping of technology keys to the actual bonus achieved by the solver.
	 * @type {Record<string, number>}
	 */
	solvedBonus: { [key: string]: number };
	/**
	 * Mapping of technology keys to the solver method string used
	 * @type {Record<string, string>}
	 */
	solveMethod: { [key: string]: string };
	/** Global registry of colors assigned to each technology category. */
	techColors: { [key: string]: string };
	/** List of available technology variants/groups (e.g., `'Standard'` vs `'Photonix'` for Pulse). */
	techGroups: { [key: string]: TechTreeItem[] };
}

/**
 * Determines whether all currently checked modules match the default checked modules
 * for each technology's active Technology Variant.
 *
 * @param state - The technology store state draft.
 *
 * @returns `true` if all module selections match their active variant defaults.
 */
const computeIsDefaultModuleSelection = (state: TechStore): boolean => {
	const techKeys = Object.keys(state.techGroups);

	if (techKeys.length === 0) {
		return Object.keys(state.checkedModules).length === 0;
	}

	return techKeys.every((tech) => {
		const activeVariant = resolveActiveTechVariant(
			state.techGroups[tech],
			state.activeGroups[tech],
		);
		const defaultIds =
			activeVariant ? activeVariant.modules.filter((m) => m.checked).map((m) => m.id) : [];
		const currentIds = state.checkedModules[tech] || [];

		return (
			currentIds.length === defaultIds.length
			&& defaultIds.every((id) => currentIds.includes(id))
		);
	});
};

/**
 * Recomputes the derived `isDefaultModuleSelection` flag on the mutable draft.
 *
 * @param state - The mutable technology store state draft.
 */
const recomputeDefaultFlag = (state: TechStore) => {
	if (!state) return;

	if (state.techGroups !== undefined && state.checkedModules !== undefined) {
		state.isDefaultModuleSelection = computeIsDefaultModuleSelection(state);
	}
};

/**
 * Computes default checked modules across all registered technology groups.
 *
 * @param state - The technology store state draft.
 *
 * @returns Mapping of tech keys to arrays of default checked module IDs.
 */
const computeDefaultCheckedModules = (state: TechStore): Record<string, string[]> => {
	return Object.keys(state.techGroups).reduce(
		(acc, tech) => {
			const activeVariant = resolveActiveTechVariant(
				state.techGroups[tech],
				state.activeGroups[tech],
			);

			if (activeVariant) {
				const defaultIds = activeVariant.modules.filter((m) => m.checked).map((m) => m.id);
				const existingIds = state.checkedModules[tech];
				acc[tech] =
					existingIds && shallow(existingIds, defaultIds) ? existingIds : defaultIds;
			}

			return acc;
		},
		{} as Record<string, string[]>,
	);
};

/**
 * Global technology store managing metadata and results.
 */
export const useTechStore = create<TechStore>()(
	persist(
		immer((set, get) => ({
			activeGroups: {},
			bonusStatus: {},
			checkedModules: {},
			clearAllBonusStatus: () => {
				set((state) => {
					state.bonusStatus = {};
				});
			},
			clearAllCheckedModules: () => {
				set((state: TechStore) => {
					state.checkedModules = computeDefaultCheckedModules(state);
					recomputeDefaultFlag(state);
				});
			},

			clearAllModuleSelections: () => {
				set((state) => {
					state.checkedModules = {};
					recomputeDefaultFlag(state);
				});
			},
			clearCheckedModules: (tech) =>
				set((state: TechStore) => {
					state.checkedModules[tech] = [];
					recomputeDefaultFlag(state);
				}),
			clearResult: () =>
				set((state: TechStore) => {
					state.maxBonus = {};
					state.solvedBonus = {};
					state.solveMethod = {};
				}),
			clearTechGroups: () =>
				set((state: TechStore) => {
					state.activeGroups = {};
					state.checkedModules = {};
					state.techGroups = {};
					recomputeDefaultFlag(state);
				}),
			clearTechResult: (tech) =>
				set((state: TechStore) => {
					delete state.bonusStatus[tech];
					state.maxBonus[tech] = 0;
					state.solvedBonus[tech] = 0;
					delete state.solveMethod[tech];
				}),

			getModuleSelection: (tech) => get().checkedModules[tech] ?? null,
			getTechColor: (tech) => get().techColors[tech],
			initializeTechTree: (
				colors: { [key: string]: string },
				techGroups: { [key: string]: TechTreeItem[] },
				activeGroups: { [key: string]: string },
				initialCheckedModules: { [key: string]: string[] },
			) => {
				set((state: TechStore) => {
					state.activeGroups = activeGroups;
					state.checkedModules = initialCheckedModules;
					state.techColors = colors;
					state.techGroups = techGroups;
					recomputeDefaultFlag(state);
				});
			},
			isDefaultModuleSelection: true,
			maxBonus: {},
			resetForPlatform: () => {
				set((state: TechStore) => {
					state.activeGroups = {};
					state.bonusStatus = {};
					state.checkedModules = {};
					state.isDefaultModuleSelection = true;
					state.maxBonus = {};
					state.solvedBonus = {};
					state.solveMethod = {};
					state.techGroups = {};
				});
			},
			resetSession: () => {
				set((state: TechStore) => {
					state.bonusStatus = {};
					state.maxBonus = {};
					state.solvedBonus = {};
					state.solveMethod = {};
					state.checkedModules = computeDefaultCheckedModules(state);
					recomputeDefaultFlag(state);
				});
			},
			restoreTechState: (params) =>
				set((state: TechStore) => {
					const techState = params.techState || {};
					const bonusState = params.bonusState || {};
					const moduleState = params.moduleState || {};

					state.maxBonus = (techState.maxBonus ?? {}) as Record<string, number>;
					state.solvedBonus = (techState.solvedBonus ?? {}) as Record<string, number>;
					state.solveMethod = (techState.solveMethod ?? {}) as Record<string, string>;
					state.bonusStatus = (bonusState.bonusStatus ?? {}) as Record<
						string,
						BonusStatusData
					>;
					// Keep fallback read of moduleState.moduleSelections for legacy .nms Build Files.
					state.checkedModules = (techState.checkedModules
						?? moduleState.moduleSelections
						?? {}) as Record<string, string[]>;

					recomputeDefaultFlag(state);
				}),
			setActiveGroup: (tech, groupType) =>
				set((state: TechStore) => {
					state.activeGroups[tech] = groupType;
					recomputeDefaultFlag(state);
				}),
			setActiveGroups: (groups) =>
				set((state: TechStore) => {
					Object.assign(state.activeGroups, groups);
					recomputeDefaultFlag(state);
				}),
			setCheckedModules: (tech, updater) =>
				set((state: TechStore) => {
					const prev = state.checkedModules[tech] || [];
					const updated = updater(prev);

					const activeVariant = resolveActiveTechVariant(
						state.techGroups[tech],
						state.activeGroups[tech],
					);
					const modules = activeVariant ? activeVariant.modules : [];

					state.checkedModules[tech] = validateModuleSelections(prev, updated, modules);
					recomputeDefaultFlag(state);
				}),
			setTechColors: (colors) =>
				set((state: TechStore) => {
					state.techColors = colors;
				}),
			setTechGroups: (
				techGroups: { [key: string]: TechTreeItem[] },
				initialCheckedModules: { [key: string]: string[] },
			) => {
				set((state: TechStore) => {
					state.checkedModules = initialCheckedModules;
					state.techGroups = techGroups;
					recomputeDefaultFlag(state);
				});
			},
			setTechResult: (tech, result) =>
				set((state: TechStore) => {
					state.bonusStatus[tech] = result.bonusStatus;
					state.maxBonus[tech] = result.maxBonus;
					state.solvedBonus[tech] = result.solvedBonus;
					state.solveMethod[tech] = result.solveMethod;
				}),
			solvedBonus: {},
			solveMethod: {},
			techColors: {},
			techGroups: {},
		})),
		{
			name: "nms-optimizer-tech-state",
			partialize: (state) => ({
				bonusStatus: state.bonusStatus,
				checkedModules: state.checkedModules,
				solvedBonus: state.solvedBonus,
			}),
			storage: debouncedStorage,
		},
	),
);

// Expose for dev debugging and E2E testing
if (typeof window !== "undefined" && (import.meta.env.DEV || import.meta.env.VITE_E2E_TESTING)) {
	const w = window as typeof window & {
		useTechStore?: typeof useTechStore;
	};

	w["useTechStore"] = useTechStore;
}
