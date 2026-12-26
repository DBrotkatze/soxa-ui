import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, shallowRef, type Component } from 'vue'
import { renderToString } from '@vue/server-renderer'
import {
	createEngine,
	createEngineListBox,
	createEngineTabs,
	TAccordionItem,
	TBreadcrumbsItem,
	TListBox,
	TListBoxItem,
	TMenuItem,
	TRadioGroupItem,
	TSelectItem,
	TStepperItem,
	TTabs,
	TTabsItem,
	TTagsItem,
	TToggleGroupItem,
} from '@soxa-ui/core'
import {
	Accordion,
	Breadcrumbs,
	ListBox,
	Menu,
	RadioGroup,
	Select,
	Stepper,
	Tabs,
	Tags,
	ToggleGroup,
} from '@soxa-ui/vue'

const collections: ReadonlyArray<{
	name: string
	component: Component
	create: (value: string) => { rendered: boolean }
	selector: string
	open?: boolean
}> = [
	{
		name: 'Tabs',
		component: Tabs,
		create: (value) => new TTabsItem({ value, text: value }),
		selector: '[role=tab]',
	},
	{
		name: 'ListBox',
		component: ListBox,
		create: (value) => new TListBoxItem({ value, text: value }),
		selector: '[role=option]',
	},
	{
		name: 'Accordion',
		component: Accordion,
		create: (value) => new TAccordionItem({ value, text: value }),
		selector: '.so-accordion-item',
	},
	{
		name: 'Tags',
		component: Tags,
		create: (value) => new TTagsItem({ value, text: value }),
		selector: '.so-tags-item',
	},
	{
		name: 'RadioGroup',
		component: RadioGroup,
		create: (value) => new TRadioGroupItem({ value }),
		selector: '.so-radio-group-item',
	},
	{
		name: 'ToggleGroup',
		component: ToggleGroup,
		create: (value) => new TToggleGroupItem({ text: value }),
		selector: '.so-toggle-group-item',
	},
	{
		name: 'Stepper',
		component: Stepper,
		create: (value) => new TStepperItem({ value, text: value }),
		selector: '.so-stepper-item',
	},
	{
		name: 'Breadcrumbs',
		component: Breadcrumbs,
		create: (value) => new TBreadcrumbsItem({ text: value }),
		selector: '.so-breadcrumbs-item',
	},
	{
		name: 'Select',
		component: Select,
		create: (value) => new TSelectItem({ value, text: value }),
		selector: '[role=option]',
		open: true,
	},
	{
		name: 'Menu',
		component: Menu,
		create: (value) => new TMenuItem({ value, text: value }),
		selector: '[role=menuitem]',
		open: true,
	},
]

describe('mounted controllers in shallowRef without trackBy', () => {
	it.each(collections)(
		'$name loses the retained row when its neighbour is removed',
		async ({ component, create, selector, open }) => {
			const a = create('A')
			const b = create('B')
			const items = shallowRef([a, b])
			const engine = createEngine()
			const { batch, plain } = engine.extensions
			const host = defineComponent({
				render: () => h(component, { engine, items: items.value, ...(open && { open }) }),
			})
			const rows = () => [...document.querySelectorAll(selector)]
			const wrapper = mount(host, { attachTo: document.body })

			try {
				await nextTick()

				// A closed panel would leave both models without an item context.
				expect(rows()).toHaveLength(2)
				expect(batch.items[0]).toBe(a)
				expect(batch.items[1]).toBe(b)
				expect(b.rendered).toBe(true)

				const node = rows()[1]
				const removed: object[] = []

				plain.events.on('item:removed', ({ item }) => removed.push(item))

				items.value = [b]
				await nextTick()

				expect(batch.items).toHaveLength(1)
				expect(batch.items[0]).toBe(b)

				// Stage A should remove only A and preserve the rendered node for B.
				expect(removed).toHaveLength(2)
				expect(removed[0]).toBe(a)
				expect(removed[1]).toBe(b)
				expect(b.rendered).toBe(false)
				expect(node.isConnected).toBe(false)
				expect(rows()).toHaveLength(0)
			} finally {
				wrapper.unmount()
			}
		},
	)
})

const items = [{ value: 'a', text: 'Original' }]

describe.each([
	{
		name: 'Tabs',
		component: Tabs,
		selector: '[role=tab]',
		create: () => createEngineTabs({ owner: new TTabs(), items }),
	},
	{
		name: 'ListBox',
		component: ListBox,
		selector: '[role=option]',
		create: () => createEngineListBox({ owner: new TListBox(), items }),
	},
])('$name with an external owner, without initial', ({ component, selector, create }) => {
	it('SSR displaces the live owner and leaves it displaced after a client remount', async () => {
		const engine = create()
		const owner = engine.options.get('owner')
		const item = engine.extensions.batch.items[0]
		const ownerView: Component = component
		const host = defineComponent({ render: () => h(ownerView, { engine }) })
		const live = mount(ownerView, { props: { engine, ctrl: owner } })

		try {
			expect(owner).toBeDefined()
			expect(engine.options.get('owner')).toBe(owner)
			expect(live.get(selector).text()).toBe('Original')

			const html = await renderToString(createSSRApp(host))
			const server = document.createElement('div')
			server.innerHTML = html

			const afterServer = engine.options.get('owner')

			expect(server.querySelector(selector)?.textContent).toBe('Original')
			expect(engine.extensions.batch.items[0]).toBe(item)
			expect(afterServer).toBeDefined()
			expect(afterServer).not.toBe(owner)

			const wrapper = mount(host)

			try {
				expect(wrapper.get(selector).text()).toBe('Original')
				expect(engine.options.get('owner')).toBeDefined()
				expect(engine.options.get('owner')).not.toBe(afterServer)
				expect(engine.extensions.batch.items[0]).toBe(item)
			} finally {
				wrapper.unmount()
			}

			expect(engine.options.get('owner')).toBe(afterServer)
			expect(live.get(selector).text()).toBe('Original')
		} finally {
			live.unmount()
		}
	})
})
