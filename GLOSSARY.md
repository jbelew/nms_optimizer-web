# NMS Optimizer Web Domain Model

This document outlines the core business domain language for the No Man's Sky technology layout optimizer.

## Language

**Module Rank Order**:
The hierarchical relationship (Theta &rarr; Tau &rarr; Sigma) between procedural upgrade modules where higher tiers depend on lower tiers.
_Avoid_: upgrade level, module level, module rank

**Technology Section**:
A top-level sidebar grouping (e.g., Propulsion, Weaponry, Defensive Systems) that organizes related Technology Categories under a shared header.
_Avoid_: technology category, tech section, category group

**Technology Category**:
A functional system type (e.g., Pulse Engine, Deflector Shield) containing one or more Technology Variants.
_Avoid_: tech group, ship component, system type

**Technology Variant**:
A distinct configuration mode (e.g., `normal`, `max`) within a Technology Category that defines its available modules and Solver Window rules.
_Avoid_: active group, tech group variant, group type

**Module Group**:
A functional sub-classification of modules within a Technology Variant (e.g., `core`, `figurines`, `bonus`, `upgrade`, `atlantid`, `reactor`, `cosmetic`, `trails`) governing display order and Module Rank Order rules.
_Avoid_: module type bucket, module category, validation group

**Module Selection**:
The set of user-checked modules within a Technology Category that are selected as inputs for layout optimization.
_Avoid_: selected modules, checked upgrades

**Photonix Core Override**:
The specialized Pulse Engine configuration triggered when the Photonix Core module is included in its Module Selection, applying dedicated Solver Window rules and reporting as a distinct technology entry in optimization statistics.
_Avoid_: photonix tech, PC variant, pulse override

**Shared Grid**:
A technology layout imported into the workspace from an encoded URL query parameter rather than configured manually or loaded from a Build File.
_Avoid_: shared build, imported layout, URL grid

**Build File**:
A portable `.nms` JSON snapshot capturing the active Platform Type, grid layout, Module Selection, solver bonus scores, and a SHA-256 integrity checksum for saving or restoring a build from disk.
_Avoid_: save file, exported build, layout file

**Default Grid Layout**:
The baseline slot configuration for the active Platform Type (or Ship Class), consisting of its initial active and supercharged slot states with no placed modules.
_Avoid_: empty grid, blank board, default state

**Session Reset**:
The action of restoring the workspace to the platform's Default Grid Layout, restoring all technology Module Selections to their defaults, and clearing URL grid parameters.
_Avoid_: rest grid, wipe grid, clear board

**Technology Reset**:
The action of clearing all placed modules and solver bonus scores for a single Technology Category while preserving its Module Selection and the rest of the grid layout.
_Avoid_: tech reset, row reset, clear tech

**Recommended Builds**:
Curated, preconfigured technology layouts bundled for Platform Types with fixed supercharged slot layouts (such as Exosuit and Exocraft) that provide optimal module placements for common setups.
_Avoid_: Community Builds, default builds, preset setups

**Platform Type**:
The vehicle or gear category being configured (e.g. Starship, Multi-Tool, Exosuit, Freighter).
_Avoid_: ship type, vehicle type, gear type

**Platform Catalog**:
The complete registry of supported Platform Types and their classification metadata (display label and grouping category).
_Avoid_: ship types, ship type dictionary, platform list

**Ship Class**:
The tier rating of a starship (`C`, `B`, `A`, `S`) determining available inventory dimensions and supercharged slot allocations.
_Avoid_: ship rank, ship tier, platform class

**PWA Self-Healing**:
The automatic client-side eviction of outdated service worker registrations and corrupted CacheStorage upon detected version mismatch or dynamic import failure.
_Avoid_: SW nuke, hard reset, cache bust

**Silent Background Activation**:
The process of activating a staged waiting service worker when the application tab becomes hidden or idle without displaying an intrusive prompt.
_Avoid_: silent reload, stealth update, background push

**Staged Worker**:
A newly installed service worker sitting in the `waiting` state ready to activate once the active client session permits cutover.
_Avoid_: pending worker, queued worker, background worker

