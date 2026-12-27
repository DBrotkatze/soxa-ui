import { createComponentEngine } from '../../../base/collection/create/internal'
import type { TCreateEngineOptions } from '../../../base/collection'
import type { ISlider } from '../types'
import type { ISliderItem } from '../item/types'
import { sliderExtensions } from './factory'
import type { TSliderCollection } from './types'

/** Builds a reusable interval collection. An adapter can attach the owner later. */
export function createEngineSlider(
	options: TCreateEngineOptions<ISliderItem> & { owner?: ISlider } = {},
): TSliderCollection {
	return createComponentEngine(sliderExtensions(), options)
}
