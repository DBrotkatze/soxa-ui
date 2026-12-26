import { expect, vi } from 'vitest'
import { act, startTransition, Suspense, use, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { track } from './mount'

/** Capture the same external state across a discarded transition and a fresh commit. */
export async function transition<T>(
	current: ReactElement,
	replacement: ReactElement,
	read: (container: HTMLElement) => T,
) {
	const pending = Promise.withResolvers<void>()
	const waiting = vi.fn()

	function Wait() {
		waiting()
		use(pending.promise)

		return null
	}

	const container = document.createElement('div')
	const root = createRoot(container)
	document.body.append(container)
	track(root)

	const view = (node: ReactElement, suspend = false) => (
		<Suspense fallback="Waiting">
			{node}
			{suspend && <Wait />}
		</Suspense>
	)

	await act(async () => root.render(view(current)))
	const before = read(container)
	const live = container.firstElementChild
	expect(live).not.toBeNull()

	await act(async () => startTransition(() => root.render(view(replacement, true))))
	expect(waiting).toHaveBeenCalled()
	expect(container.firstElementChild).toBe(live)
	const suspended = read(container)

	// The urgent update supersedes the transition. Resolving it late must not revive it.
	await act(async () => root.render(view(current)))
	const cancelled = read(container)
	await act(async () => pending.resolve())
	expect(container.firstElementChild).toBe(live)
	expect(read(container)).toEqual(cancelled)

	await act(async () => root.render(view(replacement)))
	const accepted = read(container)

	return { before, suspended, cancelled, accepted }
}
