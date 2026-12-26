import { describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { TButton, TCheckBox, TInput, TListBoxItem, TSwitch, TTabsItem } from '@soxa-ui/core'
import { Button, CheckBox, Input, ListBox, Switch, Tabs } from '@soxa-ui/react'
import { find } from './mount'
import { transition } from './lifecycle-transition'

function example<
	T extends {
		disabled: boolean
		events: { on(event: 'change:disabled', handler: () => void): void }
	},
>(
	ctrl: T,
	selector: string,
	view: (key: string, props: { ctrl: T; disabled: boolean }) => ReactElement,
) {
	const changes = vi.fn()

	ctrl.events.on('change:disabled', changes)

	return {
		render: (disabled: boolean) => view(disabled ? 'new' : 'live', { ctrl, disabled }),
		read: () => ({ disabled: ctrl.disabled, events: changes.mock.calls.length }),
		node: (container: Element) => find(container, selector, HTMLElement),
	}
}

const cases = [
	{
		name: 'Button',
		create: () =>
			example(new TButton(), 'button', (key, props) => <Button key={key} {...props} />),
	},
	{
		name: 'Input',
		create: () =>
			example(new TInput(), 'input', (key, props) => <Input key={key} {...props} />),
	},
	{
		name: 'CheckBox',
		create: () =>
			example(new TCheckBox(), 'input', (key, props) => <CheckBox key={key} {...props} />),
	},
	{
		name: 'Switch',
		create: () =>
			example(new TSwitch(), 'input', (key, props) => <Switch key={key} {...props} />),
	},
	{
		name: 'Tabs.Item',
		create: () =>
			example(new TTabsItem({ value: 'a', text: 'A' }), '[role=tab]', (key, props) => (
				<Tabs>
					<Tabs.Item key={key} {...props} />
				</Tabs>
			)),
	},
	{
		name: 'ListBox.Item',
		create: () =>
			example(new TListBoxItem({ value: 'a', text: 'A' }), '[role=option]', (key, props) => (
				<ListBox>
					<ListBox.Item key={key} {...props} />
				</ListBox>
			)),
	},
]

function disabledInDom(node: Element) {
	return node.hasAttribute('disabled') || node.getAttribute('aria-disabled') === 'true'
}

describe.each(cases)('$name with an external controller', ({ create }) => {
	it('SSR emits a change on the original controller', () => {
		const { read, render, node } = create()

		expect(read()).toEqual({ disabled: false, events: 0 })

		const html = renderToString(render(true))
		const server = document.createElement('div')
		server.innerHTML = html

		expect(disabledInDom(node(server))).toBe(true)

		// Stage B should leave the controller untouched while producing the same HTML.
		expect(read()).toEqual({ disabled: true, events: 1 })
	})

	it('a pending replacement disables the live node even after cancellation', async () => {
		const { read, render, node } = create()
		let live: HTMLElement | undefined

		expect(read()).toEqual({ disabled: false, events: 0 })

		const states = await transition(render(false), render(true), (container) => {
			const element = node(container)
			live ??= element

			return { ...read(), sameNode: element === live, dom: disabledInDom(element) }
		})

		// Stage B should move the single notification to acceptance.
		expect(states).toEqual({
			before: { sameNode: true, disabled: false, dom: false, events: 0 },
			suspended: { sameNode: true, disabled: true, dom: true, events: 1 },
			cancelled: { sameNode: true, disabled: true, dom: true, events: 1 },
			accepted: { sameNode: false, disabled: true, dom: true, events: 1 },
		})
	})
})
