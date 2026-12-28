// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import {
	TListBox,
	TListBoxCollectionFacade,
	TSelect,
	TSelectCollectionFacade,
	TWindowStrategy,
} from '@soxa-ui/core'
import type { IListBoxItem } from '@soxa-ui/core'
import { TCollectionBundlesPlugin, TElementPlugin, TListPointerPlugin, TPluginBundle } from '../src'
import type { TListPointerChange } from '../src'

const bundles: TPluginBundle[] = []

afterEach(() => {
	for (const bundle of bundles.splice(0)) bundle.destroy()

	vi.restoreAllMocks()
})

function required<T>(plugin: T | undefined): T {
	if (!plugin) throw new Error('Missing test plugin')

	return plugin
}

function createRegistry(owner: object) {
	const bundle = new TPluginBundle(owner).use(TCollectionBundlesPlugin)
	const registry = required(bundle.get(TCollectionBundlesPlugin))

	bundles.push(bundle)

	function mount(item: object) {
		const row = new TPluginBundle(item).use(TElementPlugin)
		const root = required(row.get(TElementPlugin))
		const node = document.createElement('div')

		bundles.push(row)
		registry.register(row, item)
		root.element = node

		return { node, root, release: () => registry.release(row, item) }
	}

	return { bundle, registry, mount }
}

function list() {
	const owner = new TListBox({ value: 'b' })
	const { engine } = new TListBoxCollectionFacade(
		{ items: ['a', 'b', 'c'].map((value) => ({ value, text: value })) },
		{ owner },
	)
	const setup = createRegistry(owner)

	setup.registry.bindEngine(engine)

	return { ...setup, owner, items: engine.extensions.batch.items, ...engine.extensions }
}

function track(bundle: TPluginBundle) {
	const plugin = required(bundle.use(TListPointerPlugin).get(TListPointerPlugin<IListBoxItem>))
	const changes: TListPointerChange<IListBoxItem>[] = []

	plugin.events.on('change:hover', (change) => changes.push(change))

	return { plugin, changes }
}

function pointer(
	node: Element,
	type = 'pointerenter',
	relatedTarget: EventTarget | null = null,
	pointerType = 'mouse',
	pointerId = 1,
) {
	const event = new PointerEvent(type, { pointerType, pointerId, relatedTarget })

	node.dispatchEvent(event)

	return event
}