**Solver Window**:
The bounding subgrid dimensions (width × height) dynamically allocated for a Technology Category based on its active Module Selection, within which localized module permutation and simulated annealing occur.
_Avoid_: window size, search window, tech window, bounding box

**Slot Restriction**:
A rule preventing an invalid grid cell modification (locked grid layout, occupied module slot, supercharged row limit, fixed supercharged layout, or maximum supercharged count) that provides immediate shake feedback and a one-time session warning after repeated attempts.
_Avoid_: cell error, validation error, session error

**Routed Dialog**:
A modal view bound to a canonical, localized URL path (such as `/about/`, `/instructions/`, `/changelog/`, `/userstats/`, or `/performance/`) so it can be bookmarked, shared, and indexed independently of the workspace grid.
_Avoid_: modal page, route wrapper, dialog route

**Welcome Dialog**:
A non-routed onboarding modal presented on a human visitor's first workspace session to summarize core grid controls and link to the complete instructions.
_Avoid_: welcome guide, quick-start dialog, onboarding modal

**Module Selection Dialog**:
A non-routed workspace modal used to configure a Technology Category's Module Selection, preview its Solver Window dimensions, and trigger layout optimization.
_Avoid_: module dialog, selection modal, upgrade picker

**Update Prompt Dialog**:
A non-routed notification modal presented when a Staged Worker becomes available during an active session, allowing the user to apply the update immediately or defer it.
_Avoid_: update modal, refresh prompt, version banner

**Focus Mode**:
A high-legibility visual mode that mutes background distractions, applies an accessible reading typeface, and increases accent color contrast across the workspace.
_Avoid_: accessibility mode, a11y mode, dyslexia mode

**Static SEO Fallback**:
Pre-rendered semantic copy and route navigation embedded into static entry points for non-JavaScript clients and initial crawler responses before interactive workspace hydration.
_Avoid_: client fallback, prerendered markdown, noscript shell

**Agent Markdown Document**:
A standalone, localized Markdown representation of a public route served via content negotiation to AI agents and machine readers in place of the interactive workspace or Static SEO Fallback.
_Avoid_: markdown fallback, prerendered markdown, raw locale markdown, scraped markdown

**Pattern No Fit**:
The optimization condition where a precomputed adjacency pattern for a Technology Category cannot fit within any contiguous region of available active slots matching its required Solver Window dimensions.
_Avoid_: pattern error, no-fit warning, PNF state

**Supercharged No Fit**:
The optimization condition where unoccupied active supercharged slots exist on the grid and the Technology Category includes supercharge-eligible modules, but no contiguous region of available active slots around any unoccupied supercharged slot matches the required Solver Window dimensions.
_Avoid_: supercharged window error, SC no-fit, missed supercharge warning

**Forced Solve**:
A fallback optimization pass initiated by the user after a Pattern No Fit or Supercharged No Fit warning that bypasses precomputed pattern templates in favor of full simulated annealing across available grid slots. Standard user-facing actions and tooltips use "Optimize" / "Optimization", reserving "Forced Solve" specifically for this fallback pass.
_Avoid_: force optimize, brute-force solve, fallback solve

**Solve Quality**:
The optimization outcome tier for a placed Technology Category relative to its baseline theoretical adjacency score: **Boosted adjacency** (exceeds baseline via supercharged slots and/or rare modules such as Photonix Core), **Optimal adjacency** (achieves the full standard baseline), or **Reduced adjacency** (all selected modules placed, but below baseline due to grid constraints or a Forced Solve).
_Avoid_: bonus status icon, incomplete optimization, suboptimal layout, valid solve, supercharged flag, solve score status

**Canonical Game Term**:
An official No Man's Sky name for a platform, technology, module, or gameplay mechanic whose translation must match Hello Games' localized in-game text verbatim rather than being freely paraphrased.
_Avoid_: game string, literal item translation, raw item name

**Locale Bundle**:
The structured collection of localized user-interface labels, accessibility announcements, catalog names, and page metadata strings for a single supported language.
_Avoid_: translation file, JSON locale, language pack

**Localized Route Document**:
The long-form localized prose content for a public route that serves as the shared editorial source for its Routed Dialog, Static SEO Fallback, and Agent Markdown Document.
_Avoid_: markdown translation, locale markdown, dialog copy file
