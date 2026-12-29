# [8.12.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.11.2...v8.12.0) (2026-12-29)

### Features

* **seo:** normalize schema graph, clean dialog links, and optimize localized metadata ([09daa97](https://github.com/jbelew/nms_optimizer-web/commit/09daa97e83b912bc35d5dedfca29eb8670ed91ae))

## [8.11.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.11.1...v8.11.2) (2026-12-29)

### Bug Fixes

* **e2e:** avoid regex tag stripping in locale-helpers for CodeQL ([bb3d3f0](https://github.com/jbelew/nms_optimizer-web/commit/bb3d3f069bc59f2b11680ed0a0f520b8a86e01f4))
* **grid-cell:** omit redundant rank badge suffix from cell tooltips ([330f412](https://github.com/jbelew/nms_optimizer-web/commit/330f4128f6b212ad61afb2d33cb3c1f43a4cadee))
* **tech-tree:** scope sidebar-to-grid hover highlight to module count badge ([3ded434](https://github.com/jbelew/nms_optimizer-web/commit/3ded43473ad7818fa94dbe777e4595144e0a2590))

## [8.11.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.11.0...v8.11.1) (2026-12-28)

### Bug Fixes

* **tech-tree:** restore row hover highlight after optimization finishes ([60b4196](https://github.com/jbelew/nms_optimizer-web/commit/60b4196ad40788adbd04226eeab89e65e10f56fd))

# [8.11.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.10.6...v8.11.0) (2026-12-28)

### Bug Fixes

* **core:** resolve four refactor edge cases across UI, URL, and solver ([3625814](https://github.com/jbelew/nms_optimizer-web/commit/362581457da4f3c6b531ae7e3447772f4ed7821f))
* **screenshot:** promote srcset images to 2x assets during Retina PNG capture ([378e65e](https://github.com/jbelew/nms_optimizer-web/commit/378e65ebf33c6e486302d53dce2b97e1e9b671c3))
* **tech-tree:** hydrate persisted Solve Quality icons across page reloads ([2bbbc29](https://github.com/jbelew/nms_optimizer-web/commit/2bbbc29298d06fc33baf66895726fd791d33a283))
* **toast:** preserve queued toasts across ToastRenderer mount lifecycle ([301194f](https://github.com/jbelew/nms_optimizer-web/commit/301194f8d87d05d023793785aa0d98dd895227df))

### Features

* **grid:** add bidirectional hover highlight, 2x PNG export, and tooltip polish ([d5f0ff2](https://github.com/jbelew/nms_optimizer-web/commit/d5f0ff2d5e24a69feab545c65dcc41619e8c0cd4))
* **grid:** add tech hover highlight, badge tooltip key, screenshot legend, and subset Acumin ([97b98d5](https://github.com/jbelew/nms_optimizer-web/commit/97b98d52c3692d31a3b4b5eefcf07ee6b36384d8))
* **i18n:** refine Solve Quality labels, drop misleading deltas, and document indicators ([4ae59a4](https://github.com/jbelew/nms_optimizer-web/commit/4ae59a433bd4fa249e2a57cfaced3923fb94a715))

## [8.10.6](https://github.com/jbelew/nms_optimizer-web/compare/v8.10.5...v8.10.6) (2026-12-10)

### Bug Fixes

* **seo:** guard transient error noindex, preserve hydrated summary, and stop GA4 Unassigned sessions ([985c3b9](https://github.com/jbelew/nms_optimizer-web/commit/985c3b95fd2fc33066a5af53d9dc92d23a0ea186))

## [8.10.5](https://github.com/jbelew/nms_optimizer-web/compare/v8.10.4...v8.10.5) (2026-12-06)

### Performance Improvements

* **cloudflare:** keep locale preloads fresh by ordering edge TTL below browser max-age ([71325fb](https://github.com/jbelew/nms_optimizer-web/commit/71325fb194010aa802bfb56fb719512db9b6b9a3))

## [8.10.4](https://github.com/jbelew/nms_optimizer-web/compare/v8.10.3...v8.10.4) (2026-12-06)

### Bug Fixes

* **performance:** reduce mobile LCP bottlenecks across i18n, WelcomeDialog, and Workbox ([607fc15](https://github.com/jbelew/nms_optimizer-web/commit/607fc15cb200e07c06beb0f396c9473622402783)), closes [#867](https://github.com/jbelew/nms_optimizer-web/issues/867)

### Performance Improvements

* **lcp:** defer non-initial dialogs and hoist critical stylesheets ahead of modulepreload ([83ac0f4](https://github.com/jbelew/nms_optimizer-web/commit/83ac0f4635b4572987dda4cbfa50237c1da526fe))

## [8.10.3](https://github.com/jbelew/nms_optimizer-web/compare/v8.10.2...v8.10.3) (2026-12-04)

### Bug Fixes

* **ci:** match single-package Dependabot group PR titles in automerge ([fe01dfb](https://github.com/jbelew/nms_optimizer-web/commit/fe01dfb273e5f7fc289f59a5fe13d1aa64885600))

## [8.10.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.10.1...v8.10.2) (2026-11-13)


### Bug Fixes

* **ci:** query open CodeQL alerts API and remove duplicate Storybook staticDirs copy ([953a7c6](https://github.com/jbelew/nms_optimizer-web/commit/953a7c604c87bc8bd45a92c61eec241724483bd2))
* **ci:** read ../results/*.sarif in CodeQL findings gate ([5dcfb15](https://github.com/jbelew/nms_optimizer-web/commit/5dcfb1599f774c33f9bde54584430bd71770e43d))

## [8.10.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.10.0...v8.10.1) (2026-11-13)


### Performance Improvements

* **inp:** yield Zustand mutations past next paint and deduplicate CrUX INP report ([5e140d1](https://github.com/jbelew/nms_optimizer-web/commit/5e140d1dc56b113101f8f9492ee0d5c872b854d2))

# [8.10.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.9.3...v8.10.0) (2026-11-12)


### Features

* **analytics:** upgrade GA4 telemetry and missed interaction tracking ([7a701ab](https://github.com/jbelew/nms_optimizer-web/commit/7a701ab08d8ffbf9d8310ad8cc7a8a91a6482542))

## [8.9.3](https://github.com/jbelew/nms_optimizer-web/compare/v8.9.2...v8.9.3) (2026-11-11)


### Bug Fixes

* **ui:** improve mobile wrapping and alignment in ModuleSelectionDialog ([20e1b8c](https://github.com/jbelew/nms_optimizer-web/commit/20e1b8cdd1c08b096ec9743dc56c70affaee5584))

## [8.9.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.9.1...v8.9.2) (2026-11-11)


### Bug Fixes

* **i18n:** audit translations across all locales and add locale verification ([61a3546](https://github.com/jbelew/nms_optimizer-web/commit/61a35469e2351fc9c3fa12fd76a0621d569639ed))

## [8.9.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.9.0...v8.9.1) (2026-11-11)


### Bug Fixes

* **seo:** restore original subpage titles across all locales ([7f0d2c9](https://github.com/jbelew/nms_optimizer-web/commit/7f0d2c959b2ca1f2450949c7d7fb7d6307c53284))

# [8.9.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.8.3...v8.9.0) (2026-11-11)


### Bug Fixes

* **telemetry:** harden ErrorBoundary against bot crawl 404s and gate static 500 GA4 to production ([3b644ac](https://github.com/jbelew/nms_optimizer-web/commit/3b644ac053d41c8aa9a627df18e765ccc42e3882)), closes [#840](https://github.com/jbelew/nms_optimizer-web/issues/840) [#836](https://github.com/jbelew/nms_optimizer-web/issues/836)


### Features

* **seo:** apply noindex to translation route and canonicalize changelog fallbacks ([d91e576](https://github.com/jbelew/nms_optimizer-web/commit/d91e5765e401b1e6204f1da691651636e3f5a15b)), closes [#837](https://github.com/jbelew/nms_optimizer-web/issues/837) [#836](https://github.com/jbelew/nms_optimizer-web/issues/836)
* **seo:** enrich localized subpage titles, schema, and pre-render copy ([eed1871](https://github.com/jbelew/nms_optimizer-web/commit/eed18710e1093f9735ce7f26e48331917e45fcbc)), closes [#838](https://github.com/jbelew/nms_optimizer-web/issues/838) [#836](https://github.com/jbelew/nms_optimizer-web/issues/836)
* **seo:** upgrade Routed Dialog triggers to crawlable links and fix heading hierarchy ([b8eefa5](https://github.com/jbelew/nms_optimizer-web/commit/b8eefa5a9d34b91fcf7a9fb716184c0f3cd6b2aa)), closes [#839](https://github.com/jbelew/nms_optimizer-web/issues/839)

## [8.8.3](https://github.com/jbelew/nms_optimizer-web/compare/v8.8.2...v8.8.3) (2026-11-03)


### Performance Improvements

* optimize image delivery, Radix CSS purging, and cache policies ([527f0b0](https://github.com/jbelew/nms_optimizer-web/commit/527f0b02ec8d48e05979f568979be69bdf4799ef))

## [8.8.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.8.1...v8.8.2) (2026-10-31)


### Bug Fixes

* **performance:** align Lighthouse scoring, metric carry-forward, and telemetry ([#831](https://github.com/jbelew/nms_optimizer-web/issues/831)) ([2ced775](https://github.com/jbelew/nms_optimizer-web/commit/2ced7753943d0df41b2fa3603a99aa66b613017f))

## [8.8.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.8.0...v8.8.1) (2026-10-31)


### Bug Fixes

* **seo:** declare search-only Content-Signal across robots.txt and Markdown ([#829](https://github.com/jbelew/nms_optimizer-web/issues/829)) ([ddd8717](https://github.com/jbelew/nms_optimizer-web/commit/ddd87175b4d6bf6e7272f7da668a1e1f228914a8))

# [8.8.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.7.1...v8.8.0) (2026-10-31)


### Features

* **routing:** negotiate Accept: text/markdown via /__md/* edge handler ([#824](https://github.com/jbelew/nms_optimizer-web/issues/824)) ([1ae552c](https://github.com/jbelew/nms_optimizer-web/commit/1ae552c8cd420a51271eb080407d7d0de885621a))
* **ssg:** synthesize static Agent Markdown Documents and expose discoverability links ([#823](https://github.com/jbelew/nms_optimizer-web/issues/823)) ([0f0de41](https://github.com/jbelew/nms_optimizer-web/commit/0f0de41811a890052d5b21249eb3ae1cfbf99c1f))

## [8.7.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.7.0...v8.7.1) (2026-10-30)


### Bug Fixes

* **performance:** stabilize tooltip fiber and guard removeChild errors ([#816](https://github.com/jbelew/nms_optimizer-web/issues/816)) ([a559acf](https://github.com/jbelew/nms_optimizer-web/commit/a559acf47aab28c9267a5ca4f5e8cdbab717e5bb))


### Performance Improvements

* **dialog:** reduce ModuleSelectionDialog INP latency and improve target attribution ([9324a6f](https://github.com/jbelew/nms_optimizer-web/commit/9324a6f999680feb5e0633f3c0b42fd9bbfa5241))

# [8.7.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.6.6...v8.7.0) (2026-10-25)


### Features

* **ui:** handle Supercharged No Fit warnings in OptimizationAlertDialog ([4d89233](https://github.com/jbelew/nms_optimizer-web/commit/4d89233de3df2266286417ae85585f22af435b38)), closes [#815](https://github.com/jbelew/nms_optimizer-web/issues/815)

## [8.6.6](https://github.com/jbelew/nms_optimizer-web/compare/v8.6.5...v8.6.6) (2026-10-24)


### Bug Fixes

* **images:** update exosuit asset images for improved quality ([aa717d0](https://github.com/jbelew/nms_optimizer-web/commit/aa717d0f730cb8aa7cf850ff9545140a8d2bfe29))

## [8.6.5](https://github.com/jbelew/nms_optimizer-web/compare/v8.6.4...v8.6.5) (2026-10-24)


### Bug Fixes

* **system:** guard dynamic imports during preload recovery and unwrap Logger.error ([#811](https://github.com/jbelew/nms_optimizer-web/issues/811)) ([2068931](https://github.com/jbelew/nms_optimizer-web/commit/2068931b5aa6473fdfea19fa89d77b339db6bf61))

## [8.6.4](https://github.com/jbelew/nms_optimizer-web/compare/v8.6.3...v8.6.4) (2026-10-24)


### Bug Fixes

* **analytics:** only abort in-flight ad-blocker probe and ignore AbortError ([#810](https://github.com/jbelew/nms_optimizer-web/issues/810)) ([038bdda](https://github.com/jbelew/nms_optimizer-web/commit/038bdda3733d3e2c0399f5667104f8c3c344d00c))

## [8.6.3](https://github.com/jbelew/nms_optimizer-web/compare/v8.6.2...v8.6.3) (2026-10-24)


### Bug Fixes

* **monitoring:** prevent BrowserApiErrors wrapper from reporting third-party errors ([#807](https://github.com/jbelew/nms_optimizer-web/issues/807)) ([6e82ded](https://github.com/jbelew/nms_optimizer-web/commit/6e82dedce2a55c40fdaca563763159ee56b808ba))
* **pwa:** detect Google WRS in isBot and warn on SW fallback errors ([#809](https://github.com/jbelew/nms_optimizer-web/issues/809)) ([a07a59f](https://github.com/jbelew/nms_optimizer-web/commit/a07a59fc82674ba76fa602b67bf28d45acc4a6ff))
* **system:** ignore masked cross-origin ErrorEvents in bootApp ([#808](https://github.com/jbelew/nms_optimizer-web/issues/808)) ([4bf49cb](https://github.com/jbelew/nms_optimizer-web/commit/4bf49cb1f5a90dc1d1b8e1757eb26a265e80c752))

## [8.6.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.6.1...v8.6.2) (2026-10-23)


### Bug Fixes

* **seo:** update head metadata in-place to prevent duplicate SSG tags ([d5c5edb](https://github.com/jbelew/nms_optimizer-web/commit/d5c5edbb88d6e1bf60a20d7d76276b2ae6978023))
* **styles:** adjust margin-top for mobile view and update text trimming behavior ([f6fda4a](https://github.com/jbelew/nms_optimizer-web/commit/f6fda4aef78c27bc8a162423949fe4b26aff3aed))

## [8.6.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.6.0...v8.6.1) (2026-10-23)


### Bug Fixes

* **seo:** restore title keyword, hreflang links, schema descriptions, and clean dialog URLs ([6db407e](https://github.com/jbelew/nms_optimizer-web/commit/6db407ed4e92d38203057407f5326dcf05483485))

# [8.6.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.5.3...v8.6.0) (2026-10-23)


### Features

* **analytics:** preserve inbound referrer and campaign telemetry ([23422a7](https://github.com/jbelew/nms_optimizer-web/commit/23422a765e6dbc58bc066bc2dbe474665922006e))

## [8.5.3](https://github.com/jbelew/nms_optimizer-web/compare/v8.5.2...v8.5.3) (2026-10-23)


### Bug Fixes

* **analytics:** standardize GA4 telemetry contract and enrich solve events ([e1be1b4](https://github.com/jbelew/nms_optimizer-web/commit/e1be1b49b1d72cd67eae5af7c4a8bbafd07f2301))

## [8.5.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.5.1...v8.5.2) (2026-10-23)


### Bug Fixes

* **system:** prevent React.lazy TypeError when vite:preloadError cancels failed dynamic import ([6d6bd85](https://github.com/jbelew/nms_optimizer-web/commit/6d6bd85292e3d4d7a47858eed4a0f1eef25392b1)), closes [#805](https://github.com/jbelew/nms_optimizer-web/issues/805)

## [8.5.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.5.0...v8.5.1) (2026-10-23)


### Bug Fixes

* **ci:** isolate Vite mode env resolution under Bun and verify production release bundle ([0891b2a](https://github.com/jbelew/nms_optimizer-web/commit/0891b2a90e9df6c28533539a09e4875dee669eb5))

# [8.5.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.4.6...v8.5.0) (2026-10-23)


### Bug Fixes

* **build:** emit Sentry as generic chunk-[hash].js and ensure Bun loads .env.production ([3b9a2b2](https://github.com/jbelew/nms_optimizer-web/commit/3b9a2b2e61c8488ac1f761076fb4a650a4a98da9))


### Features

* **monitoring:** defer Sentry initialization to IDLE and deduplicate error reporting ([2076ce2](https://github.com/jbelew/nms_optimizer-web/commit/2076ce2158d2e62c4ddda677f35d2a7cbc940f49))

## [8.4.6](https://github.com/jbelew/nms_optimizer-web/compare/v8.4.5...v8.4.6) (2026-10-22)


### Bug Fixes

* resolve CodeQL security alerts and refine module dialog headings ([bd80282](https://github.com/jbelew/nms_optimizer-web/commit/bd80282f6c7eda619451fb3f0058f3574d6a82e8)), closes [#45](https://github.com/jbelew/nms_optimizer-web/issues/45) [#44](https://github.com/jbelew/nms_optimizer-web/issues/44) [#42](https://github.com/jbelew/nms_optimizer-web/issues/42) [#43](https://github.com/jbelew/nms_optimizer-web/issues/43) [#41](https://github.com/jbelew/nms_optimizer-web/issues/41)

## [8.4.5](https://github.com/jbelew/nms_optimizer-web/compare/v8.4.4...v8.4.5) (2026-10-22)


### Bug Fixes

* **ci:** remove deleted scss import in Storybook and fix Lighthouse CI upload ([9547b91](https://github.com/jbelew/nms_optimizer-web/commit/9547b9136639c4843528ca8ec7d047dcad908b26))
* **welcome:** render instructions trigger as a link instead of a button ([f979957](https://github.com/jbelew/nms_optimizer-web/commit/f9799579129077cca027fdba588f79ebd519a2ae))

## [8.4.4](https://github.com/jbelew/nms_optimizer-web/compare/v8.4.3...v8.4.4) (2026-10-21)


### Performance Improvements

* convert CI screenshots and SEO/PWA image metadata to WebP ([5ab901e](https://github.com/jbelew/nms_optimizer-web/commit/5ab901e395b996feeab338e946bb807782bac5a2))

## [8.4.3](https://github.com/jbelew/nms_optimizer-web/compare/v8.4.2...v8.4.3) (2026-10-20)


### Performance Improvements

* **ui:** gate closed dialog keydown listener and align INP telemetry ([afa1246](https://github.com/jbelew/nms_optimizer-web/commit/afa1246f57fbdcaf360acb3f86b27a0751d5944d))

## [8.4.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.4.1...v8.4.2) (2026-10-19)


### Bug Fixes

* **docker:** copy patches directory before running bun install ([38712e4](https://github.com/jbelew/nms_optimizer-web/commit/38712e42dc2275209aaa9718ad168e7bf701fc23))

## [8.4.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.4.0...v8.4.1) (2026-10-19)


### Bug Fixes

* **markdown:** allow-same-origin and lazy loading on embedded iframes ([065d958](https://github.com/jbelew/nms_optimizer-web/commit/065d9580f576893d1e0ae50af7f4442fa8e67d3c))

# [8.4.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.3.0...v8.4.0) (2026-10-18)


### Bug Fixes

* **layout:** measure grid dimensions before paint to prevent desktop CLS ([eef86a6](https://github.com/jbelew/nms_optimizer-web/commit/eef86a64018c264716a5b64cff6289c2ad95484f))


### Features

* **optimization:** implement Solver Window types and calculation engine ([#799](https://github.com/jbelew/nms_optimizer-web/issues/799)) ([e5c357d](https://github.com/jbelew/nms_optimizer-web/commit/e5c357d2a5b145bad486d5bb105683da11985a12))
* **ui:** display real-time Solver Window indicator in Module Selection dialog ([#800](https://github.com/jbelew/nms_optimizer-web/issues/800)) ([4b8cc5b](https://github.com/jbelew/nms_optimizer-web/commit/4b8cc5b0f7e7f2a36e2dc1be431218571abc635b))
* **ui:** display required Solver Window dimensions in Optimization Alert dialog ([#801](https://github.com/jbelew/nms_optimizer-web/issues/801)) ([3fb1dd4](https://github.com/jbelew/nms_optimizer-web/commit/3fb1dd40fd0197fe0132c3da0942f864f5344640))


### Performance Improvements

* **optimize:** avoid re-rendering layout root on solver progress ticks ([438862d](https://github.com/jbelew/nms_optimizer-web/commit/438862d9a9fc0e95739e9799ad4162112e23d0f1))

# [8.3.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.9...v8.3.0) (2026-10-16)


### Bug Fixes

* **grid:** keep Reset Grid enabled when module selections differ from defaults ([3a899ba](https://github.com/jbelew/nms_optimizer-web/commit/3a899ba82f7fb9cbf231af8f915ac0dabd107198))


### Features

* **grid:** disable Reset Grid button in default layout and remove dead RecommendedBuild components ([448d835](https://github.com/jbelew/nms_optimizer-web/commit/448d835a13862be3840cdb731052171e7966199d))
* **i18n:** rename Reset Grid button label to Reset Build across all locales ([9485ef3](https://github.com/jbelew/nms_optimizer-web/commit/9485ef33aee6938558a7ca55c24c8afe16dd02ee))

## [8.2.9](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.8...v8.2.9) (2026-10-16)


### Bug Fixes

* **lighthouse:** return 404 for missing static assets and remove unused preconnect ([3c2acb6](https://github.com/jbelew/nms_optimizer-web/commit/3c2acb636d2e251b7ae397efd2a40d41f4453f62))

## [8.2.8](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.7...v8.2.8) (2026-10-16)


### Bug Fixes

* **lighthouse:** upgrade to v13.5.0, defer welcome dialog to idle, and fix label-in-name ([ffac45f](https://github.com/jbelew/nms_optimizer-web/commit/ffac45f71f33f26b108bbb451ae0f50479319cb5))
* **welcome:** avoid false-positive bot detection on Google Chrome brands ([59fd67c](https://github.com/jbelew/nms_optimizer-web/commit/59fd67c5a0d424d686b025070b8957b601e4d8b3))

## [8.2.7](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.6...v8.2.7) (2026-10-14)


### Performance Improvements

* **boot:** restore bot FCP/LCP paint visibility and defer JS API preload ([0240585](https://github.com/jbelew/nms_optimizer-web/commit/024058598e0888865b985cc886e4874d66597bf3))

## [8.2.6](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.5...v8.2.6) (2026-10-14)


### Bug Fixes

* **splash:** remove initial background-visible class from index.html to prevent background flash ([8ff99c7](https://github.com/jbelew/nms_optimizer-web/commit/8ff99c7b10f89277f656ee4b30c47fdd714db32b))

## [8.2.5](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.4...v8.2.5) (2026-10-14)


### Bug Fixes

* **pwa:** deduplicate precache, honor silent activation, and stamp sw release ([beb1e71](https://github.com/jbelew/nms_optimizer-web/commit/beb1e71e55f1a873fc47121f866ab8954f9d485d))


### Performance Improvements

* **build:** purge unused Radix responsive CSS, consolidate app CSS, and split dialog components ([eca28b4](https://github.com/jbelew/nms_optimizer-web/commit/eca28b437bb4ebd87f80fbd5c444af0d933a7d2a))
* **cache:** add immutable Cache-Control header for hashed workbox runtime ([96a7597](https://github.com/jbelew/nms_optimizer-web/commit/96a75970b5911d61ed21f491fbcc5df6fa07bacb))
* eliminate boot preload waterfall and reduce grid/dialog INP churn ([c491c66](https://github.com/jbelew/nms_optimizer-web/commit/c491c666279f37f01049fce82f5585d9452110e0))

## [8.2.4](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.3...v8.2.4) (2026-10-12)


### Performance Improvements

* **ui:** optimize mobile INP via deferred dialog mounts and atomic resets ([1cb4372](https://github.com/jbelew/nms_optimizer-web/commit/1cb4372e81ff955fbbc05028b6a0020edc8b211d))

## [8.2.3](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.2...v8.2.3) (2026-10-12)


### Bug Fixes

* **analytics:** add Google Analytics collect endpoint to ad-blocker probes ([2e8b579](https://github.com/jbelew/nms_optimizer-web/commit/2e8b5795a54b2a196aa6c33bea9015ebb02f1e27))

## [8.2.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.1...v8.2.2) (2026-10-12)


### Bug Fixes

* **analytics:** add 3s failsafe timeout to DOM ad-blocker probe ([e046e70](https://github.com/jbelew/nms_optimizer-web/commit/e046e708a23bbe71d3defe43d24315a5a30787ce))
* **analytics:** restore static Cloudflare beacon in index.html and remove runtime loader ([62c8854](https://github.com/jbelew/nms_optimizer-web/commit/62c8854eb569ff538633086abb7e5bc9d58afffe))

## [8.2.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.2.0...v8.2.1) (2026-10-12)


### Bug Fixes

* **images:** removed class upgrade icons from suppressor upgrade images ([b6a3c32](https://github.com/jbelew/nms_optimizer-web/commit/b6a3c328df1c6477bcce47f577847e81b3da88df))

# [8.2.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.1.0...v8.2.0) (2026-10-10)


### Bug Fixes

* **pwa:** prevent false-positive update loops and await service worker activation ([09098f5](https://github.com/jbelew/nms_optimizer-web/commit/09098f5f6d5eb2144bb47255ff14b79cc95f516f))
* **pwa:** transition to runtime caching and implement self-healing ([6f21e15](https://github.com/jbelew/nms_optimizer-web/commit/6f21e15cd300a079c2f92debd26bcf293a436318))


### Features

* **ui:** re-enable Corvette layout recommendation warning toast ([43b27dc](https://github.com/jbelew/nms_optimizer-web/commit/43b27dc068d8dfcefea982f567f06add50d7731f))

# [8.1.0](https://github.com/jbelew/nms_optimizer-web/compare/v8.0.4...v8.1.0) (2026-10-09)


### Features

* **pwa:** silently apply updates when idle and verify freshness on refresh ([2b242c3](https://github.com/jbelew/nms_optimizer-web/commit/2b242c3629270861d820c2953e0be8769d8cc6cf))

## [8.0.4](https://github.com/jbelew/nms_optimizer-web/compare/v8.0.3...v8.0.4) (2026-10-09)


### Bug Fixes

* **pwa:** capture beforeinstallprompt early to prevent missed install prompt ([2830376](https://github.com/jbelew/nms_optimizer-web/commit/283037657de3fe03431b16acd8bd370a8151bfd2))

## [8.0.3](https://github.com/jbelew/nms_optimizer-web/compare/v8.0.2...v8.0.3) (2026-10-09)


### Bug Fixes

* **analytics:** isolate telemetry loading from critical path and mock in e2e ([eca3bd4](https://github.com/jbelew/nms_optimizer-web/commit/eca3bd497a54f4a6f78034ad7f23d94693c4e65b))
* **analytics:** remove unused exports flagged by knip ([da13cfe](https://github.com/jbelew/nms_optimizer-web/commit/da13cfe3287668ec0658907cc64239dc2ed28493))
* **pwa:** address code review findings across PWA modules ([f53d838](https://github.com/jbelew/nms_optimizer-web/commit/f53d8384550d9de6765f4ca2e70875aab8e977ec))

## [8.0.2](https://github.com/jbelew/nms_optimizer-web/compare/v8.0.1...v8.0.2) (2026-10-06)


### Bug Fixes

* **images:** update Barrel Ionizer images in various formats ([f9d5eba](https://github.com/jbelew/nms_optimizer-web/commit/f9d5ebab7f8da70e53537d5a35e13e6b5d99fe5d))

## [8.0.1](https://github.com/jbelew/nms_optimizer-web/compare/v8.0.0...v8.0.1) (2026-10-06)


### Bug Fixes

* **tech-tree:** hide bonus status icon when solved bonus is zero ([62ce135](https://github.com/jbelew/nms_optimizer-web/commit/62ce135044e17fc7dba901aff560be0acb7ea7ea))

# [8.0.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.18.0...v8.0.0) (2026-09-25)


* feat!: major version bump for NMS Cosmos update ([33829dc](https://github.com/jbelew/nms_optimizer-web/commit/33829dc9e462527e418495d9e3a86f532c2f6fb1))
* feat!: support NMS Cosmos update and layout changes ([e99f716](https://github.com/jbelew/nms_optimizer-web/commit/e99f7169bb7a62db2a3804c9d21af26e4b2a5d57))


### BREAKING CHANGES

* support NMS Cosmos update and layout changes
* support NMS Cosmos update and layout changes

# [7.18.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.17.2...v7.18.0) (2026-09-25)


### Bug Fixes

* **grid:** remove aria-disabled from cells to fix e2e actionability ([0919433](https://github.com/jbelew/nms_optimizer-web/commit/0919433ff39052ae25cf0f16022d6fa8ab26ea4a))


### Features

* **grid:** implement roving tabindex and accessible cell labeling ([dc19dd4](https://github.com/jbelew/nms_optimizer-web/commit/dc19dd4619a621ba772d9aeafb4ea76426e1286d))

## [7.17.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.17.1...v7.17.2) (2026-09-23)


### Bug Fixes

* **moduleSelection:** update help text links ([a4d6cc7](https://github.com/jbelew/nms_optimizer-web/commit/a4d6cc7dc155a3a31dd55e7fdc1f063701be3843))

## [7.17.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.17.0...v7.17.1) (2026-09-23)


### Bug Fixes

* **grid:** prevent double-encoding of share url and localize module selection aria-labels ([2794ab1](https://github.com/jbelew/nms_optimizer-web/commit/2794ab1e1a037913c177eae3f2dbfe06580e752d))
* **test:** update optimization e2e selector to match localized dialog button ([629e96d](https://github.com/jbelew/nms_optimizer-web/commit/629e96d15359929b2ce2c9c861cc8d90515bb0f1))

# [7.17.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.16.2...v7.17.0) (2026-09-23)


### Features

* **tech-tree:** scroll tech tree to top on platform selection change ([6479afe](https://github.com/jbelew/nms_optimizer-web/commit/6479afe3fa76b18b05302fd87d2c75ffd5f7b8b9))

## [7.16.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.16.1...v7.16.2) (2026-09-23)


### Bug Fixes

* **a11y:** resolve ship selection i18n keys, label-in-name, and flag alt text ([96e4e03](https://github.com/jbelew/nms_optimizer-web/commit/96e4e03892191a1b6989e1186b99c0bb787eccb9))


### Performance Improvements

* **navigation:** enable client-side platform switching via react-router ([bf8902e](https://github.com/jbelew/nms_optimizer-web/commit/bf8902ee2437c47ca5afaf5c14ab5b66c17f3201))

## [7.16.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.16.0...v7.16.1) (2026-09-22)


### Bug Fixes

* **ci:** bypass pre-push hooks on screenshots and hermetize sync tests ([d252ade](https://github.com/jbelew/nms_optimizer-web/commit/d252adeb00e9c5d40890ecf20ced46a041301049))
* **security:** resolve CodeQL shell command injection alert ([90aa177](https://github.com/jbelew/nms_optimizer-web/commit/90aa177d45e935ed9ece853e1e744cc9abcb0393)), closes [#40](https://github.com/jbelew/nms_optimizer-web/issues/40)

# [7.16.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.15.3...v7.16.0) (2026-09-22)


### Features

* **tooling:** add early remote sync check to pre-push hook ([06c223f](https://github.com/jbelew/nms_optimizer-web/commit/06c223f84c30e27bc36754c99d234ef03e26d902))

## [7.15.3](https://github.com/jbelew/nms_optimizer-web/compare/v7.15.2...v7.15.3) (2026-09-22)


### Performance Improvements

* **testing:** migrate vitest to happy-dom and reorder pre-push hooks ([6e7e4a4](https://github.com/jbelew/nms_optimizer-web/commit/6e7e4a47c067953a28c653a8a5d783ec173454fb))

## [7.15.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.15.1...v7.15.2) (2026-09-22)


### Performance Improvements

* **tooling:** gate visualizer, de-duplicate oxlint, and optimize test targeting ([1cfe5b2](https://github.com/jbelew/nms_optimizer-web/commit/1cfe5b2b28a7eecffd7c1f54e99ce2fec365486e))

## [7.15.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.15.0...v7.15.1) (2026-09-22)


### Performance Improvements

* **git-hooks:** optimize pre-commit speed with related tests and tiered pre-push barrier ([5846459](https://github.com/jbelew/nms_optimizer-web/commit/5846459187f7e2e307d7f338268ccad1ffd7da57))

# [7.15.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.14.1...v7.15.0) (2026-09-22)


### Features

* **pwa:** add manifest shortcuts, native display options, and optimize precache ([53f8bca](https://github.com/jbelew/nms_optimizer-web/commit/53f8bca5853dfc7e5e97da288671565a3c9c510a))

## [7.14.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.14.0...v7.14.1) (2026-09-22)


### Performance Improvements

* **pwa:** enable navigation preload to optimize TTFB ([7552765](https://github.com/jbelew/nms_optimizer-web/commit/755276545386913524b22fed24636b4e67bde83b))

# [7.14.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.13.0...v7.14.0) (2026-09-22)


### Bug Fixes

* **tech-tree:** restore TechTreeSection styles to resolve iOS scrolling artifacts ([cda165b](https://github.com/jbelew/nms_optimizer-web/commit/cda165b52a38e6d3508f7f430e8dc34e3a3867f1))
* **ui:** scope button drop-shadow to desktop viewports to prevent iOS scrolling flicker ([f2c8e66](https://github.com/jbelew/nms_optimizer-web/commit/f2c8e664d733ff80b9c71101e6a525d9e13a8987))


### Features

* **tech-tree:** add pinned recommended builds card across all viewports ([49406ea](https://github.com/jbelew/nms_optimizer-web/commit/49406eaf4eeca397c6bb9134803fe02fc89b8178))

# [7.13.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.12.0...v7.13.0) (2026-09-21)


### Features

* **tech:** added astronaut figurine ([cccb0fb](https://github.com/jbelew/nms_optimizer-web/commit/cccb0fb744ea9daed6bfd5cfa7adeaaf838890b8))

# [7.12.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.11.1...v7.12.0) (2026-09-20)


### Bug Fixes

* **layout:** ensure space between base and entering animation class names ([34d646b](https://github.com/jbelew/nms_optimizer-web/commit/34d646be12c00312e459cdb93f20d2c24ca8f0a1))
* **tooling:** resolve python import path and entrypoint errors in ralph runner ([419edfb](https://github.com/jbelew/nms_optimizer-web/commit/419edfb7e5abf7f2f4c64f3e17be277ab261627a))


### Features

* **history:** push browser history entry when performing session reset on shared grid ([#773](https://github.com/jbelew/nms_optimizer-web/issues/773)) ([7bd2215](https://github.com/jbelew/nms_optimizer-web/commit/7bd2215cf00725ba3e0ceee20f636ca0907b8469))
* **history:** restore reset state on forward navigation to gridless URL ([#774](https://github.com/jbelew/nms_optimizer-web/issues/774)) ([c7a9eac](https://github.com/jbelew/nms_optimizer-web/commit/c7a9eac1a4e7b92b0d2e849fc35f060cb88313d1))
* **layout:** refine shared build presentation and tech tree enter animation ([a541960](https://github.com/jbelew/nms_optimizer-web/commit/a541960b93c321c74b0dd924a585215f14cc32c3))

## [7.11.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.11.0...v7.11.1) (2026-09-20)


### Bug Fixes

* **ui:** adjust header spacing and spinner positioning, update tests ([af2c64e](https://github.com/jbelew/nms_optimizer-web/commit/af2c64e7a8e840a680ead31978da48d8d0118428))

# [7.11.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.10.2...v7.11.0) (2026-09-19)


### Bug Fixes

* **security:** resolve CodeQL alerts and enable Sentry for production ([7735a65](https://github.com/jbelew/nms_optimizer-web/commit/7735a658e13e4c1b6450d274a5b82ec67edff1c4)), closes [#38](https://github.com/jbelew/nms_optimizer-web/issues/38) [#39](https://github.com/jbelew/nms_optimizer-web/issues/39) [#37](https://github.com/jbelew/nms_optimizer-web/issues/37)


### Features

* **tooling:** add early commitlint validation in pre-commit hook ([cb8a562](https://github.com/jbelew/nms_optimizer-web/commit/cb8a5621d52bdedb203b45f39f048666db7082c1))


### Performance Improvements

* **buttons:** enforce global SVG icon pointer-event delegation across interactive controls ([#767](https://github.com/jbelew/nms_optimizer-web/issues/767)) ([ebda2b9](https://github.com/jbelew/nms_optimizer-web/commit/ebda2b90bfa9faf71ec59b3253b428762767da12))
* decouple Reset Grid and Technology Category solve interactions from... ([#769](https://github.com/jbelew/nms_optimizer-web/issues/769)) ([bbce37c](https://github.com/jbelew/nms_optimizer-web/commit/bbce37c87fade9cb573911531c7d971902d43090))
* **hooks:** track async solve transition and handle errors in hooks ([ea4a85e](https://github.com/jbelew/nms_optimizer-web/commit/ea4a85e3ded6ed5d6d2d618c34ce224ddc257c71))
* implement post-paint animation frame scheduling for programmatic scrolling ([#768](https://github.com/jbelew/nms_optimizer-web/issues/768)) ([98dabc4](https://github.com/jbelew/nms_optimizer-web/commit/98dabc4eb311679c25fd6312ada7f510c7fe6c75))

## [7.10.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.10.1...v7.10.2) (2026-09-17)


### Bug Fixes

* **perf:** preserve metric ID in event label during INP attribution reporting ([#760](https://github.com/jbelew/nms_optimizer-web/issues/760)) ([1f55565](https://github.com/jbelew/nms_optimizer-web/commit/1f5556571acde808c57aa033d4464610a7722fef))

## [7.10.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.10.0...v7.10.1) (2026-09-15)


### Bug Fixes

* **routing:** preserve active dialog state and metadata on metric sub-routes ([2c49e0a](https://github.com/jbelew/nms_optimizer-web/commit/2c49e0ab1e909984f857a6275080c718b140214e))

# [7.10.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.9.1...v7.10.0) (2026-09-15)


### Features

* **analytics:** add fallback target for unmounted INP interaction elements ([b7b95c2](https://github.com/jbelew/nms_optimizer-web/commit/b7b95c2a0179b98738af38a5ed882a34dc3db258))

## [7.9.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.9.0...v7.9.1) (2026-09-15)


### Bug Fixes

* **perf:** preserve total baseline counts in INP report query ([e9c0c29](https://github.com/jbelew/nms_optimizer-web/commit/e9c0c290feb9d52aa975af68913de9ae9d9c5e91))

# [7.9.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.8.2...v7.9.0) (2026-09-15)


### Features

* **perf:** add CLI report script to query GA4 INP telemetry ([d456ce4](https://github.com/jbelew/nms_optimizer-web/commit/d456ce49e135c442c8ec0fa35a8e86a624ff6314))

## [7.8.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.8.1...v7.8.2) (2026-09-15)


### Performance Improvements

* **grid:** defer cell interactions via transition and track INP attribution ([b6ea379](https://github.com/jbelew/nms_optimizer-web/commit/b6ea3791ded6cbafc02c1eb7a0626f5305f89b35))

## [7.8.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.8.0...v7.8.1) (2026-09-14)


### Bug Fixes

* **seo:** pull sitemap image titles dynamically from getPageMetadata ([574d3e9](https://github.com/jbelew/nms_optimizer-web/commit/574d3e9a19cedab10cc157e6d29a35bc597569ae))

# [7.8.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.7.4...v7.8.0) (2026-09-14)


### Features

* **seo:** establish deep page metadata module with tracer-bullet route ([#753](https://github.com/jbelew/nms_optimizer-web/issues/753)) ([bf2fccf](https://github.com/jbelew/nms_optimizer-web/commit/bf2fccf7fc295be7c8b1364f8d95119804254832))
* **seo:** migrate all content and dialog routes to naked topics and deep metadata ([#754](https://github.com/jbelew/nms_optimizer-web/issues/754)) ([fbbcc7d](https://github.com/jbelew/nms_optimizer-web/commit/fbbcc7dbf4c146d2072fce0a4f3cd70903e53958))
* **seo:** unify 404, fatal error, and static fallback metadata behind deep seam ([#755](https://github.com/jbelew/nms_optimizer-web/issues/755)) ([a5ced2b](https://github.com/jbelew/nms_optimizer-web/commit/a5ced2b9ba8747637e76b3a261ccb1750c900bb5))
* **ui:** added Tractor Beam images ([835e908](https://github.com/jbelew/nms_optimizer-web/commit/835e90816d8aed0e4c7443829cd23cd645a01612))

## [7.7.4](https://github.com/jbelew/nms_optimizer-web/compare/v7.7.3...v7.7.4) (2026-09-08)


### Bug Fixes

* **seo:** front-load page titles and isolate landmark headings in SSG ([0d83430](https://github.com/jbelew/nms_optimizer-web/commit/0d8343098ab553320f35813d104c6a718282dea4))

## [7.7.3](https://github.com/jbelew/nms_optimizer-web/compare/v7.7.2...v7.7.3) (2026-09-04)


### Performance Improvements

* **ui:** optimize INP with grid cell containment and non-modal dropdowns ([a6a5824](https://github.com/jbelew/nms_optimizer-web/commit/a6a5824fe7a9f768782dbebca7cb20e7c9036461))

## [7.7.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.7.1...v7.7.2) (2026-09-03)


### Bug Fixes

* **H2Renderer:** simplify return structure by removing unnecessary separator ([dd7a035](https://github.com/jbelew/nms_optimizer-web/commit/dd7a0351bd4b3d012b78682b824f39e8072050d1))

## [7.7.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.7.0...v7.7.1) (2026-09-03)


### Bug Fixes

* **screenshot:** preserve populated grid in tablet and mobile screenshots ([adc7cbb](https://github.com/jbelew/nms_optimizer-web/commit/adc7cbbdb7ae969b98aeebc4168054e24a2c15bb))

# [7.7.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.6.1...v7.7.0) (2026-09-03)


### Bug Fixes

* **screenshot:** wait for tech tree to finish loading before capture ([f5a6b19](https://github.com/jbelew/nms_optimizer-web/commit/f5a6b1900554058b82eb3380bfad6a58f58b6c01))


### Features

* **seo:** add git-backed sitemap timestamps, image sitemap, and HSTS ([51a0a7d](https://github.com/jbelew/nms_optimizer-web/commit/51a0a7d501dee7f2ec744ab1b519ea58d8219703))

## [7.6.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.6.0...v7.6.1) (2026-09-03)


### Bug Fixes

* **seo:** resolve structured data, meta descriptions, open graph, and crawler issues ([7021b55](https://github.com/jbelew/nms_optimizer-web/commit/7021b5575989c4f0f593b21416ebc62d9e17106a))

# [7.6.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.5.2...v7.6.0) (2026-09-02)


### Bug Fixes

* **core:** delegate bootstrap root resolution and wrap fatal error fallback in main ([#738](https://github.com/jbelew/nms_optimizer-web/issues/738)) ([1be7214](https://github.com/jbelew/nms_optimizer-web/commit/1be7214ab17ea743dca54f2860e72ba38c165710))
* **core:** unify fatal lifecycle error handling and align jsdoc standards ([#738](https://github.com/jbelew/nms_optimizer-web/issues/738)) ([bffd467](https://github.com/jbelew/nms_optimizer-web/commit/bffd467c95e88a4e7c4c518a01fdf7184cefc41d))
* **grid:** fix JSDoc links in gridTypes ([#732](https://github.com/jbelew/nms_optimizer-web/issues/732)) ([1a78644](https://github.com/jbelew/nms_optimizer-web/commit/1a786440cec9074fb6bc90b4215e6f869a63d57e))
* **session:** reset counters on grid reset ([cf92afb](https://github.com/jbelew/nms_optimizer-web/commit/cf92afbd1fa91e1c7f0f89ed1783a48afe3d6ed2))
* **test:** rename baseMockMockGridStoreState [#733](https://github.com/jbelew/nms_optimizer-web/issues/733) ([e21ad03](https://github.com/jbelew/nms_optimizer-web/commit/e21ad0317157f4736a19d335f4a2d662c60a0ad8))


### Features

* **core:** add llms.txt for NMS Optimizer documentation and caching headers ([95e0c60](https://github.com/jbelew/nms_optimizer-web/commit/95e0c60c1c63021bbb3364de5fd6c13e5accce47))
* **core:** deferred background service registry and idle pipeline ([#740](https://github.com/jbelew/nms_optimizer-web/issues/740)) ([321b433](https://github.com/jbelew/nms_optimizer-web/commit/321b4331cfff32a4a2aa3fac551be83a88c37132))
* **core:** end-to-end boot pipeline and lifecycle coordinator ([#739](https://github.com/jbelew/nms_optimizer-web/issues/739)) ([2186605](https://github.com/jbelew/nms_optimizer-web/commit/218660553ce50767f77f2cca1b9937d447163a8f))
* **grid:** consolidate store validations ([1b054de](https://github.com/jbelew/nms_optimizer-web/commit/1b054de528b7c1cb4fca7dcb14b3255a2bff80a9))
* **grid:** migrate cell hook to thin DOM adapter ([e0bc695](https://github.com/jbelew/nms_optimizer-web/commit/e0bc695ca3efa4794dab1eff5ae019efa65ebf69))
* **tech:** implement validation rules engine ([#735](https://github.com/jbelew/nms_optimizer-web/issues/735)) ([f099902](https://github.com/jbelew/nms_optimizer-web/commit/f0999029cc38c812e1ab56aae906cc4f0788681d))
* **tech:** integrate rules engine ([#736](https://github.com/jbelew/nms_optimizer-web/issues/736)) ([b0f6bec](https://github.com/jbelew/nms_optimizer-web/commit/b0f6becc4a2740bd977d1eda439ab50cf3b72acb))

## [7.5.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.5.1...v7.5.2) (2026-08-12)

### Bug Fixes

- **grid:** allow disabling supercharged slots under superchargedFixed constraint ([#657](https://github.com/jbelew/nms_optimizer-web/issues/657)) ([d137345](https://github.com/jbelew/nms_optimizer-web/commit/d137345ddafd9f12bf04f04c3aa6e6cda4daa9fc))

## [7.5.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.5.0...v7.5.1) (2026-08-07)

### Bug Fixes

- **docs:** update screenshot link in README.md to desktop version ([1579631](https://github.com/jbelew/nms_optimizer-web/commit/1579631fc016e224661abeecd037f0f6ae108c89))
- **fireworks:** increase lower bound duration and extend keyframe opacity fade window ([5af5949](https://github.com/jbelew/nms_optimizer-web/commit/5af5949a97cebe96a3414eb522ff1b780f4dd3e5))
- **fireworks:** resolve animation timing and jumping issues ([9462933](https://github.com/jbelew/nms_optimizer-web/commit/9462933316311d515123f26943dd9af19f07f60b))
- **ui:** add space before cursor-pointer class in TechTreeRowActions ([7cd030b](https://github.com/jbelew/nms_optimizer-web/commit/7cd030b796929b576e25a10edcecd9e36c9ca689))

# [7.5.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.4.3...v7.5.0) (2026-08-07)

### Features

- **ui:** add animated background fireworks for NMS 10th anniversary ([f4dc938](https://github.com/jbelew/nms_optimizer-web/commit/f4dc938bc4a017cc44e4bd55b9a1edd08640ff7e))
- **ui:** allow fireworks animation on anniversary range every year ([922b57a](https://github.com/jbelew/nms_optimizer-web/commit/922b57a9284e0d2516cbf300dcd44449dc328296))
- **ui:** disable background fireworks in accessibility mode ([a25b5df](https://github.com/jbelew/nms_optimizer-web/commit/a25b5df6d62fc7346afafeb22d3bf426f228b2bf))

## [7.4.3](https://github.com/jbelew/nms_optimizer-web/compare/v7.4.2...v7.4.3) (2026-08-07)

### Bug Fixes

- **security:** resolve CodeQL scanning alerts for format strings, unused vars, and types ([c9fd93e](https://github.com/jbelew/nms_optimizer-web/commit/c9fd93e4d1298e67c8a76653406fd3b4303642af))

## [7.4.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.4.1...v7.4.2) (2026-07-12)

### Bug Fixes

- **es-translation:** correct capitalization and phrasing in Spanish localization ([618f1bc](https://github.com/jbelew/nms_optimizer-web/commit/618f1bc99c6a6d62df0ce8a824058485bc291393))

## [7.4.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.4.0...v7.4.1) (2026-06-19)

### Bug Fixes

- **ssg:** align markdown hydration selectors and cleanup sequence ([3f7b762](https://github.com/jbelew/nms_optimizer-web/commit/3f7b762cdab432b01e586b8dc2e93abd39432a3e))

# [7.4.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.9...v7.4.0) (2026-06-12)

### Features

- **resilience:** handle fatal boot errors and filter sentry warnings ([7961c6c](https://github.com/jbelew/nms_optimizer-web/commit/7961c6c7abcc1cf2185d86cbc07fe82973867acd))

## [7.3.9](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.8...v7.3.9) (2026-06-05)

### Bug Fixes

- **i18n:** standardize appName to "NMS Optimizer" across all translations ([230df87](https://github.com/jbelew/nms_optimizer-web/commit/230df876de40186f745c50918ec967e3cfcb8576))

## [7.3.8](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.7...v7.3.8) (2026-06-05)

### Bug Fixes

- **seo:** resolve duplicate JSON-LD scripts and legacy tech deserialization warnings ([17b66fa](https://github.com/jbelew/nms_optimizer-web/commit/17b66fa8f5d8f6c8f25320efd3c3d1c216af0f70))

## [7.3.7](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.6...v7.3.7) (2026-05-22)

### Bug Fixes

- correct appName translation in multiple languages ([44f6ffb](https://github.com/jbelew/nms_optimizer-web/commit/44f6ffb61bfc95d50797cb7d404f65d6696cd359))

## [7.3.6](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.5...v7.3.6) (2026-05-22)

### Bug Fixes

- add GitHub stars rating pill to footer and optimize support prompt across multiple languages ([6d8c28a](https://github.com/jbelew/nms_optimizer-web/commit/6d8c28ab90c801637f9eb7f9024b48d2788e6da6))

## [7.3.5](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.4...v7.3.5) (2026-05-21)

### Bug Fixes

- **performance:** optimize INP by memoizing components and improving context handling ([a7055bc](https://github.com/jbelew/nms_optimizer-web/commit/a7055bc4b762b7d0342421fd5f460f354340daa8))

## [7.3.4](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.3...v7.3.4) (2026-05-20)

### Bug Fixes

- ensure switchPlatform resets result in gridStore ([e07ff8b](https://github.com/jbelew/nms_optimizer-web/commit/e07ff8baaf3023d42632460fb5e832672451eb21))
- **mobile:** resolve broken load and save build buttons in mobile toolbar ([baef95f](https://github.com/jbelew/nms_optimizer-web/commit/baef95fb9131049c0b47655e128140bd79839d75))
- remove useDeferredValue to restore suspense when switching ship types ([9783744](https://github.com/jbelew/nms_optimizer-web/commit/97837446b7be4eef9f80b962b0e33701f919a88d))
- replace scientific-notation rounding in computeBonusStatus ([290018c](https://github.com/jbelew/nms_optimizer-web/commit/290018c1037630c13921202ad429f71150b050b0))
- resolve knip issues in Storybook and UI store ([2cbaea0](https://github.com/jbelew/nms_optimizer-web/commit/2cbaea00aefea4a4ee2900f000fd87153b9c1fe9))
- **styles:** update background handling for mobile responsiveness and accessibility ([2cdc6af](https://github.com/jbelew/nms_optimizer-web/commit/2cdc6affa81adf969782e04265e1929ae89b79bc))
- **styles:** update mobile background color for improved visibility ([857ea6a](https://github.com/jbelew/nms_optimizer-web/commit/857ea6a2d3223cd258e0e1ddd7ea84845d3900ce))
- **sync:** resolve shipType URL synchronization infinite loop and Storybook/Knip warnings ([c57d7f6](https://github.com/jbelew/nms_optimizer-web/commit/c57d7f65217688fcf20f2e2eb45dd607274c0c3d))
- **ui:** resolve Storybook test failures and implement dynamic tech tree layout ([08a387c](https://github.com/jbelew/nms_optimizer-web/commit/08a387c02f218361f371bbf86c84e92f8fe65cbe))

### Performance Improvements

- convert useOptimizeStore to per-field selectors ([f241c5c](https://github.com/jbelew/nms_optimizer-web/commit/f241c5c0c0744b2611d9566062f10d97a897a76d))
- **react:** implement react compiler best practices and secure i18n blocks ([93d88c0](https://github.com/jbelew/nms_optimizer-web/commit/93d88c07de5b475f6b48e0af5637fbe2cc5dfc37))

## [7.3.3](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.2...v7.3.3) (2026-05-18)

### Performance Improvements

- **bundle:** lazy-load shared module selection dialog and reduce critical TBT ([6826775](https://github.com/jbelew/nms_optimizer-web/commit/682677546f644ff5268827d2bb823c35e2b6962c))

## [7.3.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.1...v7.3.2) (2026-05-18)

### Bug Fixes

- **perf:** resolve ResizeObserver error and clean up MainAppLayout suspense ([63b9a4d](https://github.com/jbelew/nms_optimizer-web/commit/63b9a4d36765b8acf33bc6efeb68c14dcf0d5f57))

### Performance Improvements

- **ui:** wrap expensive grid state updates in startTransition to improve INP ([fdfef43](https://github.com/jbelew/nms_optimizer-web/commit/fdfef430d8c22a0c07496254a4eb0d89ab891f22))

## [7.3.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.3.0...v7.3.1) (2026-05-16)

### Performance Improvements

- massive TBT reduction by lazy loading main content and fixing test flakiness ([2ce23f0](https://github.com/jbelew/nms_optimizer-web/commit/2ce23f0daf5831353f96e5e72d76928058b680f1))
- massive TBT reduction by lazy loading main content and fixing test flakiness ([94535a9](https://github.com/jbelew/nms_optimizer-web/commit/94535a9bb6ec122cf613e121c8507fce4dc88bb2))
- move Sentry out of critical bootstrap path and fix SSG fallback visibility ([f56be7c](https://github.com/jbelew/nms_optimizer-web/commit/f56be7c11228bfa7bc0192e88d5e2e14579df08c))
- move Sentry out of critical bootstrap path and fix SSG fallback visibility ([47fbf28](https://github.com/jbelew/nms_optimizer-web/commit/47fbf2807d94c45f30297d7a21d666761cd14018))
- optimize assets and bootstrap while restoring stable UI flow ([522705d](https://github.com/jbelew/nms_optimizer-web/commit/522705de51d8e028b89b2f2c0401508cfc06882c))
- optimize assets and bootstrap while restoring stable UI flow ([c5ffdb6](https://github.com/jbelew/nms_optimizer-web/commit/c5ffdb62faf7ed594ae6a19fe4e6ab7568954af4))
- optimize SSG fallback images with WebP, lazy loading, and async decoding ([9722820](https://github.com/jbelew/nms_optimizer-web/commit/9722820d3f63b661de30134510ad75e52cd62d38))
- optimize SSG fallback images with WebP, lazy loading, and async decoding ([4135f82](https://github.com/jbelew/nms_optimizer-web/commit/4135f82fbed326f552a417d9877da5ae8c2eeb33))
- resize SSG fallback screenshot to 768x528 and optimize ([44099d4](https://github.com/jbelew/nms_optimizer-web/commit/44099d4717cc6a6c293c57f05735d1fb23c2e0c4))
- resize SSG fallback screenshot to 768x528 and optimize ([f176740](https://github.com/jbelew/nms_optimizer-web/commit/f176740116a878a284773bdf08ca7c1c055977f8))
- resolve ineffective dynamic imports by reverting to static store imports ([2d3eacc](https://github.com/jbelew/nms_optimizer-web/commit/2d3eacc905a40e54d6841f48eaee7be7a59337a0))
- resolve ineffective dynamic imports by reverting to static store imports ([3a0a838](https://github.com/jbelew/nms_optimizer-web/commit/3a0a83826d1303a0bab79d98d4b2b7d8f38a270c))
- restore bfcache by replacing 'no-store' with 'no-cache' in headers and fetch calls ([62a585c](https://github.com/jbelew/nms_optimizer-web/commit/62a585cab10290f9a836dedb04f1172d746a307b))
- restore bfcache by replacing 'no-store' with 'no-cache' in headers and fetch calls ([4430f42](https://github.com/jbelew/nms_optimizer-web/commit/4430f421d00422c96c3e5de94ee5e2d5a1f59162))

# [7.3.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.9...v7.3.0) (2026-05-16)

### Bug Fixes

- **e2e:** restore test trigger hook in index.html and update knip ignores ([f8da451](https://github.com/jbelew/nms_optimizer-web/commit/f8da451940f1e066e46718e0ef7fe81bad8b1f1e))
- optimize Cloudflare Insights loading with resource hints ([37f053c](https://github.com/jbelew/nms_optimizer-web/commit/37f053cae61d3177c105118e0a11d99bc1224e04))
- resolve SEO issues, URL inconsistencies, and template redundancies ([108305e](https://github.com/jbelew/nms_optimizer-web/commit/108305eb6b4f34ce0218090675a549afb957bb61))
- restore SSG formatting and clean up unused variables ([94878e1](https://github.com/jbelew/nms_optimizer-web/commit/94878e104aa34baf17045c7cab4c7fffcde2f39e))
- **test:** update SSG unit tests to match new DOM structure and function signatures ([e58eac7](https://github.com/jbelew/nms_optimizer-web/commit/e58eac77aced8ec9786736b0d1987bb66e46f4b4))

### Features

- finalized index.html cleanup and SSG script optimizations ([2cb3e79](https://github.com/jbelew/nms_optimizer-web/commit/2cb3e79594085733143c54f9693e21719f6e24fb))
- improve SEO by moving SSG content out of noscript and removing duplicate H1 ([405e203](https://github.com/jbelew/nms_optimizer-web/commit/405e203c515adab317dea77814ff57afc33a7d28))
- simplify source index.html and confirm redundancy ([3a35ac1](https://github.com/jbelew/nms_optimizer-web/commit/3a35ac11aa8c0da23bf1ffb168b6411cc9756717))
- simplify source index.html by removing redundant SSG content ([1d57a9f](https://github.com/jbelew/nms_optimizer-web/commit/1d57a9f40851aa925361b2c49b1f6c4abcd490e4))

## [7.2.9](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.8...v7.2.9) (2026-05-16)

### Bug Fixes

- **ci:** ensure Bun is available in all deployment and validation steps ([0942dd3](https://github.com/jbelew/nms_optimizer-web/commit/0942dd3df80e936c554f923495d6767cd175c4ee))
- **grid:** resolve race condition when loading .nms builds by ensuring derived state is recomputed ([4a69179](https://github.com/jbelew/nms_optimizer-web/commit/4a691790b8b13de21617a810048750ed6752015e))

### Performance Improvements

- integrate tsgo for 5x faster typechecking ([cb82d53](https://github.com/jbelew/nms_optimizer-web/commit/cb82d5396d286b61a3ea219dde0f67ec1b146bd7))
- move ESLint ignores to top and strictly narrow authored scope ([7099d07](https://github.com/jbelew/nms_optimizer-web/commit/7099d07d89600d17353ef59e939dac723eca8bad))
- update build script to use tsgo -b ([36f33cb](https://github.com/jbelew/nms_optimizer-web/commit/36f33cb5ffe3d1ea5d86afed2a9499ca252b661f))

## [7.2.8](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.7...v7.2.8) (2026-05-10)

### Bug Fixes

- improve SPA chunk recovery logic, disable caching for shell responses, and refine bot detection criteria ([5da7a2d](https://github.com/jbelew/nms_optimizer-web/commit/5da7a2d73c4c6de6f8c3cd2e62f29157fd68fdc1))

## [7.2.7](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.6...v7.2.7) (2026-05-10)

### Bug Fixes

- strengthen cache headers and implement forced service worker/cache cleanup to resolve stale deployment issues ([5c3baed](https://github.com/jbelew/nms_optimizer-web/commit/5c3baed0856db4ab60b3bff2036a1dc67172b35b))

## [7.2.6](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.5...v7.2.6) (2026-05-10)

### Bug Fixes

- enforce strict cache busting for SPA shell and update performance chart success threshold to 20ms ([19543d6](https://github.com/jbelew/nms_optimizer-web/commit/19543d67f8c089fc59cdf6785a86a9a0a4ae3a99))

## [7.2.5](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.4...v7.2.5) (2026-05-09)

### Bug Fixes

- preserve query parameters for cache busting and expand stale chunk detection to include standard script import errors ([5bf7e2f](https://github.com/jbelew/nms_optimizer-web/commit/5bf7e2f4d8e9178773e43f53797c24679bb0d578))

## [7.2.4](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.3...v7.2.4) (2026-05-07)

### Bug Fixes

- enhance SEO with dynamic Open Graph locale tags, improved BreadcrumbList logic, and SPA crawl-blocking via meta tags and sitemap filtering. ([67c25c1](https://github.com/jbelew/nms_optimizer-web/commit/67c25c16372d7a35053c53eadc4066298e94cb58))

## [7.2.3](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.2...v7.2.3) (2026-05-06)

### Bug Fixes

- implement English fallback for missing localized markdown and add performance route to BASE_KNOWN_PATHS ([215e5e1](https://github.com/jbelew/nms_optimizer-web/commit/215e5e1f8daa6e3515efd4af3930b3e0f913e360))
- implement localized JSON-LD schema generation and header SSG injection with improved metadata and tests. ([b59ddec](https://github.com/jbelew/nms_optimizer-web/commit/b59ddec789d690c929cb1f03ef41f29d83c68bd2))

## [7.2.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.1...v7.2.2) (2026-05-06)

### Bug Fixes

- consolidate platform initialization logic and add regression test to prevent grid persistence race conditions ([a95f0d1](https://github.com/jbelew/nms_optimizer-web/commit/a95f0d1f69a799c553e7c5d6265d7d91ed739303))

## [7.2.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.2.0...v7.2.1) (2026-05-06)

### Performance Improvements

- optimize INP by replacing O(N) store selectors with precomputed primitives, memoizing component derivations, and deferring analytics tasks. ([338ee9e](https://github.com/jbelew/nms_optimizer-web/commit/338ee9e58ff3cbdd2177a840b8dcb412e07c0f67))

# [7.2.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.1.1...v7.2.0) (2026-05-04)

### Bug Fixes

- **performance:** correctly handle telemetry gaps in summary trend calculation ([8d6ed45](https://github.com/jbelew/nms_optimizer-web/commit/8d6ed45f4e2f42a0ac7eaa506aadad30d3bfb866))
- **performance:** ensure consistent date-only x-axis labels across all ranges ([28927f7](https://github.com/jbelew/nms_optimizer-web/commit/28927f7d921eb764218721676dc7fc832feec1a3))

### Features

- **performance:** decouple summary cards from chart sampling and verify UI stability ([5dc0ba1](https://github.com/jbelew/nms_optimizer-web/commit/5dc0ba15c74157b295aa8254f9d8d2c5cc96219e))

## [7.1.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.1.0...v7.1.1) (2026-05-04)

### Bug Fixes

- force numeric timestamp conversion, correctly handle zero values, and validate totalWeight before calculating performance trends ([2f9c321](https://github.com/jbelew/nms_optimizer-web/commit/2f9c321c7a9a56cb003a407fd642a6808fe4fa6f))

# [7.1.0](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.8...v7.1.0) (2026-05-04)

### Features

- **performance:** add version-based trend visualization in detail view ([0ee49c2](https://github.com/jbelew/nms_optimizer-web/commit/0ee49c2dc96bf1dbc1206d93632057c8d70cf33d))
- **performance:** align chart tooltips with SMA trend lines and cleanup dead code ([d5fa0e9](https://github.com/jbelew/nms_optimizer-web/commit/d5fa0e9f5ebd0bcf7ebbd157f2646c03ec6badc3))
- **performance:** standardize dashboard layout and optimize transitions ([34ce81f](https://github.com/jbelew/nms_optimizer-web/commit/34ce81f3379f14733445960a335cba2efaa6e2a5))

## [7.0.8](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.7...v7.0.8) (2026-05-03)

### Bug Fixes

- update performance trend logic to use formatted values and composite scores for UI consistency and add tests ([b9c2772](https://github.com/jbelew/nms_optimizer-web/commit/b9c277259d6e88aca4fd38691356c37b6b8005c9))

## [7.0.7](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.6...v7.0.7) (2026-05-02)

### Bug Fixes

- finalize performance dashboard design with unified hierarchical styling and optimized deep-linking ([8922e1b](https://github.com/jbelew/nms_optimizer-web/commit/8922e1b4f70a132c8d4ab3905df93c0f8ff01646))

## [7.0.6](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.5...v7.0.6) (2026-05-02)

### Bug Fixes

- update overall performance chart threshold band to yellow and fix lint errors ([5ea1796](https://github.com/jbelew/nms_optimizer-web/commit/5ea1796f47bf0dad7b2585f8af91ae37c4380bd5))

## [7.0.5](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.4...v7.0.5) (2026-05-02)

### Bug Fixes

- resolve Cloudflare 404 on performance sub-route reload ([4234a67](https://github.com/jbelew/nms_optimizer-web/commit/4234a6778ba99d95e692de49a3d0a5da8bb67c15))

## [7.0.4](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.3...v7.0.4) (2026-05-02)

### Bug Fixes

- performance dashboard synchronization, deep-linking, and tooltip coloring ([4d22f61](https://github.com/jbelew/nms_optimizer-web/commit/4d22f616fbf9d7107d258e4559634c3317837da3))

## [7.0.3](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.2...v7.0.3) (2026-05-02)

### Bug Fixes

- sync overall score with graph, implement performance metric sub-routes with trailing slashes ([f0d5882](https://github.com/jbelew/nms_optimizer-web/commit/f0d5882b346683cdf751a569f5a86d59335f2954))

## [7.0.2](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.1...v7.0.2) (2026-05-02)

### Bug Fixes

- resolve linting, formatting, and JSDoc issues ([a178048](https://github.com/jbelew/nms_optimizer-web/commit/a1780488900ad969ec5b60c332fe4338100d00ee))

## [7.0.1](https://github.com/jbelew/nms_optimizer-web/compare/v7.0.0...v7.0.1) (2026-05-01)

### Bug Fixes

- rebrand Optimiseur/Optimizador de NMS to NMS Optimizer across all locales and assets ([29b5053](https://github.com/jbelew/nms_optimizer-web/commit/29b50530f818f10cb2aff8f63b3c9ab7d1d2467c))

## [6.37.6](https://github.com/jbelew/nms_optimizer-web/compare/v6.37.5...v6.37.6) (2026-04-29)

### Bug Fixes

- **pwa:** disable navigation preload to resolve cancelled request error on 404 navigation ([4be7c63](https://github.com/jbelew/nms_optimizer-web/commit/4be7c639c26e7fd85736261c0ed7a0ff9c665d26))

## [6.37.5](https://github.com/jbelew/nms_optimizer-web/compare/v6.37.4...v6.37.5) (2026-04-29)

### Performance Improvements

- finalize transition to full SSG and consolidate caching strategy ([94003aa](https://github.com/jbelew/nms_optimizer-web/commit/94003aa68d796ff93ba89e6692b432b54fda1376))

## [6.37.4](https://github.com/jbelew/nms_optimizer-web/compare/v6.37.3...v6.37.4) (2026-04-29)

### Performance Improvements

- finalize transition to full SSG and consolidate caching strategy ([b7ff2d4](https://github.com/jbelew/nms_optimizer-web/commit/b7ff2d45126a2a203d0817b7aa5191cdcdcc59eb))

## [6.37.3](https://github.com/jbelew/nms_optimizer-web/compare/v6.37.2...v6.37.3) (2026-04-29)

### Performance Improvements

- seal cache holes by using wildcard matching for all entry points ([52a9cdf](https://github.com/jbelew/nms_optimizer-web/commit/52a9cdf457403f5cce64ada442e007c7d831f71c))

## [6.37.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.37.1...v6.37.2) (2026-04-29)

### Performance Improvements

- allow caching of manifest.json ([34dc6bd](https://github.com/jbelew/nms_optimizer-web/commit/34dc6bde146c3538c111ebb174212663c9d02b11))
- optimize cloudflare caching by resolving header overlaps and bypassing functions for static content ([a51505a](https://github.com/jbelew/nms_optimizer-web/commit/a51505a07f5733f3a32e41851d445ed92aed98d9))

## [6.37.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.37.0...v6.37.1) (2026-04-28)

### Bug Fixes

- implement data sub-sampling in performance charts and update line interpolation to basis ([cd7481a](https://github.com/jbelew/nms_optimizer-web/commit/cd7481a73ac43177ef113c7d33df9017b76e9aec))

# [6.37.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.36.2...v6.37.0) (2026-04-27)

### Features

- **ui:** complete modular performance dashboard with overall score and trend indicators ([184ad78](https://github.com/jbelew/nms_optimizer-web/commit/184ad78ddc58b2b059f86f1fa53b5a5c7543b053))
- **ui:** implement interactive metric cards and selection state ([47c5eb2](https://github.com/jbelew/nms_optimizer-web/commit/47c5eb2fd07a65087265b543517c31309ea421f4))

## [6.36.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.36.1...v6.36.2) (2026-04-27)

### Performance Improvements

- optimize initial load by refactoring index.html resource preloads and removing Vite DevTools dependency ([87fc359](https://github.com/jbelew/nms_optimizer-web/commit/87fc359493cbc953d7ce4bd60c36d2668a80cb01))

## [6.36.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.36.0...v6.36.1) (2026-04-26)

### Bug Fixes

- add performance metric trend indicators and update description translations ([20073b7](https://github.com/jbelew/nms_optimizer-web/commit/20073b783521fc25f18a5bf730668a9e04088043))

# [6.36.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.8...v6.36.0) (2026-04-26)

### Features

- **analytics:** implement multi-probe adblocker detection with anti-spoofing ([52dc7ec](https://github.com/jbelew/nms_optimizer-web/commit/52dc7ec40e512812c36f75ac06436e3c2b23a67e))

## [6.35.8](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.7...v6.35.8) (2026-04-26)

### Bug Fixes

- implement periodic service worker updates and update PWA and E2E environment configurations ([143749e](https://github.com/jbelew/nms_optimizer-web/commit/143749e13248152156d378c77ccf804970ac85db))

## [6.35.7](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.6...v6.35.7) (2026-04-26)

### Bug Fixes

- enable navigation preload and prioritize network-only navigation requests to optimize TTFB ([d1ddc44](https://github.com/jbelew/nms_optimizer-web/commit/d1ddc4494095633660471a1cbb8c11025ff9fca7))

## [6.35.6](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.5...v6.35.6) (2026-04-26)

### Bug Fixes

- update production websocket URL and replace TBT with CLS in performance metrics visualization ([d3792df](https://github.com/jbelew/nms_optimizer-web/commit/d3792dfd4e5c87109e909b893c646fe08a0b0b3c))

## [6.35.5](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.4...v6.35.5) (2026-04-26)

### Bug Fixes

- add cloudflareinsights.com to Content-Security-Policy connect-src directive ([fb59d64](https://github.com/jbelew/nms_optimizer-web/commit/fb59d644b1a714556ec143b474a7cab63ddd4632))

## [6.35.4](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.3...v6.35.4) (2026-04-26)

### Bug Fixes

- robust CSP, resolve ReferenceLine closure scope natively, and fix local SW fetch errors ([13bba80](https://github.com/jbelew/nms_optimizer-web/commit/13bba807e0dc23882ade03475497aaedea2eba0b))

## [6.35.3](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.2...v6.35.3) (2026-04-26)

### Bug Fixes

- disallow crawlers on performance routes and update SPA shell fetching to prevent redirect propagation ([6811af7](https://github.com/jbelew/nms_optimizer-web/commit/6811af707c672799be26bce9dd9faf885e66d2de))

## [6.35.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.1...v6.35.2) (2026-04-26)

### Bug Fixes

- migrate SPA route fallbacks to Cloudflare Functions and select highest performance score from lighthouse manifest ([3b9ceeb](https://github.com/jbelew/nms_optimizer-web/commit/3b9ceeb5df5c72c8d6b5ace38ed7fa86b2c6e3e9))

## [6.35.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.35.0...v6.35.1) (2026-04-26)

### Bug Fixes

- update sitemap timestamps, add CI sync step, and add SPA redirect wildcards for performance routes ([ed8d3ee](https://github.com/jbelew/nms_optimizer-web/commit/ed8d3ee77eb351b812063670da2d69edbea8f86f))

# [6.35.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.8...v6.35.0) (2026-04-26)

### Features

- add performance monitoring dialog and improve analytics tracking reliability ([b0ee519](https://github.com/jbelew/nms_optimizer-web/commit/b0ee5199f12aea0047d8fd114f8eac91eaec2748))

## [6.34.8](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.7...v6.34.8) (2026-04-23)

### Performance Improvements

- improve INP score via concurrent rendering and task deferral ([24df5f1](https://github.com/jbelew/nms_optimizer-web/commit/24df5f1e7128ed4bc51640ce19e89374d8f77b4c))

## [6.34.7](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.6...v6.34.7) (2026-04-23)

### Bug Fixes

- update maintenance page styles and exclude static error pages from service worker caching ([ed5ee0a](https://github.com/jbelew/nms_optimizer-web/commit/ed5ee0a60d01f68f07e7ab51d7572cd713e8baa6))

## [6.34.6](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.5...v6.34.6) (2026-04-23)

### Performance Improvements

- add Vite plugin to purge unused Radix Themes CSS from production builds ([eed8e13](https://github.com/jbelew/nms_optimizer-web/commit/eed8e1367458901a1c6a5c05c754233acca6fc78))
- eliminate render-blocking CSS and fix E2E regressions ([34f9bdd](https://github.com/jbelew/nms_optimizer-web/commit/34f9bdd2fb6f54c3f5b49669205480cf25e0ffc1))
- eliminate render-blocking CSS via comprehensive lazy-loading ([611c135](https://github.com/jbelew/nms_optimizer-web/commit/611c135e216de550882a8806b6b2086a442718d6))

## [6.34.5](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.4...v6.34.5) (2026-04-22)

### Performance Improvements

- add Vite plugin to purge unused Radix Themes CSS from production builds ([0fbba95](https://github.com/jbelew/nms_optimizer-web/commit/0fbba951bb4130c45c8ccd108d5eb1a3706404d9))
- revert chunk consolidation to fix TBT/LCP regressions, keep manifest deferral ([7735fb3](https://github.com/jbelew/nms_optimizer-web/commit/7735fb315e70cc63245996ae85c5c45577feb11f))

## [6.34.4](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.3...v6.34.4) (2026-04-22)

### Performance Improvements

- consolidate CSS and JS chunks, and defer manifest loading to optimize LCP and TBT ([38165c4](https://github.com/jbelew/nms_optimizer-web/commit/38165c48360d580145736324aaa19393701f94ee))

## [6.34.3](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.2...v6.34.3) (2026-04-21)

### Bug Fixes

- **pwa:** rename analytics chunk and fix favicon path for incognito reliability ([977b33d](https://github.com/jbelew/nms_optimizer-web/commit/977b33d45bbadd6cd423d010695924cd24837b48))

## [6.34.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.1...v6.34.2) (2026-04-21)

### Performance Improvements

- remove deferStylesheetsPlugin to eliminate FOUC ([d67bcce](https://github.com/jbelew/nms_optimizer-web/commit/d67bcced80729504e63a9e9a4162fbb45b48c1c7))

## [6.34.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.34.0...v6.34.1) (2026-04-20)

### Bug Fixes

- refine SEO titles and descriptions across all pages and languages, and update tests ([0c69330](https://github.com/jbelew/nms_optimizer-web/commit/0c6933080a3315301232035ce8d77f5ddc304c44))

# [6.34.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.33.4...v6.34.0) (2026-04-20)

### Bug Fixes

- **ssg:** restore CSS by making template extraction regex more resilient ([e961864](https://github.com/jbelew/nms_optimizer-web/commit/e9618644a4b77ce69cabf668e77c7980aa0f6e4e))

### Features

- **ssg:** automate H1 synchronization with standardized page titles ([90f02fb](https://github.com/jbelew/nms_optimizer-web/commit/90f02fbc301f91ea041d0762d0854e8d8c4f3b6f))

## [6.33.4](https://github.com/jbelew/nms_optimizer-web/compare/v6.33.3...v6.33.4) (2026-04-19)

### Performance Improvements

- de-bundle Sentry, optimize cache efficacy, and clean up obsolete config ([64ab79b](https://github.com/jbelew/nms_optimizer-web/commit/64ab79b48bf7acf585aa1bea3720aaf611032a94))

## [6.33.3](https://github.com/jbelew/nms_optimizer-web/compare/v6.33.2...v6.33.3) (2026-04-19)

### Performance Improvements

- optimize cache efficacy and enforce entry point bypass ([e5c8106](https://github.com/jbelew/nms_optimizer-web/commit/e5c8106e1ff6eefc2910a775855600c7764299fe))

## [6.33.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.33.1...v6.33.2) (2026-04-18)

### Bug Fixes

- **version:** normalize version prefix at build-time to prevent GA4 duplicates ([1bf1694](https://github.com/jbelew/nms_optimizer-web/commit/1bf169410975fd9941023ea18d0470242a013368))

## [6.33.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.33.0...v6.33.1) (2026-04-18)

### Bug Fixes

- **version:** normalize version prefix at build-time to prevent GA4 duplicates ([741d49e](https://github.com/jbelew/nms_optimizer-web/commit/741d49e24297bbf12ec061fbae4768ce0dcd92c0))

# [6.33.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.32.0...v6.33.0) (2026-04-18)

### Bug Fixes

- clean version display, repair translations, and harden auto-translate workflow ([1e64935](https://github.com/jbelew/nms_optimizer-web/commit/1e64935310dc357e61ca4f423d108b38d1655547))
- **translate:** preserve JSON arrays and handle 503 errors with retries ([c4082da](https://github.com/jbelew/nms_optimizer-web/commit/c4082da5f58687c72e54a669eaa3b1a73ea59114))

### Features

- **seo:** Create shared localized Schema utility ([9a4f15b](https://github.com/jbelew/nms_optimizer-web/commit/9a4f15bc75dbeae58c7d31e42c6965a2434d0131))
- **seo:** Create shared localized Schema utility ([fcbecc9](https://github.com/jbelew/nms_optimizer-web/commit/fcbecc94289eaf7a1d885dec64261a407bebbf98))
- **seo:** localize JSON-LD FAQ schema for client and SSG ([3982b6b](https://github.com/jbelew/nms_optimizer-web/commit/3982b6b1d878fba10382f6a3f4dd3cc23f84bffc))
- **seo:** localize JSON-LD FAQ schema for client and SSG ([a7e074c](https://github.com/jbelew/nms_optimizer-web/commit/a7e074ce0d41b96bb002faa6c69bff558320ad94))
- **seo:** Sync localized Schema across CSR and SSG ([8ab1a09](https://github.com/jbelew/nms_optimizer-web/commit/8ab1a09f2eecef80c6fa8a8c668e3de63d3fa238))
- **seo:** Sync localized Schema across CSR and SSG ([e94a76d](https://github.com/jbelew/nms_optimizer-web/commit/e94a76d46a9443be6c741dfb803d0313ea9cff02))
- **seo:** Update useSeoAndTitle to use shared localized Schema ([423822f](https://github.com/jbelew/nms_optimizer-web/commit/423822f5b8db50e077447b165e7f1e882d5af54f))
- **seo:** Update useSeoAndTitle to use shared localized Schema ([73b6713](https://github.com/jbelew/nms_optimizer-web/commit/73b6713a5b5750531a6d4c527c2c744238a8095d))

# [6.32.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.31.7...v6.32.0) (2026-04-18)

### Bug Fixes

- **caching:** restore build directory split to fix overlapping edge cache rules ([3b92d41](https://github.com/jbelew/nms_optimizer-web/commit/3b92d412559027cc9f21979c4f373e07686cc9b0))
- **resilience:** remove duplicate preloadError handler, fix cache check, improve recovery flow ([fb934e7](https://github.com/jbelew/nms_optimizer-web/commit/fb934e7aefbc5762e83eab0e0a0fe33aa38a6c78))

### Features

- **sync:** synchronize dev with main and resolve resilience conflicts ([e528269](https://github.com/jbelew/nms_optimizer-web/commit/e528269ba2370d384b6447c4207d50efc2acc1fb))

## [6.31.7](https://github.com/jbelew/nms_optimizer-web/compare/v6.31.6...v6.31.7) (2026-04-18)

### Bug Fixes

- **resilience:** avoid triggering recovery for third-party script failures ([802cbda](https://github.com/jbelew/nms_optimizer-web/commit/802cbda068e672b19eda86863327f2ac00570aca))

## [6.31.6](https://github.com/jbelew/nms_optimizer-web/compare/v6.31.5...v6.31.6) (2026-04-18)

### Bug Fixes

- **deploy:** force trigger production release via push event ([80e0ae3](https://github.com/jbelew/nms_optimizer-web/commit/80e0ae3991872ae58a35f1826f261c0d11e00404))
- **resilience:** ensure reliable boot error recovery and test stabilization ([1fcebde](https://github.com/jbelew/nms_optimizer-web/commit/1fcebdecad0c8555dfa9772d10c639b321d3ed32))
- **resilience:** trigger production release for resilience and reliability improvements ([bc61cc7](https://github.com/jbelew/nms_optimizer-web/commit/bc61cc7201859b72c9f143168aeb44e6de87672b))

## [6.31.5](https://github.com/jbelew/nms_optimizer-web/compare/v6.31.4...v6.31.5) (2026-04-18)

### Bug Fixes

- **ci:** restore 5s sleep before cloudflare cache purge ([7f62547](https://github.com/jbelew/nms_optimizer-web/commit/7f62547c61fe0ab85dd5418ab13f624542f1c877))
- **ci:** restore cloudflare cache purge step in production deploy ([e37eb80](https://github.com/jbelew/nms_optimizer-web/commit/e37eb8074b9e90e5a9876d7ef7d1ef2600458ce6))

## [6.31.4](https://github.com/jbelew/nms_optimizer-web/compare/v6.31.3...v6.31.4) (2026-04-18)

### Bug Fixes

- resolve infinite reload loops and cloudflare caching issues ([dd1f5ca](https://github.com/jbelew/nms_optimizer-web/commit/dd1f5ca216328fe17858e7f0ce6d57b1deba4ec2))

## [6.31.3](https://github.com/jbelew/nms_optimizer-web/compare/v6.31.2...v6.31.3) (2026-04-18)

### Bug Fixes

- **ci:** move cloudflare cache purge to finalize production step ([7c2324d](https://github.com/jbelew/nms_optimizer-web/commit/7c2324d84ca632d1855b103bd634f96032a73744))
- **cloudflare:** implement 1-year edge caching for static assets with browser revalidation ([b4c6960](https://github.com/jbelew/nms_optimizer-web/commit/b4c6960b2ae8d948e8e3657516f171b61bf19bdc))

## [6.31.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.31.1...v6.31.2) (2026-04-18)

### Bug Fixes

- **caching:** completely disable edge caching for html files to fix deployments ([879a85b](https://github.com/jbelew/nms_optimizer-web/commit/879a85b7342868ee8c3ed00fe21f42e06bc88e83))
- **cloudflare:** disable caching for all HTML entry points to ensure instant updates ([2595c9d](https://github.com/jbelew/nms_optimizer-web/commit/2595c9df68130df873d8612efcdd0673604f4438))
- **deployment:** trigger release to deploy caching fixes ([2096a33](https://github.com/jbelew/nms_optimizer-web/commit/2096a33249d1c0ca43a3882e68d18cf2561e7d10))

## [6.31.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.31.0...v6.31.1) (2026-04-18)

### Bug Fixes

- **cloudflare:** restore aggressive caching and robust automated purge ([aabc400](https://github.com/jbelew/nms_optimizer-web/commit/aabc400ea7d560bcbcaf715e12f06f8ad4cf11a2))

# [6.31.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.30.2...v6.31.0) (2026-04-18)

### Features

- **cloudflare:** optimize delivery pipeline and harden error recovery ([08edfdf](https://github.com/jbelew/nms_optimizer-web/commit/08edfdf02469dc6d9f77776ecb5707ac110af151)), closes [#root](https://github.com/jbelew/nms_optimizer-web/issues/root) [hi#performance](https://github.com/hi/issues/performance)

## [6.30.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.30.1...v6.30.2) (2026-04-17)

### Bug Fixes

- disable stale HTML caching and remove unused noscript background styles ([ef56332](https://github.com/jbelew/nms_optimizer-web/commit/ef56332d1d2d25766de32494114b346d50395944))

## [6.30.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.30.0...v6.30.1) (2026-04-17)

### Bug Fixes

- migrate application load retry state from sessionStorage to URL search parameters for improved resilience and recovery tracking ([fd2576f](https://github.com/jbelew/nms_optimizer-web/commit/fd2576f395ed38d46cbc255f3707c4d6ad31cd53))

# [6.30.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.29.2...v6.30.0) (2026-04-17)

### Features

- **ui:** implement isolated recovery UI for initialization failures ([bc8dbb0](https://github.com/jbelew/nms_optimizer-web/commit/bc8dbb059df0ca9948d4f8c3125dde6855b4deab))
- **ui:** implement isolated recovery UI for initialization failures with ad-blocker resilience ([dabdeb9](https://github.com/jbelew/nms_optimizer-web/commit/dabdeb9fd61885d7183585b3f0f43a6f67de971b))

## [6.29.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.29.1...v6.29.2) (2026-04-17)

### Bug Fixes

- replace client-side error handling with robust initialization logic in index.html and disable HTML caching to prevent stale deployment errors. ([7eeb37d](https://github.com/jbelew/nms_optimizer-web/commit/7eeb37d7417565885a7f2ce5c2130f09c40df836))

## [6.29.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.29.0...v6.29.1) (2026-04-17)

### Bug Fixes

- bumping to trigger release workflow ([b263ec1](https://github.com/jbelew/nms_optimizer-web/commit/b263ec117216f38fc8b66d18335560a9f43506d8))
- shorten site title and normalize URL path handling with trailing slashes ([4ae891b](https://github.com/jbelew/nms_optimizer-web/commit/4ae891b849667868b896ff2487db68681d906682))

# [6.29.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.28.1...v6.29.0) (2026-04-17)

### Features

- **dashboard:** limit audit table to last 10 runs and link to github commits ([6a786ad](https://github.com/jbelew/nms_optimizer-web/commit/6a786ad6bbe0b0c3d4efd6d9672ed550ec14517b))

## [6.28.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.28.0...v6.28.1) (2026-04-17)

### Performance Improvements

- **cloudflare:** optimize edge caching and function routing ([694a5a1](https://github.com/jbelew/nms_optimizer-web/commit/694a5a1d12d6541c8e3aaf988cc2153b99f55e46))
- merge dev to main for cloudflare optimizations ([e6b58bb](https://github.com/jbelew/nms_optimizer-web/commit/e6b58bbef62391d9705b72b32a2c6c6a95eeed34))

# [6.28.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.27.0...v6.28.0) (2026-04-17)

### Features

- force release trigger ([0ecdb6c](https://github.com/jbelew/nms_optimizer-web/commit/0ecdb6c0d050d10c3f12605ed0651b91c98b5721))
- re-trigger release workflow ([244c4f8](https://github.com/jbelew/nms_optimizer-web/commit/244c4f8c308cff8a561cbbb777c7cec1b77e746a))

# [6.27.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.27...v6.27.0) (2026-04-16)

### Bug Fixes

- resolve storybook failures and restore tooltip visibility on shared grids ([2ca986e](https://github.com/jbelew/nms_optimizer-web/commit/2ca986e796bfaf62788032d6f7a8d9ccdf2d1696))

### Features

- implementation of post-audit stability fixes and test coverage improvements ([5a577ca](https://github.com/jbelew/nms_optimizer-web/commit/5a577ca02b43d2ea6bcacea9ec7fdc4fd75a5cf8))

## [6.26.27](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.26...v6.26.27) (2026-04-16)

### Bug Fixes

- add build name persistence to GridStore and include it in screenshot exports with rounded borders and styling ([001b2ca](https://github.com/jbelew/nms_optimizer-web/commit/001b2ca70c78f1b960e1ee4a2781b1535cb734c8))

## [6.26.26](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.25...v6.26.26) (2026-04-16)

### Bug Fixes

- **security:** remove unrecognized features from permissions policy ([0fb3ec8](https://github.com/jbelew/nms_optimizer-web/commit/0fb3ec8f65918ac382aab762301689f91f9c3b91))

## [6.26.25](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.24...v6.26.25) (2026-04-16)

### Bug Fixes

- **security:** permit web-share for self in permissions policy ([144055e](https://github.com/jbelew/nms_optimizer-web/commit/144055ef2e886fb12275a18b2b4fa04ccd8c9252))

## [6.26.24](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.23...v6.26.24) (2026-04-16)

### Bug Fixes

- **security:** implement edge-wide security hardening headers ([93c5d30](https://github.com/jbelew/nms_optimizer-web/commit/93c5d30da4c802c85ccb5cb07d20f26eb7d66442))
- **security:** remove HSTS header to eliminate browser lockout risk ([2c53cee](https://github.com/jbelew/nms_optimizer-web/commit/2c53cee6213213d90336c3fe434dafd11e1133b3))
- **security:** resolve CSP block and soften HSTS for testing ([b917d30](https://github.com/jbelew/nms_optimizer-web/commit/b917d3012f71f36590cbc8503fa31d3b957e5d7d))
- **security:** resolve merge conflicts and allow PiP for youtube ([14e9186](https://github.com/jbelew/nms_optimizer-web/commit/14e9186a0744b4a8a1fdd27741af058a59ba82aa))

## [6.26.23](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.22...v6.26.23) (2026-04-16)

### Bug Fixes

- **security:** allow picture-in-picture for youtube in permissions policy ([a129685](https://github.com/jbelew/nms_optimizer-web/commit/a129685c9782daab2437e13f3d8202169a2eb567))

## [6.26.22](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.21...v6.26.22) (2026-04-15)

### Bug Fixes

- **security:** implement edge-wide security hardening headers ([0876f4b](https://github.com/jbelew/nms_optimizer-web/commit/0876f4b1a7b5ead561c1930e4f5bacdd4b012997))
- **security:** remove HSTS header to eliminate browser lockout risk ([606e7ef](https://github.com/jbelew/nms_optimizer-web/commit/606e7efe83abc29a6ca39a5aa920174b8e3ca09b))
- **security:** resolve CSP block and soften HSTS for testing ([90d0a11](https://github.com/jbelew/nms_optimizer-web/commit/90d0a11fcd24bc6d092b4c0c00b2014fe0d6b920))

## [6.26.21](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.20...v6.26.21) (2026-04-15)

### Bug Fixes

- **seo:** implement sticky URL decoration for returning users ([6cbdb01](https://github.com/jbelew/nms_optimizer-web/commit/6cbdb015867a6492c22a9cac1213e35e26a183d7))

## [6.26.20](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.19...v6.26.20) (2026-04-14)

### Bug Fixes

- optimize chunk count and harden Lighthouse CI stability ([b1ddf4e](https://github.com/jbelew/nms_optimizer-web/commit/b1ddf4e2396b9b81b9b3407a2f8915377561a28e))

## [6.26.19](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.18...v6.26.19) (2026-04-14)

### Bug Fixes

- update Sentry configuration to increase trace sampling and filter noise from extensions and network errors ([f14af64](https://github.com/jbelew/nms_optimizer-web/commit/f14af64513b8f4c71870de169bff424d86d9e980))
- update Sentry ignore error comment formatting for readability ([65fe8bd](https://github.com/jbelew/nms_optimizer-web/commit/65fe8bd917be8039464b43f0365ae717228aa79c))

## [6.26.18](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.17...v6.26.18) (2026-04-14)

### Bug Fixes

- implement in-memory caching for assets and generated HTML to optimize response times in Cloudflare functions ([72b774f](https://github.com/jbelew/nms_optimizer-web/commit/72b774fb832f1b3cd8360a308486f037cc49fe13))

### Performance Improvements

- fix INP regression and optimize Sentry integration ([1d9355c](https://github.com/jbelew/nms_optimizer-web/commit/1d9355c2b802be545fefadbcc550bb03186a69da))

## [6.26.17](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.16...v6.26.17) (2026-04-14)

### Bug Fixes

- **seo:** align metadata lookups with trailing slash architecture and improve edge injection ([23c4937](https://github.com/jbelew/nms_optimizer-web/commit/23c49374e8278afb5a55402884d1d6ea73e5ee1c))

## [6.26.16](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.15...v6.26.16) (2026-04-13)

### Bug Fixes

- implement dynamic SEO metadata injection and hreflang tags in Cloudflare edge SPA fallback ([79a79b4](https://github.com/jbelew/nms_optimizer-web/commit/79a79b46f1e5575a856d011bb11529e93624b493))

## [6.26.15](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.14...v6.26.15) (2026-04-13)

### Bug Fixes

- integrate Sentry router instrumentation, remove unused zod dependency, and adjust font preload priority ([c2f4d26](https://github.com/jbelew/nms_optimizer-web/commit/c2f4d26513e211098e0b639d848628197498e1c2))

## [6.26.14](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.13...v6.26.14) (2026-04-12)

### Bug Fixes

- increase Sentry traces sample rate from 0.2 to 0.5 in production ([82d8c50](https://github.com/jbelew/nms_optimizer-web/commit/82d8c5041ebea7906644be3c588d7077d1792fcb))

## [6.26.13](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.12...v6.26.13) (2026-04-12)

### Bug Fixes

- add Sentry configuration secrets to CI build steps ([f182ace](https://github.com/jbelew/nms_optimizer-web/commit/f182acec4045e32223fff17a8f8c4a112ba7b972))

## [6.26.12](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.11...v6.26.12) (2026-04-12)

### Bug Fixes

- implement pre-commit hook to enforce Beads-Conductor integration and document workflow in learnings ([a8d4430](https://github.com/jbelew/nms_optimizer-web/commit/a8d44305805dc05d39dbea1e7044cbb5d92f7c91))

## [6.26.11](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.10...v6.26.11) (2026-04-12)

### Performance Improvements

- **caching:** restore edge caching strategy for HTML to improve TTFB ([f18d913](https://github.com/jbelew/nms_optimizer-web/commit/f18d9132e2b657ef8ea421d27ba765f0e061926d))

## [6.26.10](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.9...v6.26.10) (2026-04-12)

### Bug Fixes

- **seo:** implement robust URL sanitization to strip mangled paths and unrecognized parameters ([83650f9](https://github.com/jbelew/nms_optimizer-web/commit/83650f9644db32d11349fe8056a675d99446d114))

## [6.26.9](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.8...v6.26.9) (2026-04-12)

### Bug Fixes

- **seo:** standardize trailing slashes across all routes and preserve query params ([846e916](https://github.com/jbelew/nms_optimizer-web/commit/846e9164f50af75a1b722beba6440f7f48298fc5))

## [6.26.8](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.7...v6.26.8) (2026-04-12)

### Bug Fixes

- **seo:** standardize trailing slashes across all routes and normalize platform URLs ([2a84a99](https://github.com/jbelew/nms_optimizer-web/commit/2a84a99682228adde767c432be0df6609b358d85))

## [6.26.7](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.6...v6.26.7) (2026-04-12)

### Bug Fixes

- **seo:** ensure consistent trailing slashes for language-prefixed routes ([23d23eb](https://github.com/jbelew/nms_optimizer-web/commit/23d23eb50f565970bbbdfc31af1cd9973c41ffc1))
- **translate:** add requirements.txt and improve bot detection reliability ([ea84846](https://github.com/jbelew/nms_optimizer-web/commit/ea84846ac350fb1ce512f7a10fdaf1e0e646b390))

## [6.26.6](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.5...v6.26.6) (2026-04-12)

### Bug Fixes

- **seo:** implement dynamic FAQPage schema and improved bot detection for welcome dialog ([0285aaa](https://github.com/jbelew/nms_optimizer-web/commit/0285aaa2e89b412dca1a26584a838a4a0ca8c20d))

## [6.26.5](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.4...v6.26.5) (2026-04-12)

### Bug Fixes

- update Corvette warning ([74a6753](https://github.com/jbelew/nms_optimizer-web/commit/74a67535ac724ec3b88d4bf69f1b8701452c5944))

## [6.26.4](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.3...v6.26.4) (2026-04-11)

### Bug Fixes

- **ci:** correct YAML syntax in update-screenshots workflow ([a41f939](https://github.com/jbelew/nms_optimizer-web/commit/a41f939f536d8264821e24f329325b097ba8df4e))
- **ci:** ensure all changes are staged before rebase in screenshot workflow ([1986984](https://github.com/jbelew/nms_optimizer-web/commit/1986984ea279848f588d923c56ef22c5fcc0aa34))

## [6.26.3](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.2...v6.26.3) (2026-04-11)

### Bug Fixes

- **analytics:** correct Cloudflare beacon tag configuration ([7cb4ddb](https://github.com/jbelew/nms_optimizer-web/commit/7cb4ddb8662a6880445be5a1455e4279f5a42984))

## [6.26.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.1...v6.26.2) (2026-04-11)

### Bug Fixes

- **ci:** trigger release workflow verification ([3cccdef](https://github.com/jbelew/nms_optimizer-web/commit/3cccdefce59b44662f481c1c3d6698c82c036c58))

## [6.26.1](https://github.com/jbelew/nms_optimizer-web/compare/v6.26.0...v6.26.1) (2026-04-11)

### Bug Fixes

- **ci:** solve local action bootstrap error and apply latest updates ([a7e6766](https://github.com/jbelew/nms_optimizer-web/commit/a7e676647a74c3915196be47bc2ac384553dc413))

# [6.26.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.25.1...v6.26.0) (2026-04-11)

### Features

- **l10n:** implement intelligent AI translation system and standardize headers ([493a0cb](https://github.com/jbelew/nms_optimizer-web/commit/493a0cb7cd1a6dad35c1a6b38f1814ed31bf0820))

# [6.25.0](https://github.com/jbelew/nms_optimizer-web/compare/v6.24.2...v6.25.0) (2026-04-11)

### Features

- **l10n:** high-quality baseline refresh for all supported languages using Gemini 2.5 Flash
- **l10n:** migrate from Crowdin to Gemini-AI automated translation workflow ([8d6240d](https://github.com/jbelew/nms_optimizer-web/commit/8d6240d706990ae9060ae9060ae9060ae9060ae9))

## [6.24.2](https://github.com/jbelew/nms_optimizer-web/compare/v6.24.1...v6.24.2) (2026-04-11)
