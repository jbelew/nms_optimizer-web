import { useEffect } from "react";
import { act, render } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n, { createRealI18nInstance } from "@/test/i18n";
import { captureAcquisitionParams } from "@/utils/analytics/pageView";
import { sendEvent } from "@/utils/analytics/tracking";

import { Seo } from "./Seo";

vi.mock("@/utils/analytics/tracking", () => ({
	sendEvent: vi.fn(),
}));

describe("Seo Component", () => {
	const NavHelper = ({ onReady }: { onReady: (nav: ReturnType<typeof useNavigate>) => void }) => {
		const nav = useNavigate();
		useEffect(() => {
			onReady(nav);
		}, [nav, onReady]);

		return null;
	};

	const renderSeo = (path = "/") => {
		return render(
			<I18nextProvider i18n={i18n}>
				<MemoryRouter initialEntries={[path]}>
					<Seo />
				</MemoryRouter>
			</I18nextProvider>,
		);
	};

	beforeEach(async () => {
		vi.clearAllMocks();
		await i18n.changeLanguage("en");
		document.title = "";
		document.documentElement.lang = "";
		// Clean up head
		document.head
			.querySelectorAll("meta, link, script[type='application/ld+json']")
			.forEach((el) => el.remove());
	});

	it("should render title tag and synchronize document language", () => {
		renderSeo();
		expect(document.title).toContain("NMS Optimizer");
		expect(document.documentElement.lang).toBe("en");
	});

	it("should render description meta tag", () => {
		renderSeo();
		const meta = document.querySelector('meta[name="description"]');
		expect(meta).not.toBeNull();
		expect(meta?.getAttribute("content")).toBeTruthy();
	});

	it("should render Open Graph and Twitter screenshot metadata as WebP", () => {
		renderSeo();
		const ogImage = document.querySelector('meta[property="og:image"]');
		const ogImageType = document.querySelector('meta[property="og:image:type"]');
		const twitterImage = document.querySelector('meta[name="twitter:image"]');

		expect(ogImage?.getAttribute("content")).toBe(
			"https://nms-optimizer.app/assets/img/screenshots/screenshot.webp",
		);
		expect(ogImageType?.getAttribute("content")).toBe("image/webp");
		expect(twitterImage?.getAttribute("content")).toBe(
			"https://nms-optimizer.app/assets/img/screenshots/screenshot.webp",
		);
	});

	it("should render canonical link", () => {
		renderSeo("/instructions/");
		const link = document.querySelector('link[rel="canonical"]');
		expect(link).not.toBeNull();
		expect(link?.getAttribute("href")).toContain("/instructions/");
	});

	it("should render reciprocal hreflang alternate links for all supported languages and update them on navigation", () => {
		let navigateFn!: ReturnType<typeof useNavigate>;

		render(
			<I18nextProvider i18n={i18n}>
				<MemoryRouter initialEntries={["/"]}>
					<Seo />
					<NavHelper
						onReady={(nav) => {
							navigateFn = nav;
						}}
					/>
				</MemoryRouter>
			</I18nextProvider>,
		);

		const expectedLangs = ["en", "es", "fr", "de", "pt", "it", "x-default"];
		expectedLangs.forEach((lang) => {
			const link = document.querySelector(`link[rel="alternate"][hreflang="${lang}"]`);
			expect(link).not.toBeNull();
			const expectedHref =
				lang === "en" || lang === "x-default" ?
					"https://nms-optimizer.app/"
				:	`https://nms-optimizer.app/${lang}/`;
			expect(link?.getAttribute("href")).toBe(expectedHref);
		});

		act(() => {
			navigateFn("/instructions/");
		});

		expectedLangs.forEach((lang) => {
			const link = document.querySelector(`link[rel="alternate"][hreflang="${lang}"]`);
			const expectedHref =
				lang === "en" || lang === "x-default" ?
					"https://nms-optimizer.app/instructions/"
				:	`https://nms-optimizer.app/${lang}/instructions/`;
			expect(link?.getAttribute("href")).toBe(expectedHref);
		});
	});

	it("should render structured data", () => {
		renderSeo();
		const script = document.getElementById("website-schema");
		expect(script).not.toBeNull();
		expect(script?.textContent).toContain("WebSite");
	});

	it("should render formatted title and dispatch page_view for the instructions route", () => {
		i18n.addResource(
			"en",
			"translation",
			"seo.instructionsPageTitle",
			"How to Optimize Your Tech Layout",
		);
		i18n.addResource("en", "translation", "appName", "NMS Optimizer");
		renderSeo("/instructions/");
		expect(document.title).toBe("How to Optimize Your Tech Layout | NMS Optimizer");
		expect(sendEvent).toHaveBeenCalledWith(
			expect.objectContaining({
				action: "page_view",
				category: "engagement",
				page: "/instructions/",
				page_title: "How to Optimize Your Tech Layout | NMS Optimizer",
			}),
		);
	});

	it("should render formatted title and dispatch page_view for the root home page", () => {
		i18n.addResource(
			"en",
			"translation",
			"seo.mainPageTitle",
			"No Man's Sky Tech Layout & Adjacency Bonus Calculator",
		);
		i18n.addResource("en", "translation", "appName", "NMS Optimizer");
		renderSeo("/");
		expect(document.title).toBe(
			"No Man's Sky Tech Layout & Adjacency Bonus Calculator | NMS Optimizer",
		);
		expect(sendEvent).toHaveBeenCalledWith(
			expect.objectContaining({
				action: "page_view",
				category: "engagement",
				page: "/",
				page_title: "No Man's Sky Tech Layout & Adjacency Bonus Calculator | NMS Optimizer",
			}),
		);
	});

	it("should render formatted title and dispatch page_view for the translation contributor route", () => {
		i18n.addResource(
			"en",
			"translation",
			"seo.translationPageTitle",
			"Help Translate NMS Optimizer: Join the Team",
		);
		i18n.addResource("en", "translation", "appName", "NMS Optimizer");
		renderSeo("/translation/");
		expect(document.title).toBe("Help Translate NMS Optimizer: Join the Team | NMS Optimizer");
		expect(sendEvent).toHaveBeenCalledWith(
			expect.objectContaining({
				action: "page_view",
				category: "engagement",
				page: "/translation/",
				page_title: "Help Translate NMS Optimizer: Join the Team | NMS Optimizer",
			}),
		);
	});

	it("should render formatted title and dispatch page_view for the performance metrics route", () => {
		i18n.addResource("en", "translation", "seo.performancePageTitle", "Performance Metrics");
		i18n.addResource("en", "translation", "appName", "NMS Optimizer");
		renderSeo("/performance/");
		expect(document.title).toBe("Performance Metrics | NMS Optimizer");
		expect(sendEvent).toHaveBeenCalledWith(
			expect.objectContaining({
				action: "page_view",
				category: "engagement",
				page: "/performance/",
				page_title: "Performance Metrics | NMS Optimizer",
			}),
		);
	});

	it("should preserve initial external referrer and campaign params without firing duplicate page_view on platform query changes", () => {
		Object.defineProperty(document, "referrer", {
			configurable: true,
			value: "https://www.reddit.com/",
		});

		let navigateFn!: ReturnType<typeof useNavigate>;

		render(
			<I18nextProvider i18n={i18n}>
				<MemoryRouter initialEntries={["/?utm_source=reddit&utm_medium=post&ref=sidebar"]}>
					<Seo />
					<NavHelper
						onReady={(nav) => {
							navigateFn = nav;
						}}
					/>
				</MemoryRouter>
			</I18nextProvider>,
		);

		expect(sendEvent).toHaveBeenCalledTimes(1);
		expect(sendEvent).toHaveBeenCalledWith(
			expect.objectContaining({
				action: "page_view",
				category: "engagement",
				page: "/?utm_source=reddit&utm_medium=post&ref=sidebar",
				page_referrer: "https://www.reddit.com/",
				ref: "sidebar",
				utm_medium: "post",
				utm_source: "reddit",
			}),
		);

		// Simulate useUrlSync normalizing ?platform=standard and user switching to ?platform=corvette
		act(() => {
			navigateFn("/?platform=standard", { replace: true });
		});
		act(() => {
			navigateFn("/?platform=corvette", { replace: true });
		});

		expect(sendEvent).toHaveBeenCalledTimes(1);
	});

	it("should dispatch a new page_view with updated page_referrer when navigating to a different route path", () => {
		Object.defineProperty(document, "referrer", {
			configurable: true,
			value: "https://www.google.com/",
		});

		let navigateFn!: ReturnType<typeof useNavigate>;

		render(
			<I18nextProvider i18n={i18n}>
				<MemoryRouter initialEntries={["/"]}>
					<Seo />
					<NavHelper
						onReady={(nav) => {
							navigateFn = nav;
						}}
					/>
				</MemoryRouter>
			</I18nextProvider>,
		);

		expect(sendEvent).toHaveBeenCalledTimes(1);
		expect(sendEvent).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				action: "page_view",
				page: "/",
				page_referrer: "https://www.google.com/",
			}),
		);

		act(() => {
			navigateFn("/instructions/");
		});

		expect(sendEvent).toHaveBeenCalledTimes(2);
		expect(sendEvent).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({
				action: "page_view",
				page: "/instructions/",
				page_referrer: window.location.href,
			}),
		);
	});

	it("should attach buffered acquisition params captured before useUrlSync sanitizes the URL and consume them on first page_view", () => {
		captureAcquisitionParams(
			"?utm_source=youtube&utm_medium=video&utm_campaign=launch&ref=creator",
		);

		let navigateFn!: ReturnType<typeof useNavigate>;

		render(
			<I18nextProvider i18n={i18n}>
				<MemoryRouter initialEntries={["/?platform=standard"]}>
					<Seo />
					<NavHelper
						onReady={(nav) => {
							navigateFn = nav;
						}}
					/>
				</MemoryRouter>
			</I18nextProvider>,
		);

		expect(sendEvent).toHaveBeenCalledTimes(1);
		expect(sendEvent).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				action: "page_view",
				category: "engagement",
				page: "/?platform=standard",
				ref: "creator",
				utm_campaign: "launch",
				utm_medium: "video",
				utm_source: "youtube",
			}),
		);

		// Simulate parent useUrlSync's useEffect running captureAcquisitionParams after child Seo's initial page_view
		captureAcquisitionParams(
			"?utm_source=youtube&utm_medium=video&utm_campaign=launch&ref=creator",
		);

		act(() => {
			navigateFn("/instructions/");
		});

		expect(sendEvent).toHaveBeenCalledTimes(2);
		const secondCallPayload = vi.mocked(sendEvent).mock.calls[1][0];
		expect(secondCallPayload).not.toHaveProperty("utm_source");
		expect(secondCallPayload).not.toHaveProperty("ref");
	});

	it("should update pre-rendered SSG head tags in-place without creating duplicate title, canonical, meta, or hreflang tags across navigations", () => {
		// Simulate pre-rendered SSG head tags from /instructions/ index.html
		document.head.innerHTML = `
			<title>How to Optimize Your Tech Layout | NMS Optimizer</title>
			<meta name="description" content="Initial SSG description" />
			<meta name="keywords" content="Initial SSG keywords" />
			<meta property="og:site_name" content="NMS Optimizer" />
			<meta property="og:title" content="How to Optimize Your Tech Layout | NMS Optimizer" />
			<meta property="og:description" content="Initial SSG description" />
			<meta property="og:image" content="https://nms-optimizer.app/assets/img/screenshots/screenshot.webp" />
			<meta property="og:image:type" content="image/webp" />
			<meta property="og:image:width" content="1280" />
			<meta property="og:image:height" content="880" />
			<meta property="og:image:alt" content="Initial SSG alt" />
			<meta property="og:url" content="https://nms-optimizer.app/instructions/" />
			<meta property="og:locale" content="en_US" />
			<meta property="og:locale:alternate" content="es_ES" />
			<meta property="og:locale:alternate" content="fr_FR" />
			<meta property="og:locale:alternate" content="de_DE" />
			<meta property="og:locale:alternate" content="pt_BR" />
			<meta property="og:locale:alternate" content="it_IT" />
			<meta name="twitter:card" content="summary_large_image" />
			<meta name="twitter:title" content="How to Optimize Your Tech Layout | NMS Optimizer" />
			<meta name="twitter:description" content="Initial SSG description" />
			<meta name="twitter:image" content="https://nms-optimizer.app/assets/img/screenshots/screenshot.webp" />
			<meta name="twitter:image:alt" content="Initial SSG alt" />
			<link rel="canonical" href="https://nms-optimizer.app/instructions/" />
			<link rel="alternate" hreflang="en" href="https://nms-optimizer.app/instructions/" />
			<link rel="alternate" hreflang="es" href="https://nms-optimizer.app/es/instructions/" />
			<link rel="alternate" hreflang="fr" href="https://nms-optimizer.app/fr/instructions/" />
			<link rel="alternate" hreflang="de" href="https://nms-optimizer.app/de/instructions/" />
			<link rel="alternate" hreflang="pt" href="https://nms-optimizer.app/pt/instructions/" />
			<link rel="alternate" hreflang="it" href="https://nms-optimizer.app/it/instructions/" />
			<link rel="alternate" hreflang="x-default" href="https://nms-optimizer.app/instructions/" />
		`;

		let navigateFn!: ReturnType<typeof useNavigate>;

		render(
			<I18nextProvider i18n={i18n}>
				<MemoryRouter initialEntries={["/instructions/"]}>
					<Seo />
					<NavHelper
						onReady={(nav) => {
							navigateFn = nav;
						}}
					/>
				</MemoryRouter>
			</I18nextProvider>,
		);

		expect(document.head.querySelectorAll("title")).toHaveLength(1);
		expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
		expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
		expect(document.head.querySelectorAll('link[rel="alternate"][hreflang]')).toHaveLength(7);
		expect(document.head.querySelectorAll('meta[property="og:locale:alternate"]')).toHaveLength(
			5,
		);

		act(() => {
			navigateFn("/");
		});

		expect(document.head.querySelectorAll("title")).toHaveLength(1);
		const canonicalLinks = document.head.querySelectorAll('link[rel="canonical"]');
		expect(canonicalLinks).toHaveLength(1);
		expect(canonicalLinks[0]?.getAttribute("href")).toBe("https://nms-optimizer.app/");

		const hreflangLinks = document.head.querySelectorAll('link[rel="alternate"][hreflang]');
		expect(hreflangLinks).toHaveLength(7);
		expect(
			document.head
				.querySelector('link[rel="alternate"][hreflang="es"]')
				?.getAttribute("href"),
		).toBe("https://nms-optimizer.app/es/");
	});

	it("should emit noindex, follow on /translation/ and /<lang>/translation/ and remove it when navigating to indexable routes", async () => {
		// Pre-populate a pre-rendered SSG robots tag to verify no duplicates on hydration
		document.head.innerHTML = '<meta name="robots" content="noindex, follow" />';

		let navigateFn!: ReturnType<typeof useNavigate>;

		render(
			<I18nextProvider i18n={i18n}>
				<MemoryRouter initialEntries={["/translation/"]}>
					<Seo />
					<NavHelper
						onReady={(nav) => {
							navigateFn = nav;
						}}
					/>
				</MemoryRouter>
			</I18nextProvider>,
		);

		const initialRobots = document.head.querySelectorAll('meta[name="robots"]');
		expect(initialRobots).toHaveLength(1);
		expect(initialRobots[0]?.getAttribute("content")).toBe("noindex, follow");

		const indexableRoutes = [
			"/",
			"/about/",
			"/instructions/",
			"/changelog/",
			"/userstats/",
			"/privacy/",
		];

		for (const route of indexableRoutes) {
			act(() => {
				navigateFn(route);
			});
			expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
		}

		await act(async () => {
			await i18n.changeLanguage("es");
			navigateFn("/es/translation/");
		});

		const localizedRobots = document.head.querySelectorAll('meta[name="robots"]');
		expect(localizedRobots).toHaveLength(1);
		expect(localizedRobots[0]?.getAttribute("content")).toBe("noindex, follow");

		act(() => {
			navigateFn("/es/about/");
		});
		expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
	});

	it("should canonicalize unlocalized /<lang>/changelog/ routes to /changelog/, scope og:locale:alternate, sync markdown alternate links, and normalize schema graphs", async () => {
		let navigateFn!: ReturnType<typeof useNavigate>;

		await i18n.changeLanguage("es");

		render(
			<I18nextProvider i18n={i18n}>
				<MemoryRouter initialEntries={["/es/instructions/"]}>
					<Seo />
					<NavHelper
						onReady={(nav) => {
							navigateFn = nav;
						}}
					/>
				</MemoryRouter>
			</I18nextProvider>,
		);

		// Fully localized route emits all 6 locales + x-default, 5 alternate OG locales, and markdown alternate link
		expect(document.head.querySelectorAll('link[rel="alternate"][hreflang]')).toHaveLength(7);
		expect(document.head.querySelectorAll('meta[property="og:locale:alternate"]')).toHaveLength(
			5,
		);
		expect(
			document.head
				.querySelector('link[rel="alternate"][type="text/markdown"]')
				?.getAttribute("href"),
		).toBe("https://nms-optimizer.app/es/instructions/index.md");
		expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
			"https://nms-optimizer.app/es/instructions/",
		);
		expect(document.getElementById("softwareapplication-schema")).toBeNull();
		expect(document.getElementById("itemlist-schema")).toBeNull();
		expect(document.getElementById("webpage-schema")).not.toBeNull();
		expect(document.getElementById("breadcrumblist-schema")).not.toBeNull();

		// Transition to unlocalized Spanish changelog fallback
		act(() => {
			navigateFn("/es/changelog/");
		});

		expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
			"https://nms-optimizer.app/changelog/",
		);
		expect(
			document.head.querySelector('meta[property="og:url"]')?.getAttribute("content"),
		).toBe("https://nms-optimizer.app/changelog/");
		expect(
			document.head
				.querySelector('link[rel="alternate"][type="text/markdown"]')
				?.getAttribute("href"),
		).toBe("https://nms-optimizer.app/changelog/index.md");
		expect(document.head.querySelectorAll('meta[property="og:locale:alternate"]')).toHaveLength(
			0,
		);
		expect(document.head.querySelector('meta[name="robots"]')).toBeNull();

		const changelogHreflangs = Array.from(
			document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]'),
		).map((el) => [el.getAttribute("hreflang"), el.getAttribute("href")]);
		expect(changelogHreflangs).toEqual([
			["en", "https://nms-optimizer.app/changelog/"],
			["x-default", "https://nms-optimizer.app/changelog/"],
		]);

		expect(document.getElementById("itemlist-schema")).toBeNull();
		expect(document.getElementById("softwareapplication-schema")).toBeNull();

		// Transition to client-only /es/performance/ removes markdown alternate link
		act(() => {
			navigateFn("/es/performance/");
		});

		expect(
			document.head.querySelector('link[rel="alternate"][type="text/markdown"]'),
		).toBeNull();

		// Transition to localized homepage restores SoftwareApplication and removes WebPage/BreadcrumbList
		act(() => {
			navigateFn("/es/");
		});

		expect(document.getElementById("softwareapplication-schema")).not.toBeNull();
		expect(document.getElementById("webpage-schema")).toBeNull();
		expect(document.getElementById("breadcrumblist-schema")).toBeNull();
		expect(
			document.head
				.querySelector('link[rel="alternate"][type="text/markdown"]')
				?.getAttribute("href"),
		).toBe("https://nms-optimizer.app/es/index.md");

		// Transition back to fully localized Spanish route restores all 6 locales + x-default and 5 OG alternates
		act(() => {
			navigateFn("/es/about/");
		});

		expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
			"https://nms-optimizer.app/es/about/",
		);
		expect(document.head.querySelectorAll('link[rel="alternate"][hreflang]')).toHaveLength(7);
		expect(document.head.querySelectorAll('meta[property="og:locale:alternate"]')).toHaveLength(
			5,
		);
		expect(document.getElementById("softwareapplication-schema")).toBeNull();
		expect(document.getElementById("webpage-schema")).not.toBeNull();
	});

	it("includes 'líneas ley' alongside 'bonificaciones de adyacencia' in Spanish SEO metadata and SoftwareApplication schema", async () => {
		const esInstance = await createRealI18nInstance("es", ["en", "es"]);

		render(
			<I18nextProvider i18n={esInstance}>
				<MemoryRouter initialEntries={["/es/"]}>
					<Seo />
				</MemoryRouter>
			</I18nextProvider>,
		);

		const description = document.head
			.querySelector('meta[name="description"]')
			?.getAttribute("content");
		const keywords = document.head
			.querySelector('meta[name="keywords"]')
			?.getAttribute("content");
		const softwareSchemaText = document.getElementById(
			"softwareapplication-schema",
		)?.textContent;

		expect(document.title.toLowerCase()).toContain("no man's sky");
		expect(document.title.toLowerCase()).toContain("líneas ley");
		expect(description?.toLowerCase()).toContain("líneas ley");
		expect(description?.toLowerCase()).toContain("bonificaciones de adyacencia");
		expect(keywords?.toLowerCase()).toContain("líneas ley");
		expect(keywords?.toLowerCase()).toContain("bonificaciones de adyacencia");
		expect(softwareSchemaText?.toLowerCase()).toContain("líneas ley");
		expect(softwareSchemaText?.toLowerCase()).toContain("bonificaciones de adyacencia");
		expect(document.getElementById("faqpage-schema")).toBeNull();
	});
});
