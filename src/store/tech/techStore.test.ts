import { beforeEach, describe, expect, it, vi } from "vitest";

import { useTechStore } from "./techStore";

describe("TechStore", () => {
	beforeEach(() => {
		// Reset the store before each test
		useTechStore.setState(() => ({
			checkedModules: {}, // Add closing parenthesis here
			maxBonus: {},
			solvedBonus: {},
			solveMethod: {},
			techColors: {},
		}));
	});

	it("should have a default state", () => {
		const { checkedModules, maxBonus, solvedBonus, solveMethod, techColors } =
			useTechStore.getState();
		expect(maxBonus).toEqual({});
		expect(solvedBonus).toEqual({});
		expect(solveMethod).toEqual({});
		expect(techColors).toEqual({});
		expect(checkedModules).toEqual({});
	});

	it("should set and clear tech result atomically", () => {
		const { clearTechResult, setTechResult } = useTechStore.getState();
		setTechResult("test-tech", {
			bonusStatus: { icon: "check", percent: 100 },
			maxBonus: 100,
			solvedBonus: 90,
			solveMethod: "test-method",
		});
		expect(useTechStore.getState().maxBonus["test-tech"]).toBe(100);
		expect(useTechStore.getState().solvedBonus["test-tech"]).toBe(90);
		expect(useTechStore.getState().solveMethod["test-tech"]).toBe("test-method");
		clearTechResult("test-tech");
		expect(useTechStore.getState().maxBonus["test-tech"]).toBe(0);
		expect(useTechStore.getState().solvedBonus["test-tech"]).toBe(0);
		expect(useTechStore.getState().solveMethod["test-tech"]).toBeUndefined();
	});

	it("should set and get tech colors", () => {
		const { getTechColor, setTechColors } = useTechStore.getState();
		const colors = { "test-tech": "red" };
		setTechColors(colors);
		expect(useTechStore.getState().techColors).toEqual(colors);
		expect(getTechColor("test-tech")).toBe("red");
		expect(getTechColor("unknown-tech")).toBeUndefined();
	});

	it("should set and clear checked modules for a tech", () => {
		const { clearCheckedModules, setCheckedModules } = useTechStore.getState();
		setCheckedModules("test-tech", () => ["module1", "module2"]);
		expect(useTechStore.getState().checkedModules["test-tech"]).toEqual(["module1", "module2"]);
		clearCheckedModules("test-tech");
		expect(useTechStore.getState().checkedModules["test-tech"]).toEqual([]);
	});

	it("should update checked modules for a tech", () => {
		const { setCheckedModules } = useTechStore.getState();
		setCheckedModules("test-tech", () => ["module1"]);
		setCheckedModules("test-tech", (prev) => [...(prev || []), "module2"]);
		expect(useTechStore.getState().checkedModules["test-tech"]).toEqual(["module1", "module2"]);
	});

	it("should clear result", () => {
		const { clearResult, setTechResult } = useTechStore.getState();
		setTechResult("test-tech", {
			bonusStatus: { icon: "check", percent: 90 },
			maxBonus: 100,
			solvedBonus: 90,
			solveMethod: "test-method",
		});
		clearResult();
		expect(useTechStore.getState().maxBonus).toEqual({});
		expect(useTechStore.getState().solvedBonus).toEqual({});
	});

	it("should set tech groups and initialize checked modules", () => {
		const { setTechGroups } = useTechStore.getState();
		const mockTechGroups = {
			"test-tech": [
				{
					color: "red" as const,
					image: null,
					key: "test-tech",
					label: "Test",
					module_count: 2,
					modules: [
						{
							active: true,
							adjacency: "",
							adjacency_bonus: 0,
							bonus: 5,
							checked: true,
							id: "mod1",
							image: "",
							label: "Module 1",
							sc_eligible: false,
							supercharged: false,
							tech: "test-tech",
							type: "",
							value: 10,
						},
						{
							active: true,
							adjacency: "",
							adjacency_bonus: 0,
							bonus: 3,
							checked: false,
							id: "mod2",
							image: "",
							label: "Module 2",
							sc_eligible: false,
							supercharged: false,
							tech: "test-tech",
							type: "",
							value: 8,
						},
					],
				},
			],
		};
		setTechGroups(mockTechGroups, { "test-tech": ["mod1"] });
		expect(useTechStore.getState().techGroups).toEqual(mockTechGroups);
		expect(useTechStore.getState().checkedModules["test-tech"]).toEqual(["mod1"]);
	});

	it("should set tech groups with no modules", () => {
		const { setTechGroups } = useTechStore.getState();
		const mockTechGroups = {
			"test-tech": [
				{
					color: "red" as const,
					image: null,
					key: "test-tech",
					label: "Test",
					module_count: 0,
					modules: [],
				},
			],
		};
		setTechGroups(mockTechGroups, { "test-tech": [] });
		expect(useTechStore.getState().techGroups).toEqual(mockTechGroups);
		expect(useTechStore.getState().checkedModules["test-tech"]).toEqual([]);
	});

	it("should set active group for a tech", () => {
		const { setActiveGroup } = useTechStore.getState();
		setActiveGroup("test-tech", "normal");
		expect(useTechStore.getState().activeGroups["test-tech"]).toBe("normal");
		setActiveGroup("test-tech", "max");
		expect(useTechStore.getState().activeGroups["test-tech"]).toBe("max");
	});

	it("should initialize the tech tree", () => {
		const { initializeTechTree } = useTechStore.getState();
		const colors = { "test-tech": "blue" };
		const mockTechGroups = {
			"test-tech": [
				{
					color: "blue" as const,
					image: null,
					key: "test-tech",
					label: "Test",
					module_count: 0,
					modules: [],
				},
			],
		};
		const activeGroups = { "test-tech": "default" };
		const initialChecked = { "test-tech": ["mod1"] };

		initializeTechTree(colors, mockTechGroups, activeGroups, initialChecked);

		expect(useTechStore.getState().techColors).toEqual(colors);
		expect(useTechStore.getState().techGroups).toEqual(mockTechGroups);
		expect(useTechStore.getState().activeGroups).toEqual(activeGroups);
		expect(useTechStore.getState().checkedModules).toEqual(initialChecked);
	});

	it("should store canonical camelCase solve result fields via setTechResult", () => {
		const { setTechResult } = useTechStore.getState();

		setTechResult("test-tech", {
			bonusStatus: { icon: "check", percent: 90 },
			maxBonus: 500,
			solvedBonus: 450,
			solveMethod: "annealing",
		});
		expect(useTechStore.getState().maxBonus["test-tech"]).toBe(500);
		expect(useTechStore.getState().solvedBonus["test-tech"]).toBe(450);
		expect(useTechStore.getState().solveMethod["test-tech"]).toBe("annealing");
	});

	it("should clear all checked modules and reset to default tree selections", () => {
		const { clearAllCheckedModules, initializeTechTree } = useTechStore.getState();
		const mockTechGroups = {
			"test-tech": [
				{
					color: "blue" as const,
					image: null,
					key: "test-tech",
					label: "Test",
					module_count: 2,
					modules: [
						{
							active: true,
							adjacency: "",
							adjacency_bonus: 0,
							bonus: 5,
							checked: true, // default checked
							id: "mod1",
							image: "",
							label: "Module 1",
							sc_eligible: false,
							supercharged: false,
							tech: "test-tech",
							type: "",
							value: 10,
						},
						{
							active: true,
							adjacency: "",
							adjacency_bonus: 0,
							bonus: 3,
							checked: false, // default unchecked
							id: "mod2",
							image: "",
							label: "Module 2",
							sc_eligible: false,
							supercharged: false,
							tech: "test-tech",
							type: "",
							value: 8,
						},
					],
				},
			],
		};

		initializeTechTree({}, mockTechGroups, {}, { "test-tech": ["mod1", "mod2"] });
		// Manually checked both, but default has mod1 as checked.
		expect(useTechStore.getState().checkedModules["test-tech"]).toEqual(["mod1", "mod2"]);

		clearAllCheckedModules();

		// Should reset to only the default checked ones ("mod1")
		expect(useTechStore.getState().checkedModules["test-tech"]).toEqual(["mod1"]);
	});

	it("should handle batch active groups update", () => {
		const { setActiveGroups } = useTechStore.getState();
		setActiveGroups({ "tech-a": "proc", "tech-b": "max" });
		expect(useTechStore.getState().activeGroups).toEqual({ "tech-a": "proc", "tech-b": "max" });
	});

	it("should clear tech groups completely", () => {
		const { clearTechGroups, initializeTechTree } = useTechStore.getState();
		initializeTechTree({ a: "red" }, { a: [] }, { a: "default" }, { a: ["mod"] });

		clearTechGroups();

		expect(useTechStore.getState().activeGroups).toEqual({});
		expect(useTechStore.getState().checkedModules).toEqual({});
		expect(useTechStore.getState().techGroups).toEqual({});
	});

	describe("restoreTechState", () => {
		it("should restore tech state and bonus state parameters correctly", () => {
			const { restoreTechState } = useTechStore.getState();
			restoreTechState({
				bonusState: {
					bonusStatus: { "tech-1": { icon: "check", percent: 95 } },
				},
				techState: {
					checkedModules: { "tech-1": ["mod-1"] },
					maxBonus: { "tech-1": 150 },
					solvedBonus: { "tech-1": 140 },
					solveMethod: { "tech-1": "annealing" },
				},
			});

			const state = useTechStore.getState();
			expect(state.checkedModules).toEqual({ "tech-1": ["mod-1"] });
			expect(state.maxBonus).toEqual({ "tech-1": 150 });
			expect(state.solvedBonus).toEqual({ "tech-1": 140 });
			expect(state.solveMethod).toEqual({ "tech-1": "annealing" });
			expect(state.bonusStatus).toEqual({ "tech-1": { icon: "check", percent: 95 } });
		});

		it("should fall back to moduleSelections in moduleState for legacy builds", () => {
			const { restoreTechState } = useTechStore.getState();
			restoreTechState({
				moduleState: {
					moduleSelections: { "tech-1": ["mod-2"] },
				},
				techState: {
					maxBonus: { "tech-1": 150 },
				},
			});

			const state = useTechStore.getState();
			expect(state.checkedModules).toEqual({ "tech-1": ["mod-2"] });
		});

		it("should initialize empty structures when parameters are missing", () => {
			const { restoreTechState } = useTechStore.getState();
			restoreTechState({
				techState: {},
			});

			const state = useTechStore.getState();
			expect(state.checkedModules).toEqual({});
			expect(state.maxBonus).toEqual({});
			expect(state.solvedBonus).toEqual({});
			expect(state.solveMethod).toEqual({});
			expect(state.bonusStatus).toEqual({});
		});
	});

	describe("cascading de-selection rules integration", () => {
		it("should cascade deselection when setCheckedModules is called", () => {
			const { initializeTechTree, setCheckedModules } = useTechStore.getState();
			const mockTechGroups = {
				"test-tech": [
					{
						color: "blue" as const,
						image: null,
						key: "test-tech",
						label: "Test",
						module_count: 3,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: true,
								id: "theta_id",
								image: "",
								label: "Theta Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 10,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "tau_id",
								image: "",
								label: "Tau Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "sigma_id",
								image: "",
								label: "Sigma Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
						],
					},
				],
			};

			initializeTechTree(
				{},
				mockTechGroups,
				{},
				{ "test-tech": ["theta_id", "tau_id", "sigma_id"] },
			);

			// Deselect Theta
			setCheckedModules("test-tech", (prev) =>
				(prev || []).filter((id) => id !== "theta_id"),
			);

			// Check that Tau and Sigma are also deselected
			expect(useTechStore.getState().checkedModules["test-tech"]).toEqual([]);
		});

		it("should cascade deselection from Tau to Sigma, leaving Theta intact", () => {
			const { initializeTechTree, setCheckedModules } = useTechStore.getState();
			const mockTechGroups = {
				"test-tech": [
					{
						color: "blue" as const,
						image: null,
						key: "test-tech",
						label: "Test",
						module_count: 3,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: true,
								id: "theta_id",
								image: "",
								label: "Theta Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 10,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "tau_id",
								image: "",
								label: "Tau Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "sigma_id",
								image: "",
								label: "Sigma Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
						],
					},
				],
			};

			initializeTechTree(
				{},
				mockTechGroups,
				{},
				{ "test-tech": ["theta_id", "tau_id", "sigma_id"] },
			);

			// Deselect Tau
			setCheckedModules("test-tech", (prev) => (prev || []).filter((id) => id !== "tau_id"));

			// Check that Sigma is deselected, but Theta is kept
			expect(useTechStore.getState().checkedModules["test-tech"]).toEqual(["theta_id"]);
		});

		it("should not cascade when Sigma is deselected", () => {
			const { initializeTechTree, setCheckedModules } = useTechStore.getState();
			const mockTechGroups = {
				"test-tech": [
					{
						color: "blue" as const,
						image: null,
						key: "test-tech",
						label: "Test",
						module_count: 3,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: true,
								id: "theta_id",
								image: "",
								label: "Theta Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 10,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "tau_id",
								image: "",
								label: "Tau Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "sigma_id",
								image: "",
								label: "Sigma Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
						],
					},
				],
			};

			initializeTechTree(
				{},
				mockTechGroups,
				{},
				{ "test-tech": ["theta_id", "tau_id", "sigma_id"] },
			);

			// Deselect Sigma
			setCheckedModules("test-tech", (prev) =>
				(prev || []).filter((id) => id !== "sigma_id"),
			);

			// Check that Theta and Tau are kept
			expect(useTechStore.getState().checkedModules["test-tech"]).toEqual([
				"theta_id",
				"tau_id",
			]);
		});

		it("should not cascade if a module in a non-validation group is deselected", () => {
			const { initializeTechTree, setCheckedModules } = useTechStore.getState();
			const mockTechGroups = {
				"test-tech": [
					{
						color: "blue" as const,
						image: null,
						key: "test-tech",
						label: "Test",
						module_count: 4,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 10,
								checked: true,
								id: "core_id",
								image: "",
								label: "Core Module",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "core",
								value: 20,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: true,
								id: "theta_id",
								image: "",
								label: "Theta Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 10,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "tau_id",
								image: "",
								label: "Tau Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "sigma_id",
								image: "",
								label: "Sigma Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
						],
					},
				],
			};

			initializeTechTree(
				{},
				mockTechGroups,
				{},
				{ "test-tech": ["core_id", "theta_id", "tau_id", "sigma_id"] },
			);

			// Deselect Core
			setCheckedModules("test-tech", (prev) => (prev || []).filter((id) => id !== "core_id"));

			// Check that Theta, Tau, and Sigma are kept
			expect(useTechStore.getState().checkedModules["test-tech"]).toEqual([
				"theta_id",
				"tau_id",
				"sigma_id",
			]);
		});

		it("should cascade deselection when multiple variant groups are defined and the active variant is selected", () => {
			const { initializeTechTree, setActiveGroup, setCheckedModules } =
				useTechStore.getState();
			const mockTechGroups = {
				"test-tech": [
					{
						color: "blue" as const,
						image: null,
						key: "test-tech",
						label: "Test Normal",
						module_count: 3,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: true,
								id: "theta_normal",
								image: "",
								label: "Theta Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 10,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "tau_normal",
								image: "",
								label: "Tau Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: true,
								id: "sigma_normal",
								image: "",
								label: "Sigma Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
						],
						type: "normal",
					},
					{
						color: "blue" as const,
						image: null,
						key: "test-tech",
						label: "Test Photonix",
						module_count: 3,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 15,
								checked: true,
								id: "theta_photonix",
								image: "",
								label: "Theta Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 20,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 9,
								checked: true,
								id: "tau_photonix",
								image: "",
								label: "Tau Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 16,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 9,
								checked: true,
								id: "sigma_photonix",
								image: "",
								label: "Sigma Upgrade",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 16,
							},
						],
						type: "photonix",
					},
				],
			};

			initializeTechTree(
				{},
				mockTechGroups,
				{ "test-tech": "photonix" },
				{ "test-tech": ["theta_photonix", "tau_photonix", "sigma_photonix"] },
			);

			// Deselect Theta Photonix
			setCheckedModules("test-tech", (prev) =>
				(prev || []).filter((id) => id !== "theta_photonix"),
			);

			// Check that Tau and Sigma Photonix are also deselected
			expect(useTechStore.getState().checkedModules["test-tech"]).toEqual([]);

			// Switch to normal
			setActiveGroup("test-tech", "normal");
			setCheckedModules("test-tech", () => ["theta_normal", "tau_normal", "sigma_normal"]);

			// Deselect Theta Normal
			setCheckedModules("test-tech", (prev) =>
				(prev || []).filter((id) => id !== "theta_normal"),
			);

			// Check that Tau and Sigma Normal are also deselected
			expect(useTechStore.getState().checkedModules["test-tech"]).toEqual([]);
		});

		it("should respect active variant groups in clearAllCheckedModules", () => {
			const { clearAllCheckedModules, initializeTechTree } = useTechStore.getState();
			const mockTechGroups = {
				"test-tech": [
					{
						color: "blue" as const,
						image: null,
						key: "test-tech",
						label: "Test Normal",
						module_count: 2,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: true,
								id: "mod_normal_checked",
								image: "",
								label: "Mod Normal Checked",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 10,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 3,
								checked: false,
								id: "mod_normal_unchecked",
								image: "",
								label: "Mod Normal Unchecked",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 8,
							},
						],
						type: "normal",
					},
					{
						color: "blue" as const,
						image: null,
						key: "test-tech",
						label: "Test Photonix",
						module_count: 2,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 15,
								checked: false,
								id: "mod_photonix_unchecked",
								image: "",
								label: "Mod Photonix Unchecked",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 20,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 9,
								checked: true,
								id: "mod_photonix_checked",
								image: "",
								label: "Mod Photonix Checked",
								sc_eligible: false,
								supercharged: false,
								tech: "test-tech",
								type: "upgrade",
								value: 16,
							},
						],
						type: "photonix",
					},
				],
			};

			initializeTechTree(
				{},
				mockTechGroups,
				{ "test-tech": "photonix" },
				{ "test-tech": ["mod_photonix_unchecked", "mod_photonix_checked"] },
			);

			// Reset
			clearAllCheckedModules();

			// Should reset to only the default checked ones for "photonix" variant
			expect(useTechStore.getState().checkedModules["test-tech"]).toEqual([
				"mod_photonix_checked",
			]);
		});

		it("should preserve checkedModules array reference in resetSession when selection already matches defaults", () => {
			const { initializeTechTree, resetSession } = useTechStore.getState();
			const mockTechGroups = {
				hyperdrive: [
					{
						color: "blue" as const,
						image: null,
						key: "hyperdrive",
						label: "Hyperdrive",
						module_count: 1,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: true,
								id: "HD1",
								image: "",
								label: "Hyperdrive",
								sc_eligible: false,
								supercharged: false,
								tech: "hyperdrive",
								type: "core",
								value: 10,
							},
						],
						type: "normal",
					},
				],
				pulse: [
					{
						color: "red" as const,
						image: null,
						key: "pulse",
						label: "Pulse",
						module_count: 2,
						modules: [
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: true,
								id: "P1",
								image: "",
								label: "Pulse 1",
								sc_eligible: false,
								supercharged: false,
								tech: "pulse",
								type: "core",
								value: 10,
							},
							{
								active: true,
								adjacency: "",
								adjacency_bonus: 0,
								bonus: 5,
								checked: false,
								id: "P2",
								image: "",
								label: "Pulse 2",
								sc_eligible: false,
								supercharged: false,
								tech: "pulse",
								type: "upgrade",
								value: 10,
							},
						],
						type: "normal",
					},
				],
			};

			initializeTechTree(
				{},
				mockTechGroups,
				{ hyperdrive: "normal", pulse: "normal" },
				{ hyperdrive: ["HD1"], pulse: ["P1", "P2"] },
			);

			const hyperdriveRefBefore = useTechStore.getState().checkedModules["hyperdrive"];

			resetSession();

			// hyperdrive was already at its default ["HD1"], so its array reference must be preserved
			expect(useTechStore.getState().checkedModules["hyperdrive"]).toBe(hyperdriveRefBefore);
			// pulse had "P2" checked, so it resets to ["P1"]
			expect(useTechStore.getState().checkedModules["pulse"]).toEqual(["P1"]);
		});
	});

	describe("isDefaultModuleSelection", () => {
		const mockTechGroups = {
			pulse: [
				{
					color: "red" as const,
					image: null,
					key: "pulse",
					label: "Pulse",
					module_count: 2,
					modules: [
						{
							active: true,
							adjacency: "",
							adjacency_bonus: 0,
							bonus: 5,
							checked: true,
							id: "P1",
							image: "",
							label: "Pulse 1",
							sc_eligible: false,
							supercharged: false,
							tech: "pulse",
							type: "core",
							value: 10,
						},
						{
							active: true,
							adjacency: "",
							adjacency_bonus: 0,
							bonus: 5,
							checked: true,
							id: "P2",
							image: "",
							label: "Pulse 2",
							sc_eligible: false,
							supercharged: false,
							tech: "pulse",
							type: "upgrade",
							value: 10,
						},
						{
							active: true,
							adjacency: "",
							adjacency_bonus: 0,
							bonus: 5,
							checked: false,
							id: "P3",
							image: "",
							label: "Pulse 3",
							sc_eligible: false,
							supercharged: false,
							tech: "pulse",
							type: "upgrade",
							value: 10,
						},
					],
					type: "normal",
				},
			],
		};

		it("should be true when initialized with default checked modules", () => {
			const { initializeTechTree } = useTechStore.getState();
			initializeTechTree({}, mockTechGroups, { pulse: "normal" }, { pulse: ["P1", "P2"] });

			expect(useTechStore.getState().isDefaultModuleSelection).toBe(true);
		});

		it("should become false when a module selection differs from defaults", () => {
			const { initializeTechTree, setCheckedModules } = useTechStore.getState();
			initializeTechTree({}, mockTechGroups, { pulse: "normal" }, { pulse: ["P1", "P2"] });

			setCheckedModules("pulse", () => ["P1", "P2", "P3"]);
			expect(useTechStore.getState().isDefaultModuleSelection).toBe(false);
		});

		it("should be true even when checkedModules order differs from default definition order", () => {
			const { initializeTechTree, setCheckedModules } = useTechStore.getState();
			initializeTechTree({}, mockTechGroups, { pulse: "normal" }, { pulse: ["P1", "P2"] });

			// Uncheck P1 then re-check P1 (appended at end: ["P2", "P1"])
			setCheckedModules("pulse", () => ["P2", "P1"]);
			expect(useTechStore.getState().isDefaultModuleSelection).toBe(true);
		});

		it("should return to true after resetSession restores default selections", () => {
			const { initializeTechTree, resetSession, setCheckedModules } = useTechStore.getState();
			initializeTechTree({}, mockTechGroups, { pulse: "normal" }, { pulse: ["P1", "P2"] });

			setCheckedModules("pulse", () => ["P1"]);
			expect(useTechStore.getState().isDefaultModuleSelection).toBe(false);

			resetSession();
			expect(useTechStore.getState().isDefaultModuleSelection).toBe(true);
		});
	});

	describe("batched tech result transitions", () => {
		it("sets and clears a technology's bonus status, scores, and solve method in one notification each", () => {
			const listener = vi.fn();
			const unsubscribe = useTechStore.subscribe(listener);

			try {
				useTechStore.getState().setTechResult("pulse", {
					bonusStatus: { icon: "lightning", percent: 5 },
					maxBonus: 105,
					solvedBonus: 102,
					solveMethod: "Simulated Annealing",
				});

				expect(listener).toHaveBeenCalledTimes(1);
				expect(useTechStore.getState().bonusStatus["pulse"]).toEqual({
					icon: "lightning",
					percent: 5,
				});
				expect(useTechStore.getState().maxBonus["pulse"]).toBe(105);
				expect(useTechStore.getState().solvedBonus["pulse"]).toBe(102);
				expect(useTechStore.getState().solveMethod["pulse"]).toBe("Simulated Annealing");

				listener.mockClear();

				useTechStore.getState().clearTechResult("pulse");

				expect(listener).toHaveBeenCalledTimes(1);
				expect(useTechStore.getState().bonusStatus["pulse"]).toBeUndefined();
				expect(useTechStore.getState().maxBonus["pulse"]).toBe(0);
				expect(useTechStore.getState().solvedBonus["pulse"]).toBe(0);
				expect(useTechStore.getState().solveMethod["pulse"]).toBeUndefined();
			} finally {
				unsubscribe();
			}
		});

		it("persists and rehydrates bonusStatus, checkedModules, and solvedBonus", async () => {
			const storageKey = "nms-optimizer-tech-state";
			localStorage.removeItem(storageKey);

			try {
				useTechStore.setState({
					bonusStatus: { pulse: { icon: "lightning", percent: 12 } },
					checkedModules: { pulse: ["PE", "A"] },
					solvedBonus: { pulse: 112 },
				});

				const partialized = useTechStore.persist
					.getOptions()
					.partialize?.(useTechStore.getState());
				expect(partialized).toEqual({
					bonusStatus: { pulse: { icon: "lightning", percent: 12 } },
					checkedModules: { pulse: ["PE", "A"] },
					solvedBonus: { pulse: 112 },
				});

				localStorage.setItem(
					storageKey,
					JSON.stringify({ state: partialized, version: 0 }),
				);

				useTechStore.setState({
					bonusStatus: {},
					checkedModules: {},
					solvedBonus: {},
				});

				await useTechStore.persist.rehydrate();

				expect(useTechStore.getState().bonusStatus).toEqual({
					pulse: { icon: "lightning", percent: 12 },
				});
				expect(useTechStore.getState().checkedModules).toEqual({ pulse: ["PE", "A"] });
				expect(useTechStore.getState().solvedBonus).toEqual({ pulse: 112 });
			} finally {
				localStorage.removeItem(storageKey);
			}
		});
	});
});
