import { baseExtensions } from '../../../base/collection/create/internal'
import { TSliderItem } from '../item/item.class'
import type { ISliderItem } from '../item/types'
import { TSliderExtension } from './extensions/slider/slider.extension'

export function sliderExtensions() {
	return { ...baseExtensions<ISliderItem>(TSliderItem), slider: () => new TSliderExtension() }
}
