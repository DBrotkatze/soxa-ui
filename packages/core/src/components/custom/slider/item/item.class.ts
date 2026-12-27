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

	/** Check both endpoints before a model or its owner's scale can consume them. */
	static assertValue(value: unknown): void {
		if (
			!Array.isArray(value) ||
			value.length !== 2 ||
			!Number.isFinite(value[0]) ||
			!Number.isFinite(value[1])
		) {
			throw new Error('Slider item value must contain two finite numbers.')
		}
	}

	constructor(props: Partial<ISliderItemProps> = {}) {
		if (props.value !== undefined) TSliderItem.assertValue(props.value)

		super(props)

		// Each interval owns its mutable pair, even when seeded from a frozen initial snapshot.
		this._value = [this._value[0], this._value[1]]

		this._classes.add('so-slider__range', false)
	}

	override get value(): TSliderInterval {
		return super.value
	}

	override set value(value: TSliderInterval) {
		TSliderItem.assertValue(value)

		super.value = [value[0], value[1]]
	}
}
