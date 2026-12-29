// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import fs from "fs";
import path from "path";

import js from "@eslint/js";
import prettierConfig from "eslint-config-prettier";
import importX from "eslint-plugin-import-x";
import jsdoc from "eslint-plugin-jsdoc";
import oxlint from "eslint-plugin-oxlint";
import perfectionist from "eslint-plugin-perfectionist";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import storybook from "eslint-plugin-storybook";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Escapes special regular-expression metacharacters in a literal string.
 *
 * @param {string} value - Literal text to escape.
 * @returns {string} Escaped regex source string.
 */
function escapeRegExp(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Parses `GLOSSARY.md` into canonical-term masking and avoided-term replacement lookup structures.
 */
const glossaryPath = path.resolve(import.meta.dirname, "GLOSSARY.md");
const glossaryText = fs.readFileSync(glossaryPath, "utf8");
const glossaryCanonicalTerms = [];
const glossaryAvoidedToCanonical = new Map();
let currentCanonicalTerm = "";

for (const line of glossaryText.split(/\r?\n/)) {
	const canonicalMatch = line.match(/^\*\*([^*]+)\*\*:\s*$/);

	if (canonicalMatch) {
		currentCanonicalTerm = canonicalMatch[1].trim();
		glossaryCanonicalTerms.push(currentCanonicalTerm);
		continue;
	}

	const avoidMatch = line.match(/^_Avoid_:\s*(.+)$/);

	if (avoidMatch && currentCanonicalTerm) {
		for (const rawTerm of avoidMatch[1].split(",")) {
			const term = rawTerm.trim();

			if (term) {
				glossaryAvoidedToCanonical.set(term.toLowerCase(), {
					canonical: currentCanonicalTerm,
					term,
				});
			}
		}
	}
}

const canonicalTermSet = new Set(glossaryCanonicalTerms.map((term) => term.toLowerCase()));

for (const key of canonicalTermSet) {
	glossaryAvoidedToCanonical.delete(key);
}

const sortedCanonicalTerms = [...glossaryCanonicalTerms].sort((a, b) => b.length - a.length);
const sortedAvoidedTerms = [...glossaryAvoidedToCanonical.values()]
	.map((entry) => entry.term)
	.sort((a, b) => b.length - a.length);

const glossaryCanonicalRegex =
	sortedCanonicalTerms.length > 0 ?
		new RegExp(`\\b(?:${sortedCanonicalTerms.map(escapeRegExp).join("|")})\\b`, "gi")
	:	null;
const glossaryAvoidedRegex =
	sortedAvoidedTerms.length > 0 ?
		new RegExp(`\\b(?:${sortedAvoidedTerms.map(escapeRegExp).join("|")})\\b`, "gi")
	:	null;

/**
 * Industry-standard blank line rules
 * (used widely in TS/React teams for clean readability)
 *
 * Note: padding-line-between-statements can only check statement types, not multiline detection.
 * For variable declarations, we rely on developer judgment—group single-line consts/lets/vars
 * together, and add blank lines before blocks/returns/exports as shown below.
 */
const blankLineRules = {
	"no-multiple-empty-lines": ["error", { max: 1, maxBOF: 1, maxEOF: 1 }],

	"padding-line-between-statements": [
		"error",

		// Import spacing: one blank line after imports, never multiple
		{ blankLine: "always", next: "*", prev: "import" },
		{ blankLine: "any", next: "import", prev: "import" },

		// Blank line before exports
		{ blankLine: "always", next: "export", prev: "*" },

		// Blank line before and after blocks (if/else/loops/functions)
		{ blankLine: "always", next: "*", prev: "block-like" },
		{ blankLine: "always", next: "block-like", prev: "*" },

		// Blank line before return (helps structure logic)
		{ blankLine: "always", next: "return", prev: "*" },
	],
};

/**
 * Shared base for all file groups
 */
const shared = {
	extends: [js.configs.recommended, ...tseslint.configs.recommended, prettierConfig],
	languageOptions: {
		ecmaVersion: "latest",
		globals: {
			...globals.browser,
			...globals.node,
			...globals.serviceworker,
			HTMLRewriter: "readonly", // Cloudflare Workers/Pages global
		},
		parserOptions: {
			tsconfigRootDir: import.meta.dirname,
		},
	},
	plugins: {
		"import-x": importX,
		jsdoc,
		perfectionist,
		"react-hooks": reactHooks,
		"react-refresh": reactRefresh,
		repo: {
			rules: {
				"no-avoided-glossary-terms": {
					create(context) {
						return {
							Program() {
								if (!glossaryAvoidedRegex) {
									return;
								}

								for (const comment of context.sourceCode.getAllComments()) {
									if (comment.type !== "Block" || !comment.value.startsWith("*")) {
										continue;
									}

									let sanitized = comment.value
										.replace(/```[\s\S]*?```/g, "")
										.replace(/`[^`]+`/g, "")
										.replace(/\{@link\s+[^}]+\}/g, "");

									if (glossaryCanonicalRegex) {
										sanitized = sanitized.replace(glossaryCanonicalRegex, " ");
									}

									const reported = new Set();

									for (const match of sanitized.matchAll(glossaryAvoidedRegex)) {
										const matched = match[0];
										const key = matched.toLowerCase();

										if (reported.has(key)) {
											continue;
										}

										reported.add(key);
										const entry = glossaryAvoidedToCanonical.get(key);

										if (entry) {
											context.report({
												loc: comment.loc,
												message: `Avoid Glossary anti-term "${matched}" in JSDoc; use canonical term "${entry.canonical}" (see GLOSSARY.md).`,
											});
										}
									}
								}
							},
						};
					},
				},
				"no-jsdoc-import-links": {
					create(context) {
						return {
							Program() {
								for (const comment of context.sourceCode.getAllComments()) {
									if (
										comment.type === "Block"
										&& comment.value.includes("{@link import(")
									) {
										context.report({
											loc: comment.loc,
											message:
												"Use `{@link SymbolName}` (with `import type { SymbolName }` if needed) instead of inline `{@link import(...)}` paths in JSDoc comments.",
										});
									}
								}
							},
						};
					},
				},
				"require-jsdoc-remarks": {
					create(context) {
						const checkExportNode = (exportNode, reportNode) => {
							const leadingComments = context.sourceCode.getCommentsBefore(exportNode);
							const jsdocComments = leadingComments.filter(
								(comment) =>
									comment.type === "Block" && comment.value.startsWith("*"),
							);
							const docComment = jsdocComments[jsdocComments.length - 1];

							if (!docComment) {
								return;
							}

							if (!/@remarks\b/.test(docComment.value)) {
								context.report({
									loc: docComment.loc ?? reportNode.loc,
									message:
										"Exported functions, hooks, and components must include a `@remarks` block in JSDoc.",
								});
							}
						};

						return {
							"ExportDefaultDeclaration > FunctionDeclaration"(node) {
								checkExportNode(node.parent, node);
							},
							"ExportNamedDeclaration > FunctionDeclaration"(node) {
								checkExportNode(node.parent, node);
							},
							"ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type='ArrowFunctionExpression']"(
								node,
							) {
								checkExportNode(node.parent.parent, node);
							},
							"ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.type='FunctionExpression']"(
								node,
							) {
								checkExportNode(node.parent.parent, node);
							},
						};
					},
				},
				"require-sibling-test-see": {
					create(context) {
						return {
							Program(node) {
								const filename = context.filename;

								if (
									!/\.(ts|tsx)$/.test(filename)
									|| /\.(test|stories|d)\.(ts|tsx)$/.test(filename)
									|| filename.endsWith("test-jsdoc.ts")
								) {
									return;
								}

								const base = filename.replace(/\.(ts|tsx)$/, "");
								const candidateTs = `${base}.test.ts`;
								const candidateTsx = `${base}.test.tsx`;
								const siblingPath =
									fs.existsSync(candidateTs) ? candidateTs
									: fs.existsSync(candidateTsx) ? candidateTsx
									: null;

								if (!siblingPath) {
									return;
								}

								const testFileName = path.basename(siblingPath);
								const seePattern = new RegExp(
									`@see[^\\r\\n]*${escapeRegExp(testFileName)}`,
								);
								const hasSeeLink = context.sourceCode
									.getAllComments()
									.some(
										(comment) =>
											comment.type === "Block"
											&& comment.value.startsWith("*")
											&& seePattern.test(comment.value),
									);

								if (!hasSeeLink) {
									context.report({
										message: `Sibling test file \`${testFileName}\` exists; document it with \`@see {@link ./${testFileName} Unit Tests}\` in JSDoc.`,
										node,
									});
								}
							},
						};
					},
				},
			},
		},
	},
	rules: {
		...reactHooks.configs.recommended.rules,
		"react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
		...blankLineRules,

		// TypeScript strict rules
		// Enforce `import type` for type-only imports — benefits React Compiler & tree-shakers
		"@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],

		"@typescript-eslint/no-explicit-any": "error",
		"@typescript-eslint/no-unused-vars": [
			"error",
			{
				argsIgnorePattern: "^_",
				caughtErrorsIgnorePattern: "^_",
				varsIgnorePattern: "^_",
			},
		],
		// Import enforcement
		"import-x/no-relative-parent-imports": "error",
		// Perfectionist sorting rules
		...perfectionist.configs["recommended-natural"].rules,
		// These two are handled by @ianvs/prettier-plugin-sort-imports — disable to avoid conflict
		"perfectionist/sort-imports": "off",
		"perfectionist/sort-named-imports": "off",
	},
	settings: {
		jsdoc: {
			mode: "typescript",
		},
	},
};

