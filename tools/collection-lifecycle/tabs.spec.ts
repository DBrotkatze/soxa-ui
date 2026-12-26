import { expect, it, vi } from 'vitest'
import {
	createEngineTabs,
	preparationOf,
	TFilterExtension,
	type ITabsItem,
	TPreparationExtension,
	TTabs,
	type TTabsCollection,
} from '@soxa-ui/core'
import { TPluginMount } from '@soxa-ui/plugins'
import {
	CommonProfile,
	TabsCollectionDescriptor,
	TabsCollectionItemDescriptor,
	TabsDescriptor,
	TabsItemDescriptor,
	TCollectionExtension,
	TCollectionItemExtension,
	TCollectionPreparation,
	collectionInitialState,
	createAdapterContext,
} from '@soxa-ui/setup'
import { childOf, elevatorOf, required } from '../../packages/setup/__tests__/helpers'

const items = [{ value: 'a', text: 'Original' }]
const next = [{ value: 'b', text: 'Replacement' }]

function assemble(engine: TTabsCollection, props: object) {
	const layer = childOf()
	const elevator = elevatorOf(layer)
	const preparation = new TCollectionPreparation(elevator)
	const inputs = { ...props, engine }
	const owner = createAdapterContext(TabsDescriptor(), { props: inputs }, { preparation })
	const facade = createAdapterContext(
		TabsCollectionDescriptor(),
		{ props: inputs, options: { owner: owner.instance, engine } },
		{ bundle: owner.bundle, preparation },
	).use(TCollectionExtension, { elevator })

	return { owner, facade, layer, preparation }
}

it('rollback releases the ordinary assembly after its writes have become visible', () => {
	const live = new TTabs()
	const engine = createEngineTabs({ owner: live, items })
	const { batch, plain } = engine.extensions
	const changes: string[] = []

	engine.use(new TPreparationExtension())

	plain.events.on('item:removed', ({ item }) => changes.push('remove ' + item.value))
	plain.events.on('item:added', ({ item }) => changes.push('add ' + item.value))

	const { owner, facade, preparation } = assemble(engine, { items: next })
	const release = vi.fn(() => owner.destroy())

	// An ordinary assembly has no initial source, so request the same underlying receipt directly.
	expect(preparation.pending([owner, facade], release)).toBeUndefined()

	const registry = required(preparationOf(engine), 'preparation')
	const receipt = registry.prepare({ timeout: 1000, rollback: release })

	expect(engine.options.get('owner')).toBe(live)
	expect(changes).toEqual(['remove a', 'add b'])

	receipt.rollback()
	receipt.rollback()

	expect(release).toHaveBeenCalledTimes(1)
	expect(engine.options.get('owner')).toBe(live)
	expect(batch.items.map((item) => item.value)).toEqual(['b'])
	expect(changes).toEqual(['remove a', 'add b'])
})

it('a plugin mount still seeds a data item before its facade attaches', () => {
	const engine = createEngineTabs({ items })
	const { owner, facade, layer } = assemble(engine, {})
	const ctrl = engine.extensions.batch.items[0]
	const changes = vi.fn()
	const pluginMount = new TPluginMount()
	const elevator = elevatorOf(childOf(layer))
	const preparation = new TCollectionPreparation(elevator)
	const props = { disabled: true }

	owner.attach()
	facade.attach()
	ctrl.events.on('change:disabled', changes)

	try {
		const adapter = createAdapterContext(
			TabsItemDescriptor(),
			{ ctrl, props, pluginMount },
			{ preparation },
		)

		createAdapterContext(
			TabsCollectionItemDescriptor(),
			{ props },
			{ bundle: adapter.bundle },
		).use(TCollectionItemExtension, { adapter, elevator })

		expect(pluginMount.accepted).toBe(false)
		expect(ctrl.disabled).toBe(true)

		adapter.destroy()

		expect(engine.extensions.batch.items[0]).toBe(ctrl)
		expect(ctrl.disabled).toBe(true)
		expect(changes).toHaveBeenCalledTimes(1)
	} finally {
		owner.destroy()
	}
})

