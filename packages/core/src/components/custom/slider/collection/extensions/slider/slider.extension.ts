import { TBaseOwnerItemExtension, batchOf } from '../../../../../base/collection'
import type { IExtensionContext } from '../../../../../base/collection'
import type { ISlider } from '../../../types'
import type { ISliderItem } from '../../../item/types'
import type { TNoEvents } from '../../../../../../common'
import { TSliderItemExtension } from './item/item.extension'

const FIELD_CHANGES = ['change:value', 'change:disabled', 'change:present', 'change:name'] as const

/** Keeps the thumb fields in visible order even when an interval has no mounted view. */
export class TSliderExtension extends TBaseOwnerItemExtension<
	ISliderItem,
	TSliderItemExtension,
	TNoEvents,
	{ owner: ISlider }
> {
	readonly name = 'slider'

	constructor() {
		super(TSliderItemExtension)
	}

	override install(ctx: IExtensionContext<ISliderItem, { owner: ISlider }>): void {
		super.install(ctx)

		const batch = batchOf(ctx)

		ctx.options.watch('owner', (owner, scope) => {
			if (!owner) return

			const refresh = () => this.project(owner)
			const inherit = (item: ISliderItem) => {
				item.size = owner.size
				item.variant = owner.variant

				if (owner.disabled) item.disabled = true
			}

			const observe = (item: ISliderItem) => {
				inherit(item)

				for (const signal of FIELD_CHANGES) item.events.on(signal, refresh)
			}

			const release = (item: ISliderItem) => {
				for (const signal of FIELD_CHANGES) item.events.off(signal, refresh)
			}

			ctx.driver.valueOf().forEach(observe)
			scope.on(ctx.driver.events, 'item:added', ({ item }) => observe(item as ISliderItem))
			scope.on(ctx.driver.events, 'item:updated', ({ item }) => inherit(item as ISliderItem))
			scope.on(ctx.driver.events, 'item:removed', ({ item }) => release(item))

			const inheritStyle = () => ctx.driver.valueOf().forEach(inherit)
			scope.on(owner.events, 'change:size', inheritStyle)
			scope.on(owner.events, 'change:variant', inheritStyle)
			scope.on(owner.events, 'change:disabled', () => {
				for (const item of ctx.driver.valueOf()) item.disabled = owner.disabled
			})

			if (batch) scope.on(batch.events, 'change:shown', refresh)
			scope.on(owner.events, 'change:inverted', refresh)
			scope.on(owner.events, 'change:min', refresh)
			scope.on(owner.events, 'change:max', refresh)
			scope.on(owner.events, 'change:step', refresh)

			refresh()

			scope.add(() => {
				ctx.driver.valueOf().forEach(release)
				owner.setRanges?.([])
			})
		})
	}

	/** Read an external batch for the new slider without claiming the engine before mount. */
	project(owner: ISlider): void {
		owner.setRanges?.(batchOf(this._ctx)?.shown ?? [])
	}
}
