// @vitest-environment jsdom

import { expect, expectTypeOf, it, vi } from 'vitest'
import { TComponentView, TListBox, TListBoxItem } from '@soxa-ui/core'
import type { TPluginEvent } from '@soxa-ui/core'
import {
	TCollectionBundlesPlugin,
	TElementPlugin,
	TListPointerPlugin,
	TPluginBundle,
} from '@soxa-ui/plugins'
import type { IPluginBundle, TListPointerChange } from '@soxa-ui/plugins'
import {
	CollectionBundlesPluginDescriptor,
	ComponentViewDescriptor,
	createAdapterContext,
	defineComponent,
	ListBoxDescriptor,
	ListPointerPluginDescriptor,
	usePlugins,
} from '@soxa-ui/setup'
import type { DescriptorAllEvents, TEventSink } from '@soxa-ui/setup'
import { CallbackProfile, required } from './helpers'

function enter(bundle: IPluginBundle) {
	const item = new TListBoxItem({ text: 'Apple' })
	const row = new TPluginBundle(item).use(TElementPlugin)
	const node = document.createElement('div')
	const event = new PointerEvent('pointerenter', { pointerType: 'mouse' })

	required(row.get(TElementPlugin), 'root').element = node
	required(bundle.get(TCollectionBundlesPlugin), 'registry').register(row, item)

	node.dispatchEvent(event)

	return { item, event, row }
}

it('exposes a typed hover event on an external collection descriptor', () => {
	const descriptor = defineComponent({
		ctor: TComponentView,
		extends: ComponentViewDescriptor(),
		plugins: [CollectionBundlesPluginDescriptor, ListPointerPluginDescriptor],
	})

	type THover = DescriptorAllEvents<typeof descriptor>['listPointer:change:hover']
	expectTypeOf<Parameters<THover>[0]['event']>().toEqualTypeOf<PointerEvent | null>()

	const context = createAdapterContext(descriptor, {})
	const emit = vi.fn<TEventSink>()
	const binding = context.connect(CallbackProfile)

	binding.events.listen(emit)

	const { item, event, row } = enter(required(context.bundle, 'bundle'))

	expect(binding.surface.exportEvents).toContain('onListPointerChangeHover')
	expect(emit).toHaveBeenCalledWith('onListPointerChangeHover', [
		{ oldValue: null, newValue: item, event },
	])

	context.destroy()
	row.destroy()
})

it('forwards registered hover changes through plugin:event until owner teardown', ({
	onTestFinished,
}) => {
	const dispose = usePlugins(TListBox, [ListPointerPluginDescriptor])
	onTestFinished(dispose)

	const ctrl = new TListBox()
	const context = createAdapterContext(ListBoxDescriptor(), { ctrl })
	const bundle = required(context.bundle, 'bundle')
	const pointer = required(bundle.get(TListPointerPlugin), 'pointer')
	const changes: TListPointerChange[] = []
	const events: TPluginEvent[] = []

	ctrl.events.on('plugin:event', (event) => events.push(event))
	pointer.events.on('change:hover', (change) => changes.push(change))

	const { item, event, row } = enter(bundle)

	expect(events).toHaveLength(1)
	expect(events[0].name).toBe('listPointer:change:hover')
	expect(events[0].args[0]).toBe(changes[0])
	expect(changes[0].oldValue).toBeNull()
	expect(changes[0].newValue).toBe(item)
	expect(changes[0].event).toBe(event)

	context.destroy()
	row.destroy()

	expect(events).toHaveLength(1)
	expect(changes).toHaveLength(2)
	expect(changes[1].oldValue).toBe(item)
	expect(changes[1].newValue).toBeNull()
	expect(changes[1].event).toBeNull()
})
