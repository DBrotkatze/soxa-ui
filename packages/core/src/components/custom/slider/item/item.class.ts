import { TValueControl } from '../../../base/value-control'
import type { ISliderItem, ISliderItemProps, TSliderInterval, TSliderItemEvents } from './types'

/** A pair of endpoints with one stable identity, even when another interval is removed. */
export class TSliderItem
	extends TValueControl<TSliderInterval, ISliderItemProps, TSliderItemEvents>
	implements ISliderItem
{
	static override baseClass = 'so-slider-item'

	static override defaultValues = {
		...TValueControl.defaultValues,
		tag: 'span',
		value: [0, 0] as TSliderInterval,
	}

	constructor(props: Partial<ISliderItemProps> = {}) {
		super(props)

		// Each unset interval owns its mutable pair.
		if (props.value === undefined) this._value = [...TSliderItem.defaultValues.value]

		this._classes.add('so-slider__range', false)
	}
}
