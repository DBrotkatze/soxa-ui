import { describe, expect, expectTypeOf, it } from 'vitest'
import { TButton, TComponent } from '@soxa-ui/core'
import {
	TBasePlugin,
	type TPluginOwnerProps,
	type IPluginContext,
	type TPluginEvents,
} from '@soxa-ui/plugins'
import {
	defineComponent,
	definePlugin,
	type DescriptorAllEvents,
	type DescriptorPluginOutputs,
	type DescriptorPluginProps,
	type DescriptorProps,
} from '@soxa-ui/setup'

class TOwnerPlugin extends TBasePlugin<object, TPluginEvents & { ready: (id: string) => void }> {
	declare input: TPluginOwnerProps<this>
	declare readonly output: TPluginOwnerProps<this>

	override install(ctx: IPluginContext, options?: { enabled: boolean }): void {
		super.install(ctx, options)
	}
}

const OwnerPluginDescriptor = definePlugin({
	ctor: TOwnerPlugin,
	namespace: 'owner',
	contribution: {
		props: { input: { type: Object }, output: { type: Object, protected: true } },
		events: ['ready'],
	},
})

describe('plugin owner inference', () => {
	it('binds inherited inputs and outputs to the final constructor and keeps installation options', () => {
		const configured = OwnerPluginDescriptor.with({ enabled: true })
		const parent = defineComponent({ ctor: TComponent, plugins: [configured] })
		const child = defineComponent({ extends: parent, ctor: TButton })
		const inherited = defineComponent({ extends: child })

		type ButtonProps = DescriptorProps<typeof child>

		expectTypeOf<DescriptorPluginProps<typeof parent>['owner_input']>().toEqualTypeOf<
			DescriptorProps<typeof parent> | undefined
		>()
		expectTypeOf<DescriptorPluginProps<typeof child>['owner_input']>().toEqualTypeOf<
			ButtonProps | undefined
		>()
		expectTypeOf<
			DescriptorPluginOutputs<typeof inherited>['owner_output']
		>().toEqualTypeOf<ButtonProps>()
		expectTypeOf<DescriptorAllEvents<typeof child>['owner:ready']>().toEqualTypeOf<
			(id: string) => void
		>()
		expectTypeOf<Parameters<typeof OwnerPluginDescriptor.with>[0]>().toEqualTypeOf<{
			enabled: boolean
		}>()

		expect(inherited.plugins[0]).toBe(configured)
		expect(child.plugins[0].options).toEqual({ enabled: true })
	})
})
