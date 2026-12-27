// @vitest-environment node

/**
 * Guards the split between shared (`isolate: false`) and isolated (`isolate: true`)
 * browser spec projects (`vitest.browser.config.ts`, `browser/isolation.ts`).
 *
 * Plain Oren specs reuse one iframe per renderer so Chromium does not accumulate
 * native renderer RSS across 50+ destroyed isolated iframes. Any spec that needs
 * a theme-free page, another theme, the full Playground stand, or global state
 * mutations must be classified as isolated.
 */

import { readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
	isolatedBrowserSpecs,
	needsBrowserIsolation,
	readBrowserSpecGraph,
} from '../browser/isolation.ts'

const BROWSER_DIR = path.resolve(import.meta.dirname, '../browser')

describe('browser spec isolation classifier', () => {
	it('keeps plain Oren specs in the shared project', () => {
		expect(
			needsBrowserIsolation(
				"import '@soxa-ui/theme-oren'\nimport { render } from './render'",
			),
		).toBe(false)
	})

	it('isolates specs without full Oren CSS or with alternate themes and entrypoints', () => {
		expect(needsBrowserIsolation("import { render } from './render'")).toBe(true)
		expect(needsBrowserIsolation("import '@soxa-ui/theme-base'")).toBe(true)
		expect(needsBrowserIsolation("import '@soxa-ui/theme-burg'")).toBe(true)
		expect(
			needsBrowserIsolation("import '@soxa-ui/theme-oren'\nimport '@soxa-ui/theme-burg'"),
		).toBe(true)
		expect(needsBrowserIsolation("import '@soxa-ui/theme-oren/components/badge.css'")).toBe(
			true,
		)
		expect(
			needsBrowserIsolation(
				"import '@soxa-ui/theme-oren'\nimport orenStyles from '../src/themes/oren.css?inline'",
			),
		).toBe(true)
	})

	it('isolates specs that mount the stand or mutate global registries and browser state', () => {
		expect(needsBrowserIsolation("import '@soxa-ui/theme-oren'\nrenderStand()")).toBe(true)
		expect(needsBrowserIsolation("import '@soxa-ui/theme-oren'\nuseTheme(burg)")).toBe(true)
		expect(needsBrowserIsolation("import '@soxa-ui/theme-oren'\nuseIcons(lucide)")).toBe(true)
		expect(needsBrowserIsolation("import '@soxa-ui/theme-oren'\nusePlugins([])")).toBe(true)
		expect(
			needsBrowserIsolation("import '@soxa-ui/theme-oren'\ndocument.head.append(style)"),
		).toBe(true)
		expect(
			needsBrowserIsolation("import '@soxa-ui/theme-oren'\nlocalStorage.setItem('a', 'b')"),
		).toBe(true)
		expect(
			needsBrowserIsolation(
				"import '@soxa-ui/theme-oren'\nObject.defineProperty(navigator, 'clipboard', {})",
			),
		).toBe(true)
	})
})

describe('repository browser spec partition', () => {
	const desktopSpecs = readdirSync(BROWSER_DIR)
		.filter((name) => name.endsWith('.spec.ts') && !name.startsWith('mobile-'))
		.sort()
	const isolated = new Set(isolatedBrowserSpecs(BROWSER_DIR))
	const shared = desktopSpecs.filter((name) => !isolated.has(`browser/${name}`))

	it('keeps isolated theme, base, stand and entry specs out of the shared project', () => {
		for (const expected of [
			'browser/theme-base-controls.spec.ts',
			'browser/badge-base.spec.ts',
			'browser/badge-entry.spec.ts',
			'browser/theme-entries.spec.ts',
			'browser/burg-button-group.spec.ts',
			'browser/angular-host.spec.ts',
			'browser/svelte-host.spec.ts',
			'browser/webc-host.spec.ts',
			'browser/code-block.spec.ts',
		]) {
			expect(isolated.has(expected), `${expected} must stay isolated`).toBe(true)
		}
	})

	it('keeps the six adapter axe suites in the shared desktop layout project', () => {
		for (const adapter of ['vue', 'react', 'svelte', 'solid', 'webc', 'angular']) {
			expect(isolated.has(`browser/axe-${adapter}.spec.ts`)).toBe(false)
		}
	})

	it('ensures shared specs that change host locale restore the shared locale', () => {
		const leaking = shared.filter((name) => {
			const graph = readBrowserSpecGraph(BROWSER_DIR, name)

			return /\bsetLocale\s*\(/.test(graph) && !graph.includes('setLocale(locale.value)')
		})

		expect(leaking).toEqual([])
	})

	it('keeps the shared pool substantial so each isolated Chromium renderer stays well below OOM', () => {
		expect(shared.length).toBeGreaterThanOrEqual(80)
		expect(isolated.size).toBeLessThanOrEqual(65)
	})
})
