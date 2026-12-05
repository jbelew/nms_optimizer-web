import i18next from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import Backend from "i18next-http-backend";
import { initReactI18next } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.unmock("@/i18n/i18n");

const createMockResponse = (lang: string): Response =>
	new Response(JSON.stringify({ appName: `NMS Optimizer (${lang})` }), {
		headers: { "Content-Type": "application/json" },
		status: 200,
	});

describe("i18n configuration", () => {
	const fetchSpy = vi.fn<typeof fetch>();

	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
		window.history.replaceState({}, "", "/");
		fetchSpy.mockImplementation(async (input) => {
			const url = typeof input === "string" ? input : input.toString();
			const match = url.match(/\/assets\/locales\/([^/]+)\/translation\.json$/);

			return createMockResponse(match?.[1] ?? "unknown");
		});
		vi.stubGlobal("fetch", fetchSpy);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	const initForPath = async (pathname: string) => {
		window.history.replaceState({}, "", pathname);
		const { createI18nInitOptions, i18nReady } = await import("./i18n");
		await i18nReady;
		fetchSpy.mockClear();
		const instance = i18next.createInstance();
		await instance
			.use(Backend)
			.use(LanguageDetector)
			.use(initReactI18next)
			.init(createI18nInitOptions());

		return instance;
	};

	it("loads only en/translation.json once on the root route with CORS same-origin credentials", async () => {
		const instance = await initForPath("/");

		expect(instance.language).toBe("en");
		expect(instance.t("appName")).toBe("NMS Optimizer (en)");

		const localeCalls = fetchSpy.mock.calls.filter(([url]) =>
			String(url).includes("/assets/locales/"),
		);
		expect(localeCalls).toHaveLength(1);
		expect(String(localeCalls[0][0])).toBe("/assets/locales/en/translation.json");
		expect(localeCalls[0][1]).toMatchObject({
			credentials: "same-origin",
			mode: "cors",
		});
	});

	it.each(["es", "fr", "de", "pt", "it"])(
		"loads only %s/translation.json on localized route without eagerly fetching en/translation.json",
		async (lang) => {
			const instance = await initForPath(`/${lang}/`);

			expect(instance.language).toBe(lang);
			expect(instance.t("appName")).toBe(`NMS Optimizer (${lang})`);

			const requestedUrls = fetchSpy.mock.calls.map(([url]) => String(url));
			expect(requestedUrls).toEqual([`/assets/locales/${lang}/translation.json`]);
		},
	);

	it("falls back to en/translation.json on non-locale routes like /instructions/ and unsupported prefixes", async () => {
		const instructionsInstance = await initForPath("/instructions/");
		expect(instructionsInstance.language).toBe("en");
		expect(fetchSpy.mock.calls.map(([url]) => String(url))).toEqual([
			"/assets/locales/en/translation.json",
		]);

		fetchSpy.mockClear();
		const unsupportedInstance = await initForPath("/ja/");
		expect(unsupportedInstance.language).toBe("en");
		expect(fetchSpy.mock.calls.map(([url]) => String(url))).toEqual([
			"/assets/locales/en/translation.json",
		]);
	});

	it("supports runtime language switching across all supported locales without fetching en fallback", async () => {
		const instance = await initForPath("/de/");
		fetchSpy.mockClear();

		await instance.changeLanguage("fr");

		expect(instance.language).toBe("fr");
		expect(instance.t("appName")).toBe("NMS Optimizer (fr)");
		expect(fetchSpy.mock.calls.map(([url]) => String(url))).toEqual([
			"/assets/locales/fr/translation.json",
		]);
	});
});
