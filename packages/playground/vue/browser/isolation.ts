import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

/** Mobile browser specs run in their own mobile-viewport project. */
export const MOBILE_SPEC_PATTERN = 'browser/mobile-*.spec.ts'

const OREN_FULL_CSS = /['"]@soxa-ui\/theme-oren['"]/

/**
 * Patterns whose presence in a spec or its local `browser/` helpers requires a
 * dedicated isolated iframe (`isolate: true`).
 */
const ISOLATION_TRIGGERS: readonly RegExp[] = [
	// Alternate themes or partial CSS entrypoints cannot share a page preloaded with full Oren CSS.
	/['"]@soxa-ui\/theme-(?:burg|base)(?:['"]|\/(?!setup|variants|views))/,
	/['"]@soxa-ui\/theme-oren\/(?!setup|variants|views)/,
	/themes\/[^'"]+\.css\?inline/,
	// Full Playground stand mounts own the shared Vue Router and shell state.
	/\brenderStand\s*\(/,
	// Global `@soxa-ui/setup` registries are module singletons across the iframe.
	/\b(?:useTheme|useIcons|usePlugins)\s*\(/,
	// Direct stylesheet, storage, navigator or Vitest global mocks mutate iframe-wide state.
	/\bdocument\.head\b/,
	/\bstyleSheets\b/,
	/\b(?:localStorage|sessionStorage)\b/,
	/\bvi\.(?:mock|stubGlobal|stubEnv|useFakeTimers)\s*\(/,
	/\bObject\.defineProperty\s*\(\s*(?:navigator|window|document)\b/,
]

const LOCAL_IMPORT = /import\s+(?:[^'"]*from\s+)?['"](\.\.?\/[^'"]+)['"]/g
const RESOLVE_EXTENSIONS = ['', '.ts', '.tsx', '/index.ts'] as const

/**
 * Collects the source of a browser spec together with every local helper
 * module it imports inside `browserDir`.
 */
export function readBrowserSpecGraph(
	browserDir: string,
	relativeFile: string,
	seen = new Set<string>(),
): string {
	const root = path.resolve(browserDir)
	const full = path.resolve(root, relativeFile)

	if (seen.has(full) || !existsSync(full)) return ''

	seen.add(full)

	const source = readFileSync(full, 'utf8')
	let combined = source

	for (const match of source.matchAll(LOCAL_IMPORT)) {
		const specifier = match[1]

		for (const ext of RESOLVE_EXTENSIONS) {
			const candidate = path.resolve(path.dirname(full), specifier + ext)

			if (
				candidate.startsWith(root + path.sep) &&
				existsSync(candidate) &&
				statSync(candidate).isFile()
			) {
				combined += '\n' + readBrowserSpecGraph(root, path.relative(root, candidate), seen)
				break
			}
		}
	}

	return combined
}

/**
 * Decides whether a desktop browser spec needs its own isolated iframe.
 *
 * Plain Oren specs share a single iframe per renderer (`isolate: false`) so
 * Chromium does not accumulate native renderer RSS across 50+ destroyed
 * isolated iframes and crash with `VITEST_BROWSER_CONNECTION_CLOSED`.
 */
export function needsBrowserIsolation(source: string): boolean {
	if (!OREN_FULL_CSS.test(source)) return true

	return ISOLATION_TRIGGERS.some((pattern) => pattern.test(source))
}

/**
 * Returns sorted `browser/<name>.spec.ts` paths for all desktop specs that must
 * run with `isolate: true`.
 */
export function isolatedBrowserSpecs(browserDir: string): string[] {
	const specs = readdirSync(browserDir)
		.filter((name) => name.endsWith('.spec.ts') && !name.startsWith('mobile-'))
		.sort()

	return specs
		.filter((name) => needsBrowserIsolation(readBrowserSpecGraph(browserDir, name)))
		.map((name) => `browser/${name}`)
}
