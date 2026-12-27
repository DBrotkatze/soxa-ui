import { TBatchCollectionFacade } from '../../../../base/collection'
import type { TCollectionFacadeOptions, TCollectionFacadeProps } from '../../../../base/collection'
import { completeEngine } from '../../../../base/collection/create/internal'
import type { ISlider } from '../../types'
import type { ISliderItem } from '../../item/types'
import { sliderExtensions } from '../factory'
import type { TSliderCollectionExtensions, TSliderCollectionEngine } from '../types'

/** Interval membership, order and keyed updates come from the batch facade. */
export class TSliderCollectionFacade extends TBatchCollectionFacade<
	ISliderItem,
	TSliderCollectionExtensions
> {
	constructor(
		props: TCollectionFacadeProps<ISliderItem> = {},
		options: TCollectionFacadeOptions<TSliderCollectionEngine, ISlider> = {},
	) {
		super(
			{},
			{ engine: completeEngine(options.engine, sliderExtensions()), owner: options.owner },
		)

		if (!options.engine) this.bindOwner()
		else if (options.owner) this.extensions.slider.project(options.owner)

		this.applyProps(props)
	}
}
