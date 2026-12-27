/**
 * Descriptor carriers for initial collection owners and their ordinal parts.
 */
import { TCollectionInitialPlugin, TCollectionInitialPartPlugin } from '@soxa-ui/plugins'
import type { ICollectionInitialSource } from '@soxa-ui/plugins'
import type { IPluginDefinition } from '../../../protected/define'
import { definePlugin } from '../../../protected/define'

export const CollectionInitialPluginDescriptor = definePlugin({
	ctor: TCollectionInitialPlugin,
	contribution: { props: { initial: { type: Object } } },
})

type TInitialContract = NonNullable<typeof CollectionInitialPluginDescriptor.__contract>

/** Specialize the input type without registering another plugin or changing its runtime options. */
export function collectionInitialFor<TItem extends { value: unknown }>(): IPluginDefinition<
	TInitialContract & { props: { initial?: ICollectionInitialSource<TItem['value']> } }
> {
	return CollectionInitialPluginDescriptor
}

export const CollectionInitialPartPluginDescriptor = definePlugin({
	ctor: TCollectionInitialPartPlugin,
	contribution: { props: { initial: { type: Number } } },
})