/**
 * Agentic JSDoc rules - applied selectively to non-test/non-story files
 */
const jsdocRules = {
	"jsdoc/check-tag-names": [
		"warn",
		{
			definedTags: [
				"hook",
				"component",
				"remarks",
				"performance",
				"accessibility",
				"security",
				"category",
			],
		},
	],
	// In TypeScript, rely on the AST for types and forbid redundant {type} annotations on @param/@returns
	"jsdoc/no-types": "warn",
	// Mark `import type { Symbol }` references used in `{@link Symbol}` as used for no-unused-vars
	"jsdoc/no-undefined-types": [
		"warn",
		{
			disableReporting: true,
			markVariablesAsUsed: true,
		},
	],
	"jsdoc/require-description": "warn",
	"jsdoc/require-example": [
		"warn",
		{
			contexts: [
				"ExportNamedDeclaration > FunctionDeclaration",
				"ExportDefaultDeclaration > FunctionDeclaration",
				"ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression",
				"ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > FunctionExpression",
			],
			enableFixer: false,
		},
	],
	"jsdoc/require-hyphen-before-param-description": "warn",
	// Force JSDoc on exported/public functions, classes, interfaces, types, and variable declarations
	"jsdoc/require-jsdoc": [
		"warn",
		{
			contexts: [
				"TSInterfaceDeclaration",
				"TSTypeAliasDeclaration",
				"ExportNamedDeclaration[declaration.type='VariableDeclaration']",
			],
			enableFixer: false,
			publicOnly: true,
			require: {
				ArrowFunctionExpression: true,
				ClassDeclaration: true,
				FunctionDeclaration: true,
				MethodDefinition: true,
			},
		},
	],
	"jsdoc/require-param-description": "warn",
	"jsdoc/require-returns-description": "warn",
	"jsdoc/require-throws": "warn",
	"jsdoc/sort-tags": [
		"warn",
		{
			tagSequence: [
				{ tags: ["remarks"] },
				{ tags: ["typedef"] },
				{ tags: ["template"] },
				{ tags: ["param"] },
				{ tags: ["returns"] },
				{ tags: ["throws"] },
				{ tags: ["deprecated"] },
				{ tags: ["default"] },
				{ tags: ["see"] },
				{ tags: ["hook", "component"] },
				{ tags: ["category"] },
				{ tags: ["example"] },
			],
		},
	],
	"repo/require-jsdoc-remarks": "warn",
};

