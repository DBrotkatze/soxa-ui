import { getCurrentInstance, inject, toRaw, useId } from 'vue'
import {
	createAdapterContext,
	TCollectionPreparation,
	collectionPreparationConfig,
	collectionInitialSourceOf,
} from '@soxa-ui/setup'
import { collectionInputs } from './collectionInputs'
import { LOCALE_KEY } from '../locale/key'
import { VueElevatorFactory } from '../elevator/factory'

/** Vue's generated Boolean defaults are not explicitly supplied model inputs. */
function initialAssemblyProps<T extends object>(props: T): T {
	const source = collectionInitialSourceOf(VueElevatorFactory)
	const ctrl: unknown = toRaw(Reflect.get(props, 'ctrl'))

	if (
		Reflect.get(props, 'initial') === undefined &&
		(typeof ctrl !== 'object' || ctrl === null || source?.ordinal(ctrl) === undefined)
	)
		return props

	const raw = getCurrentInstance()?.vnode.props ?? {}

	return new Proxy(props, {
		get(target, key, receiver) {
			if (typeof key !== 'string') return Reflect.get(target, key, receiver)

			const kebab = key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())

			return Object.hasOwn(raw, key) || Object.hasOwn(raw, kebab)
				? toRaw(Reflect.get(target, key, receiver))
				: undefined
		},
	})
}

/** Снимает Vue-прокси со значений верхнего уровня объекта, не заглядывая внутрь. */
function stripTopLevelProxies<T extends object>(value: T): T {
	return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, toRaw(v)])) as T
}

/**
 * Creates an adapter context with the same controller identities in the collection
 * and its items. The core receives raw controllers and top-level option values,
 * including an external engine.
 *
 * Vue's useId keeps part IDs stable across SSR and hydration. Explicit mount IDs
 * and locales take precedence over Vue's ID and the nearest LocaleProvider.
 * The caller installs any extensions on the returned context.
 */
export const createVueAdapterContext: typeof createAdapterContext = (descriptor, options, config) =>
	createAdapterContext(
		descriptor,
		{
			...options,
			ctrl: toRaw(options.ctrl),
			props: options.props && collectionInputs(descriptor, options.props),
			options:
				options.options !== undefined ? stripTopLevelProxies(options.options) : undefined,
			mountId: options.mountId ?? useId(),
			locale: options.locale ?? inject(LOCALE_KEY, undefined),
		},
		collectionPreparationConfig(
			descriptor,
			config,
			() => new TCollectionPreparation(VueElevatorFactory, undefined, initialAssemblyProps),
		),
	)
