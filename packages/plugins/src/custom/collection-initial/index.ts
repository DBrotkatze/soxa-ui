import { TBasePlugin } from '../../base'
import type { IPluginContext, TPluginOwnerProps } from '../../base'

/** Untyped sources retain the original record shape for callers sharing a declaration. */
type TInitialItem<TValue> = Readonly<Record<string, unknown>> &
	(unknown extends TValue ? object : { readonly value?: Readonly<TValue> })

/** A mount captures the item values once. Panel keys always remain scalar. */
export interface ICollectionInitialSource<TValue = unknown> {
	readonly items: readonly TInitialItem<TValue>[]
	readonly panels?: readonly ICollectionInitialPanel[]
}

export interface ICollectionInitialPanel {
	readonly value?: string | number
	readonly id?: string
}

/** Both plain item props and models carry the value accepted by the collection. */
type TItemValue<TPlugin> =
	TPluginOwnerProps<TPlugin> extends { items?: readonly { value?: infer V }[] } ? V : unknown

/** Descriptor carriers consume initial input without exposing it as DOM or core state. */
export class TCollectionInitialPlugin extends TBasePlugin {
	static defaultValues = { initial: undefined }
	initial: ICollectionInitialSource<TItemValue<this>> | undefined
}

/** Retains a prepared part's declaration separately from the shared model's live state. */
export class TCollectionInitialPartPlugin extends TBasePlugin {
	static defaultValues = { initial: undefined }
	initial: number | undefined
	prepared = false
	declaredId: string | undefined
	declaredValue: string | number | undefined
	panel = false

	override install(
		ctx: IPluginContext,
		options: { prepared?: boolean; id?: string; value?: string | number; panel?: boolean } = {},
	): void {
		super.install(ctx, options)

		this.prepared = options.prepared === true
		this.declaredId = options.id
		this.declaredValue = options.value
		this.panel = options.panel === true
	}
}