export default tseslint.config(
	//
	// --- GLOBAL IGNORES ---
	// Must be first in Flat Config
	//
	{
		ignores: [
			"**/dist/**",
			"**/node_modules/**",
			"**/coverage/**",
			"**/venv/**",
			"**/docs/**",
			"**/public/**",
			"**/storybook-static/**",
			"**/test-results/**",
			"**/playwright-report/**",
			"**/seo_report/**",
			"**/audio/**",
			"**/source_images/**",
			"**/tmp/**",
			"**/.wrangler/**",
			"**/.lighthouseci/**",
			"**/.elsikora/**",
			"**/.git/**",
			"**/.gemini/**",
			"**/.vitest/**",
			"**/.playwright-mcp/**",
			"**/.agents/**",
			"**/scratch/**",
			// Declaration files are ambient — inline import() is intentional and correct here
			"**/*.d.ts",
		],
	},

	//
	// --- BUILD & UTILITY SCRIPTS ---
	//
	{
		...shared,
		files: ["scripts/**/*.{js,mjs,cjs,ts}", "*.{js,mjs,cjs,ts}"],
		rules: {
			...shared.rules,
			"import-x/no-relative-parent-imports": "off",
			"jsdoc/require-jsdoc": "off", // Optional for internal scripts
		},
	},
	{
		files: ["scripts/**/*.{js,mjs,cjs,ts}"],
		rules: {
			"no-restricted-imports": [
				"error",
				{
					paths: [
						{
							message: "Use 'bun:test' in scripts/*.test.mjs.",
							name: "vitest",
						},
					],
				},
			],
		},
	},
	{
		files: ["scripts/**/*.test.{js,mjs,cjs,ts}"],
		rules: {
			"no-restricted-syntax": [
				"error",
				{
					message:
						"Use `vi.mocked(fn)` instead of casting mocked functions with `as` before calling `.mock*`.",
					selector:
						"CallExpression[callee.property.name=/^(mockImplementation|mockImplementationOnce|mockReturnValue|mockReturnValueOnce|mockResolvedValue|mockResolvedValueOnce|mockRejectedValue|mockRejectedValueOnce)$/] > MemberExpression.callee > TSAsExpression.object",
				},
				{
					message:
						"Avoid calling console.log/info/debug/trace in test files to prevent noisy parallel runs and RPC teardown issues.",
					selector:
						"CallExpression[callee.object.name='console'][callee.property.name=/^(log|info|debug|trace)$/]",
				},
			],
		},
	},

	//
	// --- SHARED & EDGE RUNTIME MODULES ---
	//
	{
		...shared,
		files: ["shared/**/*.{js,ts}", "functions/**/*.{js,ts}"],
		rules: {
			...shared.rules,
			...jsdocRules,
			"import-x/no-relative-parent-imports": "off",
			// Plain JS modules require JSDoc `{type}`, `@property`, and `@file` annotations
			"jsdoc/no-types": "off",
			"jsdoc/sort-tags": [
				"warn",
				{
					tagSequence: [
						{ tags: ["file"] },
						{ tags: ["remarks"] },
						{ tags: ["typedef", "property", "type"] },
						{ tags: ["template"] },
						{ tags: ["param"] },
						{ tags: ["returns"] },
						{ tags: ["throws"] },
						{ tags: ["deprecated"] },
						{ tags: ["default"] },
						{ tags: ["see"] },
						{ tags: ["hook", "component"] },
						{ tags: ["category"] },
						{ tags: ["example"] },
					],
				},
			],
			"repo/no-avoided-glossary-terms": "warn",
			"repo/no-jsdoc-import-links": "error",
		},
	},

	//
	// --- MAIN SOURCE FILES (Business Logic & UI) ---
	//
	{
		...shared,
		files: ["src/**/*.{ts,tsx}"],
		ignores: ["**/*.test.tsx", "**/*.test.ts", "**/*.stories.tsx", "**/test-jsdoc.ts"],
		rules: {
			...shared.rules,
			...jsdocRules,
			// Disallow stray console.log in production source
			"no-console": ["warn", { allow: ["warn", "error"] }],
			"no-restricted-imports": [
				"error",
				{
					paths: [
						{
							message:
								"Do not import @total-typescript/shoehorn in production source; it is for test files only.",
							name: "@total-typescript/shoehorn",
						},
					],
				},
			],
			"no-restricted-syntax": [
				"error",
				{
					message:
						"Use `lazyNamed(() => import(...))` from `@/utils/system/lazyNamed` instead of raw `lazy()` so `vite:preloadError` recovery does not throw on `undefined` module resolution.",
					selector:
						"CallExpression[callee.name='lazy'], CallExpression[callee.object.name='React'][callee.property.name='lazy']",
				},
				{
					message:
						'Pair `sr-only` with `whitespace-pre` (`className="sr-only whitespace-pre"`) when text starts or ends with a space so browser `innerText` does not collapse boundary whitespace under `position: absolute`.',
					selector:
						"JSXElement:has(.openingElement > JSXAttribute[name.name='className'][value.value=/\\bsr-only\\b/]:not([value.value=/\\bwhitespace-pre\\b/])):not(:has(.children JSXOpeningElement > JSXAttribute[name.name='className'][value.value=/\\bsr-only\\b/])) > JSXText[value=/^(?: [^\\r\\n]*|[^\\r\\n]* )$/], JSXElement:has(.openingElement > JSXAttribute[name.name='className'][value.value=/\\bsr-only\\b/]:not([value.value=/\\bwhitespace-pre\\b/])):not(:has(.children JSXOpeningElement > JSXAttribute[name.name='className'][value.value=/\\bsr-only\\b/])) > JSXExpressionContainer > Literal[value=/^ | $/]",
				},
			],
			"repo/no-avoided-glossary-terms": "warn",
			"repo/no-jsdoc-import-links": "warn",
			"repo/require-sibling-test-see": "warn",
		},
	},
	{
		files: [
			"src/utils/system/lazyNamed.ts",
			"src/components/AppDialog/UserStats/UserStatsDialog.tsx",
		],
		rules: {
			"no-restricted-syntax": "off",
		},
	},
	{
		// Google's gtag.js dataLayer contract requires pushing genuine IArguments objects rather than rest-param Arrays
		files: ["src/utils/analytics/tracking.ts"],
		rules: {
			"prefer-rest-params": "off",
		},
	},

	//
	// --- TEST FILES & STORIES ---
	//
	{
		...shared,
		files: [
			"src/**/*.test.{ts,tsx}",
			"src/**/*.stories.tsx",
			"**/test-jsdoc.ts",
			"e2e-tests/**/*.{ts,js}",
			"__mocks__/**/*.{ts,tsx,js}",
			"vitest-mocks/**/*.{ts,js}",
		],
		rules: {
			...shared.rules,
			"import-x/no-relative-parent-imports": "off",
			"jsdoc/require-description": "off",
			"jsdoc/require-example": "off",
			"jsdoc/require-jsdoc": "off",
			"no-restricted-syntax": [
				"error",
				{
					message:
						"Use `vi.mocked(fn)` instead of casting mocked functions with `as` before calling `.mock*`.",
					selector:
						"CallExpression[callee.property.name=/^(mockImplementation|mockImplementationOnce|mockReturnValue|mockReturnValueOnce|mockResolvedValue|mockResolvedValueOnce|mockRejectedValue|mockRejectedValueOnce)$/] > MemberExpression.callee > TSAsExpression.object",
				},
				{
					message:
						"Avoid calling console.log/info/debug/trace in test files to prevent noisy parallel runs and RPC teardown issues.",
					selector:
						"CallExpression[callee.object.name='console'][callee.property.name=/^(log|info|debug|trace)$/]",
				},
				{
					message:
						"Use `vi.mocked(fn)` or a typed `vi.fn<...>()` instead of casting with `as Mock` or `as unknown as Mock`.",
					selector: "TSAsExpression[typeAnnotation.typeName.name='Mock']",
				},
				{
					message:
						"Avoid double-casting with `as unknown as` in tests; use `vi.mocked()`, `vi.spyOn()`, real DOM nodes, or `fromPartial()`/`fromAny()` from `@total-typescript/shoehorn`.",
					selector:
						"TSAsExpression > TSAsExpression[typeAnnotation.type='TSUnknownKeyword']",
				},
			],
			"react-refresh/only-export-components": "off",
		},
	},

	//
	// --- STORYBOOK CONFIG ---
	//
	{
		...shared,
		files: ["**/.storybook/**/*.{ts,tsx}"],
		rules: {
			...shared.rules,
			"import-x/no-relative-parent-imports": "off",
			"jsdoc/require-jsdoc": "off",
		},
	},

	//
	// --- STORYBOOK'S OWN ESLINT RULESET ---
	//
	storybook.configs["flat/recommended"],

	//
	// --- OXLINT OVERLAP DE-DUPLICATION ---
	// Automatically turns off ESLint rules that Oxlint already validates
	//
	...oxlint.buildFromOxlintConfigFile("./.oxlintrc.json"),
);
