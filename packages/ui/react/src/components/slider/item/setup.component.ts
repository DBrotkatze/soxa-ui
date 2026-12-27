import {
	collectionInitialPrepared,
	TCollectionItemExtension,
	TSliderRangeExtension,
	SliderCollectionItemDescriptor,
	SliderItemDescriptor,
} from '@soxa-ui/setup'
import { useAdapter, useAdapterContext, useCollectionAdapter } from '../../../adapter'
import type { SliderItemProps } from './base.component'

export function useSetupSliderItem(props: SliderItemProps) {
	const {
		contexts: [adapter, item],
	} = useAdapterContext((create, elevator) => {
		const adapter = create(SliderItemDescriptor(), { ctrl: props.ctrl, props })

		const item = create(SliderCollectionItemDescriptor(), { props }, { bundle: adapter.bundle })
			.use(TCollectionItemExtension, { adapter, elevator })
			.use(TSliderRangeExtension, { elevator })

		return [adapter, item] as const
	})

	const binding = useCollectionAdapter(useAdapter(adapter, props), item, props)

	// A reused engine inherits the track's modifiers at commit. Prepared items already
	// have them in their snapshot, while an ordinary data item needs them on first render.
	if (!props.ctrl || collectionInitialPrepared(adapter)) return binding

	const classes = item.instance.adapters?.slider.inheritedClasses
	if (!classes) return binding

	const state: typeof binding.state = { ...binding.state, classes }

	return { ...binding, state }
}
