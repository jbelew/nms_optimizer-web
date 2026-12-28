/**
 * Suspense hook for fetching and hydrating technology trees.
 *
 * @remarks
 * Delegates cached catalog fetching and multi-store hydration to
 * {@link sessionCoordinator} while exposing `fetchTechTreeAsync` and
 * `clearTechTreeCache` for existing callers.
 *
 * @see {@link ./useTechTree.test.ts Unit Tests}
 *
 * @category Hooks
 */

import { use, useEffect, useMemo } from "react";

import type { Module, RecommendedBuild, TechTree, TechTreeItem } from "@/types/tech";
import {
	clearTechTreeCache,
	fetchTechTreeAsync,
	sessionCoordinator,
} from "@/store/sessionCoordinator";
import { getTechTreeMaps } from "@/utils/tech/techTreeUtils";

export type { Module, RecommendedBuild, TechTree, TechTreeItem };

export { clearTechTreeCache, fetchTechTreeAsync };

/**
 * Custom hook for retrieving and hydrating a Platform Type's TechTree within a `<Suspense>` boundary.
 *
 * @remarks
 * Suspends via React's `use()` hook while {@link fetchTechTreeAsync} resolves, then
 * delegates multi-store hydration to {@link sessionCoordinator.hydrateTechTree}.
 *
 * @param [shipType="standard"] - Target Platform Type identifier.
 *
 * @returns The loaded `TechTree` catalog payload.
 *
 * @see {@link fetchTechTreeAsync}
 * @see {@link sessionCoordinator}
 *
 * @hook
 *
 * @category Hooks
 *
 * @example
 * ```tsx
 * const TechTreeLayout = () => {
 *   const tree = useFetchTechTreeSuspense("freighter");
 *   return <Grid data={tree.grid_definition} />;
 * };
 * ```
 */
export function useFetchTechTreeSuspense(shipType: string = "standard"): TechTree {
	const data = use(fetchTechTreeAsync(shipType));

	const maps = useMemo(() => (data ? getTechTreeMaps(data) : null), [data]);

	useEffect(() => {
		if (data && Object.keys(data).length > 0 && maps) {
			sessionCoordinator.hydrateTechTree(data, maps);
		}
	}, [data, maps]);

	return data;
}
