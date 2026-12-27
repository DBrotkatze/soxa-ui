import {
	TCollectionItemExtension,
	TSliderRangeExtension,
	SliderCollectionItemDescriptor,
	SliderItemDescriptor,
} from '@soxa-ui/setup'
import type { ISliderItem, TSliderItemCollectionFacade } from '@soxa-ui/core'
import {
	createWebcAdapterContext,
	joinBindings,
	useAdapter,
	useCollectionAdapter,
} from '../../../adapter'
import type { TBinding, TUpdateListener } from '../../../adapter'
import { createWebcElevator } from '../../../adapter/elevator/factory'

export function setupSliderItem(
	host: HTMLElement,
	ctrl: ISliderItem | undefined,
	props: Record<string, unknown>,
	onUpdate: TUpdateListener,
): TBinding<ISliderItem, TSliderItemCollectionFacade> {
	const elevator = createWebcElevator(host)
	const adapter = createWebcAdapterContext(host, SliderItemDescriptor(), { ctrl, props })

	const itemAdapter = createWebcAdapterContext(
		host,
		SliderCollectionItemDescriptor(),
		{ props },
		{ bundle: adapter.bundle },
	)
		.use(TCollectionItemExtension, { adapter, elevator })
		.use(TSliderRangeExtension, { elevator })

	const item = useCollectionAdapter(itemAdapter, host, onUpdate)
	const owner = useAdapter(adapter, host, onUpdate)

	return joinBindings(owner, item)
}