describe('TListPointerPlugin', () => {
	it('reports a direct transition once, preserving the original events and selection', () => {
		const { owner, bundle, registry, mount, items } = list()
		const first = mount(items[0])
		const { plugin, changes } = track(bundle)
		const second = mount(items[1])
		const label = second.node.appendChild(document.createElement('span'))
		const scan = vi.spyOn(registry, 'getAll')

		const enter = pointer(first.node)
		pointer(first.node, 'pointermove')
		pointer(first.node, 'pointerleave', label)
		const move = pointer(second.node, 'pointerenter', first.node)
		pointer(label)
		pointer(label, 'pointerleave', second.node)

		expect(plugin.hovered).toBe(items[1])
		expect(changes.map(({ newValue }) => newValue?.uid)).toEqual([items[0].uid, items[1].uid])
		expect(changes[0].event).toBe(enter)
		expect(changes[1].event).toBe(move)
		expect(move.target).toBe(second.node)
		expect(changes[1].oldValue).toBe(items[0])

		const leave = pointer(second.node, 'pointerleave', document.body)

		expect(changes).toHaveLength(3)
		expect(changes[2].event).toBe(leave)
		expect(changes[2].newValue).toBeNull()
		expect(plugin.hovered).toBeNull()
		expect(scan).not.toHaveBeenCalled()
		expect(owner.value).toBe('b')
		expect(items[0].focused).toBe(false)
	})

	it.each(['pointerleave', 'pointercancel'])('ignores %s from another row or pointer', (type) => {
		const { bundle, items, mount } = list()
		const { plugin, changes } = track(bundle)
		const first = mount(items[0]).node
		const second = mount(items[1]).node

		pointer(first)
		pointer(second, type)
		pointer(first, type, null, 'pen', 2)

		expect(plugin.hovered).toBe(items[0])
		expect(changes).toHaveLength(1)

		pointer(first, 'pointerenter', null, 'pen', 2)
		pointer(first, type)

		expect(plugin.hovered).toBe(items[0])
		expect(changes).toHaveLength(1)

		const end = pointer(first, type, null, 'pen', 2)

		expect(plugin.hovered).toBeNull()
		expect(changes[1].event).toBe(end)
	})

	it('restores a containing row on child leave without waiting for another enter', () => {
		const { bundle, items, mount } = list()
		const { changes } = track(bundle)
		const parent = mount(items[0]).node
		const child = parent.appendChild(mount(items[1]).node)
		const label = parent.appendChild(document.createTextNode('Parent'))

		pointer(parent)
		pointer(child, 'pointercancel')
		pointer(child)
		const leave = pointer(child, 'pointerleave', label)

		expect(changes.map(({ newValue }) => newValue?.text)).toEqual(['a', 'b', 'a'])
		expect(changes[2].event).toBe(leave)

		items[1].disabled = true
		pointer(child)
		pointer(child, 'pointerleave', parent)

		expect(changes.slice(-2).map(({ newValue }) => newValue?.text ?? null)).toEqual([null, 'a'])
	})

	it('ignores touch and disabled rows, and clears on cancellation, disabling or hiding', () => {
		const { bundle, items, mount } = list()
		const { changes } = track(bundle)
		const { node } = mount(items[0])

		pointer(node, 'pointerenter', null, 'touch')
		items[0].disabled = true
		pointer(node)

		expect(changes).toHaveLength(0)

		items[0].disabled = false
		pointer(node, 'pointerenter', null, 'pen')
		pointer(node, 'pointercancel', null, 'touch')
		const cancel = pointer(node, 'pointercancel', null, 'pen')
		pointer(node)
		items[0].disabled = true
		items[0].disabled = false
		pointer(node)
		items[0].visible = false

		expect(changes.map(({ newValue }) => newValue?.text ?? null)).toEqual([
			'a',
			null,
			'a',
			null,
			'a',
			null,
		])
		expect(changes[1].event).toBe(cancel)
		expect(changes[3].event).toBeNull()
		expect(changes[5].event).toBeNull()
	})

	it('keeps identity across moves and resets once when a row is removed without a pointer event', () => {
		const { bundle, plain, items, mount } = list()
		const { changes, plugin } = track(bundle)
		const item = items[1]
		const row = mount(item)

		pointer(row.node)
		plain.move(item, 0)

		expect(plugin.hovered).toBe(item)
		expect(changes).toHaveLength(1)

		plain.remove(item)
		row.release()
		pointer(row.node)

		expect(changes).toHaveLength(2)
		expect(changes[1].oldValue).toBe(item)
		expect(changes[1].newValue).toBeNull()
		expect(changes[1].event).toBeNull()
	})

	it('forgets recycled virtual roots, including a replacement registered before release', () => {
		const { bundle, items, mount, draw } = list()
		const { plugin, changes } = track(bundle)
		const item = items[0]

		draw.useStrategy(new TWindowStrategy())
		draw.notifyViewport({ top: 0, bottom: 30, step: 30 })

		const first = mount(item)
		pointer(first.node)
		first.release()
		pointer(first.node)

		expect(plugin.hovered).toBeNull()

		const second = mount(item)
		pointer(second.node)
		const third = mount(item)
		second.release()
		pointer(second.node)

		expect(plugin.hovered).toBeNull()

		pointer(third.node)
		const replacement = document.createElement('div')
		third.root.element = replacement
		pointer(third.node)
		pointer(replacement)

		expect(plugin.hovered).toBe(item)
		expect(changes.map(({ newValue }) => newValue?.uid ?? null)).toEqual([
			item.uid,
			null,
			item.uid,
			null,
			item.uid,
			null,
			item.uid,
		])
	})

	it('installs only on the chosen list and detaches on removal and destruction', () => {
		const active = list()
		const plain = list()
		const row = active.mount(active.items[0])
		const detach = vi.spyOn(row.node, 'removeEventListener')
		const unsubscribe = vi.spyOn(active.registry.events, 'off')
		const other = plain.mount(plain.items[0])
		const on = vi.spyOn(plain.registry.events, 'on')
		const listen = vi.spyOn(other.node, 'addEventListener')
		const { changes } = track(active.bundle)

		pointer(other.node)
		expect(changes).toHaveLength(0)
		expect(on).not.toHaveBeenCalled()
		expect(listen).not.toHaveBeenCalled()

		pointer(row.node)
		active.bundle.remove(TListPointerPlugin)
		pointer(row.node)
		pointer(active.mount(active.items[1]).node)

		expect(changes.map(({ newValue }) => newValue?.text ?? null)).toEqual(['a', null])
		expect(changes[1].event).toBeNull()
		expect(detach.mock.calls.map(([type]) => type)).toEqual([
			'pointerenter',
			'pointerleave',
			'pointercancel',
		])
		expect(unsubscribe.mock.calls.map(([name]) => name)).toEqual([
			'bundle:registered',
			'bundle:unregistered',
		])

		const next = track(active.bundle)
		pointer(row.node)
		active.bundle.destroy()
		pointer(row.node)

		expect(next.changes.map(({ newValue }) => newValue?.text ?? null)).toEqual(['a', null])
		expect(next.changes[1].event).toBeNull()
		expect(changes).toHaveLength(2)
	})

	it('also follows Select options mounted outside the owner root', () => {
		const owner = new TSelect()
		const { engine } = new TSelectCollectionFacade({ items: [{ value: 'option' }] }, { owner })
		const { bundle, registry, mount } = createRegistry(owner)
		const item = engine.extensions.batch.items[0]

		registry.bindEngine(engine)

		const plugin = required(bundle.use(TListPointerPlugin).get(TListPointerPlugin))
		const row = mount(item)

		pointer(row.node)

		expect(plugin.hovered).toBe(item)
	})
})
