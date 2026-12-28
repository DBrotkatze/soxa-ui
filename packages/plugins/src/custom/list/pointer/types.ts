import type { IComponentView, TValuePayload } from '@soxa-ui/core'
import type { TPluginEvents } from '../../../base'

/**
 * A direct transition between two rows has both values. Each model's uid
 * stays stable across reordering. No row under the pointer is represented by null.
 */
export type TListPointerChange<TItem extends IComponentView<any, any> = IComponentView> =
	TValuePayload<TItem | null> & {
		/**
		 * The destination's pointerenter, pointerleave on exit or return to an ancestor,
		 * pointercancel on cancellation, or null for a lifecycle reset.
		 */
		event: PointerEvent | null
	}

export type TListPointerPluginEvents<TItem extends IComponentView<any, any> = IComponentView> =
	TPluginEvents & {
		'change:hover': (change: TListPointerChange<TItem>) => void
	}
