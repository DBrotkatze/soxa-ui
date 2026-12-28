import { expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { defineComponent, h } from 'vue'
import type { IListBoxItem, TPluginEvent } from '@soxa-ui/core'
import { TListPointerPlugin, TPluginBundle } from '@soxa-ui/plugins'
import { ListPointerPluginDescriptor } from '@soxa-ui/setup'
import { ListBox, Virtual } from '@soxa-ui/vue'
import { render } from './render'
import '@soxa-ui/theme-oren'

function mount(virtual = false) {
	const changes: Array<string | null> = []
	const events: TPluginEvent[] = []
	const items = Array.from({ length: virtual ? 1000 : 2 }, (_, index) => ({
		text: String(index),
		value: index,
	}))

	function attach(bundle: unknown) {
		if (!(bundle instanceof TPluginBundle)) throw new Error('Missing list bundle')

		const pointer = bundle
			.use(ListPointerPluginDescriptor.ctor)
			.get(TListPointerPlugin<IListBoxItem>)

		pointer?.events.on('change:hover', ({ newValue }) => changes.push(newValue?.text ?? null))
	}

	const list = () =>
		h(
			ListBox,
			{
				items,
				maxRows: 6,
				'onBundle:create': attach,
				'onPlugin:event': (event: TPluginEvent) => events.push(event),
			},
			{
				item: ({ text }: { text: string }) => h('span', [h('b', '•'), h('span', text)]),
			},
		)

	const host = render(
		defineComponent({
			render: () =>
				h('div', { style: { width: '340px' } }, [
					h('button', 'Outside'),
					virtual ? h(Virtual, list) : list(),
				]),
		}),
	)

	function find(selector: string, index = 0) {
		const node = host.querySelectorAll<HTMLElement>(selector)[index]

		if (!node) throw new Error(`Missing ${selector}`)

		return node
	}

	return { changes, events, find }
}

it('tracks the whole row from the empty edge across the slot and padding', async () => {
	const { changes, events, find } = mount()
	const outside = find('button')

	await userEvent.hover(outside)
	changes.length = 0
	events.length = 0

	const row = find('[role="option"]')
	const marker = find('b')
	const text = find('b + span')
	const { width, height, right } = row.getBoundingClientRect()

	expect(text.getBoundingClientRect().right).toBeLessThan(right - 20)

	await userEvent.hover(row, { position: { x: width - 10, y: height / 2 } })
	expect(changes).toEqual(['0'])

	await userEvent.hover(marker)
	await userEvent.hover(text)
	await userEvent.hover(row, { position: { x: 3, y: height / 2 } })

	expect(changes).toEqual(['0'])

	await userEvent.hover(find('[role="option"]', 1))
	await userEvent.hover(outside)

	expect(changes).toEqual(['0', '1', null])
	expect(events.map(({ name }) => name)).toEqual(Array(3).fill('listPointer:change:hover'))
	expect(events[1].args[0]).toMatchObject({
		oldValue: { text: '0' },
		newValue: { text: '1' },
		event: { type: 'pointerenter' },
	})
})

it('clears hover in the actual gap between two rows', async () => {
	const { changes, find } = mount()
	const list = find('[role="listbox"]')
	const first = find('[role="option"]')
	const second = find('[role="option"]', 1)

	await userEvent.hover(find('button'))
	changes.length = 0

	const { bottom } = first.getBoundingClientRect()
	const { top } = second.getBoundingClientRect()
	const box = list.getBoundingClientRect()

	expect(top - bottom).toBeGreaterThan(1)

	await userEvent.hover(first)
	await userEvent.hover(list, { position: { x: box.width / 2, y: (bottom + top) / 2 - box.top } })

	expect(changes).toEqual(['0', null])

	await userEvent.hover(second)

	expect(changes).toEqual(['0', null, '1'])
})

it('releases the hovered virtual row and tracks it again when it returns', async () => {
	const { changes, find } = mount(true)
	const list = find('[role="listbox"]')

	await userEvent.hover(find('button'))
	await expect.poll(() => list.scrollHeight > list.clientHeight).toBe(true)
	changes.length = 0

	const first = find('[role="option"]')
	await userEvent.hover(first)

	expect(changes).toEqual(['0'])

	list.scrollTop = list.scrollHeight
	await expect.poll(() => first.isConnected).toBe(false)
	expect(changes[1]).toBeNull()

	await userEvent.hover(find('button'))
	list.scrollTop = 0
	await expect.poll(() => find('[role="option"]').textContent).toContain('•0')

	await userEvent.hover(find('[role="option"]'))
	expect(changes.slice(-2)).toEqual([null, '0'])
})
