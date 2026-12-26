import { TOrderItemFacade } from '../../../../base/collection'
import type { TItemContext, TOrderItemFacadeEvents } from '../../../../base/collection'
import type {
	TSliderCollectionExtensions,
	TSliderItemExtensionEvents,
} from '../../collection/types'
import type { ISliderItem } from '../types'
import type { TSliderStyle } from '../../types'

/** Exposes the interval's position on the shared track. */
export class TSliderItemCollectionFacade extends TOrderItemFacade<
	ISliderItem,
	TSliderCollectionExtensions,
	TOrderItemFacadeEvents & TSliderItemExtensionEvents
> {
	override setContext(context: TItemContext<ISliderItem, TSliderCollectionExtensions>): void {
		super.setContext(context)
		this.events.relayAll(context.adapters.slider.events)
	}

	get slider_rangeStyle(): TSliderStyle {
		return this._context?.adapters.slider.style ?? {}
	}
}
