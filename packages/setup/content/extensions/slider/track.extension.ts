/**
 * Connect each Slider.Item to its track before the engine accepts this mount.
 */
import { TCollectionInitialPartPlugin } from '@soxa-ui/plugins'
import type { ISlider, TSliderItemCollectionFacade } from '@soxa-ui/core'
import type { TInstanceContext } from '../../../protected/adapter/context'
import type { IElevatorKey } from '../../../protected/adapter/elevator'
import type { ICollectionExtensionOptions } from '../collection'

const TRACK: IElevatorKey<ISlider> = { name: 'soxa:slider-track' }

/** An external engine can still belong to the previous mount while this track is rendered. */
export class TSliderTrackExtension {
	constructor(context: TInstanceContext<ISlider>, { elevator }: ICollectionExtensionOptions) {
		elevator(TRACK).down(context.instance)
	}
}

/** Give each mounted fill the scale of its own track. Membership stays with the collection. */
export class TSliderRangeExtension {
	constructor(
		context: TInstanceContext<TSliderItemCollectionFacade>,
		{ elevator }: ICollectionExtensionOptions,
	) {
		const slider = context.instance.adapters?.slider
		const track = elevator(TRACK).up()

		if (!slider || !track) return

		slider.bindTrack(track)

		const mount = context.bundle?.get(TCollectionInitialPartPlugin)?.pluginMount
		if (!mount || mount.accepted) return

		const classes = slider.inheritedClasses
		if (classes) mount.patch('classes', { ...classes, length: classes.length })
	}
}
