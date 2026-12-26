import { isProxy, toRaw } from 'vue'
import { TBatchCollectionFacade, TComponent } from '@soxa-ui/core'
import type { IComponentDescriptor } from '@soxa-ui/setup'

/** Keep the engine's controller references identical to the raw ctrl of each mounted item. */
export function collectionInputs(descriptor: IComponentDescriptor, props: object): object {
	if (!('items' in props) || !(descriptor.ctor.prototype instanceof TBatchCollectionFacade))
		return props

	const { items } = props

	if (!Array.isArray(items) || !items.some((item) => item instanceof TComponent && isProxy(item)))
		return props

	// Array copies can contain proxies themselves. Leave reactive source records intact.
	return {
		...props,
		items: items.map((item) => (item instanceof TComponent ? toRaw(item) : item)),
	}
}
