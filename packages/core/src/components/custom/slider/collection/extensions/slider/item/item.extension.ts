import { TClasses } from '../../../../../../../common'
import { TBaseItemExtension } from '../../../../../../base/collection'
import type { TBaseItemEventsExtension } from '../../../../../../base/collection'
import type { ISlider, TSliderStyle } from '../../../../types'
import type { ISliderItem } from '../../../../item/types'
import type { TSliderItemExtensionEvents } from '../../../types'
import type { TSliderExtension } from '../slider.extension'

export class TSliderItemExtension extends TBaseItemExtension<
	ISliderItem,
	TSliderExtension,
	TBaseItemEventsExtension & TSliderItemExtensionEvents
> {
	private _track?: ISlider

	/** Each item context follows its own track until the context releases its event relays. */
	bindTrack(track: ISlider): void {
		this._track = track
		this.events.relay(track.events, ['change:ranges'])
	}

	/** A prepared item can still have the modifiers of its previous mount. */
	get inheritedClasses(): string[] | undefined {
		const item = this._item
		const track = this._track

		if (!track || (track.size === item.size && track.variant === item.variant)) return

		const classes = new TClasses(item.classes.base, item.classes.toArray().slice(1))

		for (const key of ['size', 'variant'] as const) {
			if (item[key] !== track[key]) {
				classes.swap({
					prefix: '--' + key + '-',
					oldValue: item[key],
					newValue: track[key],
				})
			}
		}

		return classes.toArray()
	}

	get style(): TSliderStyle {
		return this._track?.styleForRange?.(this._item) ?? {}
	}
}
