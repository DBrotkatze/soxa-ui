import { expect, it, vi } from 'vitest'
import { TButton } from '@soxa-ui/core'
import { TPluginMount } from '@soxa-ui/plugins'
import {
	ButtonDescriptor,
	CommonProfile,
	createAdapterContext,
	type IAdapterPreparation,
} from '@soxa-ui/setup'

const props = { text: 'Next', disabled: true, visible: false, aria_label: 'Next action' }

it('a plugin mount alone lets the seed reach the external controller before completion', () => {
	const ctrl = new TButton({ text: 'Live' })
	const change = vi.fn()
	const mount = new TPluginMount()
	const order: string[] = []
	const preparation: IAdapterPreparation = {
		prepare: (_, input) => ({
			options: { ...input, pluginMount: mount },
			complete: () => order.push('complete'),
		}),
	}

	ctrl.events.on('change:disabled', () => order.push('disabled'))
	mount.defer(change)

	const context = createAdapterContext(ButtonDescriptor(), { ctrl, props }, { preparation })

	expect(order).toEqual(['disabled', 'complete'])
	expect(mount.accepted).toBe(false)
	expect(change).not.toHaveBeenCalled()

	context.destroy()

	expect(ctrl.disabled).toBe(true)
	expect(ctrl.text).toBe('Next')
	expect(change).not.toHaveBeenCalled()
})

/** Withhold the inputs from both seed and the initial input memory. */
function attempt(ctrl: TButton, inputs: typeof props) {
	const mount = new TPluginMount()
	const preparation: IAdapterPreparation = {
		prepare: (_, input) => ({
			options: { ...input, props: {}, pluginMount: mount },
			complete: (context) => context.events.on('attach', () => mount.accept()),
		}),
	}
	const context = createAdapterContext(
		ButtonDescriptor(),
		{ ctrl, props: inputs },
		{ preparation },
	)
	const link = context.connect(CommonProfile)

	mount.defer(() => link.inputs.full(inputs))

	return { context, link }
}

it('deferring full isolates two attempts but the pending snapshot still describes the old button', () => {
	const ctrl = new TButton({ text: 'Live' })
	const changes = vi.fn()

	ctrl.events.on('change:disabled', changes)

	const discarded = attempt(ctrl, { ...props, text: 'Discarded' })
	const accepted = attempt(ctrl, props)

	try {
		for (const { link } of [discarded, accepted]) {
			expect(link.state.getSnapshot()).toMatchObject({
				text: 'Live',
				disabled: false,
				visible: true,
			})
		}

		discarded.context.destroy()

		expect(ctrl.text).toBe('Live')
		expect(ctrl.disabled).toBe(false)
		expect(ctrl.visible).toBe(true)
		expect(changes).not.toHaveBeenCalled()

		accepted.context.attach()
		accepted.link.inputs.full(props)

		expect(ctrl.text).toBe('Next')
		expect(ctrl.visible).toBe(false)
		expect(ctrl.disabled).toBe(true)
		expect(ctrl.aria.get('aria-label')).toBe('Next action')
		expect(changes).toHaveBeenCalledTimes(1)
	} finally {
		accepted.context.destroy()
		discarded.context.destroy()
	}
})

it('an independent model renders explicit inputs but loses an omitted controller value', () => {
	const ctrl = new TButton({ text: 'Live' })
	const preparation: IAdapterPreparation = {
		prepare: (_, input) => ({ options: { ...input, ctrl: undefined } }),
	}

	const context = createAdapterContext(
		ButtonDescriptor(),
		{ ctrl, props: { disabled: true } },
		{ preparation },
	)

	try {
		const snapshot = context.connect(CommonProfile).state.getSnapshot()

		expect(snapshot.disabled).toBe(true)
		expect(snapshot.text).not.toBe(ctrl.text)
		expect(ctrl.disabled).toBe(false)
		expect(ctrl.text).toBe('Live')
	} finally {
		context.destroy()
	}
})

it('replaying full is not equivalent to seed for explicit defaults', () => {
	const given = { ...props, disabled: false }
	const direct = new TButton({ disabled: true })
	const deferred = new TButton({ disabled: true })
	const ordinary = createAdapterContext(ButtonDescriptor(), { ctrl: direct, props: given })
	const delayed = attempt(deferred, given)

	try {
		ordinary.attach()
		delayed.context.attach()

		expect(direct.disabled).toBe(true)
		expect(deferred.disabled).toBe(false)
	} finally {
		ordinary.destroy()
		delayed.context.destroy()
	}
})

it('a model from getProps preserves omitted text but cannot predict a consumer veto', () => {
	const ctrl = new TButton({ text: 'Live' })
	const veto = vi.fn()
	const inputs = { disabled: true }

	ctrl.events.on('change:disabled:before', (event) => {
		veto()
		event.preventDefault()
	})

	const preview = createAdapterContext(ButtonDescriptor(), {
		ctrl: new TButton(ctrl.getProps()),
		props: inputs,
	})

	try {
		const state = preview.connect(CommonProfile).state.getSnapshot()

		expect(state).toMatchObject({ text: 'Live', disabled: true })
		expect(ctrl.disabled).toBe(false)
		expect(veto).not.toHaveBeenCalled()
	} finally {
		preview.destroy()
	}

	const accepted = createAdapterContext(ButtonDescriptor(), { ctrl, props: inputs })

	try {
		accepted.attach()

		expect(veto).toHaveBeenCalledTimes(1)
		expect(ctrl.disabled).toBe(false)
	} finally {
		accepted.destroy()
	}
})
