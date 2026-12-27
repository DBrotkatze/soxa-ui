import type {
	IBatchCollectionProps,
	ICollectionProps,
	ICollectionInitialProps,
	TBatchExtension,
	TCollectionEngine,
	TFactoryExtension,
	TMetaExtension,
	TOrderExtension,
	TPlainExtension,
	TUniqueExtension,
} from '../../../base/collection'
import type { ISlider, TSliderEvents } from '../types'
import type { ISliderItem, ISliderItemProps, TSliderInterval } from '../item/types'
import type { TSliderExtension } from './extensions/slider/slider.extension'

export type TSliderCollectionExtensions = {
	factory: TFactoryExtension<ISliderItem>
	unique: TUniqueExtension<ISliderItem>
	meta: TMetaExtension<ISliderItem>
	order: TOrderExtension<ISliderItem>
	plain: TPlainExtension<ISliderItem>
	batch: TBatchExtension<ISliderItem>
	slider: TSliderExtension
}

export type TSliderCollection = TCollectionEngine<
	ISliderItem,
	TSliderCollectionExtensions,
	{ owner: ISlider }
>
export type TSliderCollectionEngine = TCollectionEngine<any, any>

export interface ISliderCollectionProps
	extends
		ICollectionProps<TSliderCollectionEngine>,
		IBatchCollectionProps<ISliderItemProps, ISliderItem>,
		ICollectionInitialProps<TSliderInterval> {}

export type TSliderItemExtensionEvents = Pick<TSliderEvents, 'change:ranges'>