it('initial projects item links but restricts new inputs and installs a persistent extension', () => {
	const live = new TTabs()
	const engine = createEngineTabs({ owner: live, items })
	const ctrl = engine.extensions.batch.items[0]
	const aria = ctrl.aria.toObject()
	const { owner, facade, layer, preparation } = assemble(engine, { initial: { items } })
	const child = new TCollectionPreparation(elevatorOf(childOf(layer)))

	try {
		expect(() =>
			createAdapterContext(
				TabsItemDescriptor(),
				{ ctrl, props: { initial: 0, disabled: true } },
				{ preparation: child },
			),
		).toThrow(/take disabled/)

		const item = createAdapterContext(
			TabsItemDescriptor(),
			{ ctrl, props: { initial: 0 } },
			{ preparation: child },
		)

		try {
			const link = item.connect(CommonProfile)
			const snapshot = collectionInitialState(item, link.state).getSnapshot()

			expect(snapshot.aria).toHaveProperty('aria-controls')
			expect(ctrl.aria.toObject()).toEqual(aria)
			expect(ctrl.disabled).toBe(false)
		} finally {
			item.destroy()
		}

		expect(engine.has('preparation')).toBe(false)

		const receipt = required(
			preparation.pending([owner, facade], () => owner.destroy()),
			'receipt',
		)

		expect(engine.has('preparation')).toBe(true)

		receipt.rollback()

		expect(engine.has('preparation')).toBe(true)
		expect(engine.options.get('owner')).toBe(live)
		expect(engine.extensions.batch.items[0]).toBe(ctrl)
		expect(ctrl.aria.toObject()).toEqual(aria)
	} finally {
		owner.destroy()
	}
})

it('a separate engine loses the application filter and sort order for incoming items', () => {
	const engine = createEngineTabs({ items })
	const filter = new TFilterExtension<ITabsItem>()
	const incoming = [
		{ value: 'c', text: 'C' },
		{ value: 'a', text: 'A' },
		{ value: 'b', text: 'B' },
	]

	engine.use(filter)
	filter.predicate = (item) => item.value !== 'b'
	engine.extensions.plain.events.on('items:query:before', (event) => {
		event.items = [...event.items].sort((a, b) => a.text.localeCompare(b.text))
	})

	const preview = assemble(createEngineTabs(), { items: incoming })

	try {
		expect(preview.facade.instance.shown.map((item) => item.value)).toEqual(['c', 'a', 'b'])
		expect(engine.extensions.batch.items.map((item) => item.value)).toEqual(['a'])
	} finally {
		preview.owner.destroy()
	}

	const accepted = assemble(engine, { items: incoming })

	try {
		accepted.owner.attach()
		accepted.facade.attach()

		expect(engine.extensions.batch.items.map((item) => item.value)).toEqual(['c', 'a', 'b'])
		expect(engine.extensions.batch.shown.map((item) => item.value)).toEqual(['a', 'c'])
	} finally {
		accepted.owner.destroy()
	}
})

it.each([{}, { items: [] }])(
	'the initial facade ignores %j but a later empty input clears it',
	(input) => {
		const engine = createEngineTabs({ items })
		const original = engine.extensions.batch.items[0]
		const { owner, facade } = assemble(engine, input)

		try {
			const link = facade.connect(CommonProfile)

			owner.attach()
			facade.attach()
			link.inputs.full(input)

			expect(engine.extensions.batch.items[0]).toBe(original)

			link.inputs.full({ items: next })

			expect(engine.extensions.batch.items[0].value).toBe('b')

			link.inputs.full({ items: [] })

			expect(engine.extensions.batch.items).toHaveLength(0)
		} finally {
			owner.destroy()
		}
	},
)
