type TInitialItem<TValue> = unknown extends TValue
	? Readonly<Record<string, unknown>>
	: Readonly<Record<string, unknown>> & { readonly value?: Readonly<TValue> }

/** A serializable declaration captured once by the collection owner. */
export interface ICollectionInitialSource<TValue = unknown> {
	readonly items: readonly TInitialItem<TValue>[]
	readonly panels?: readonly ICollectionInitialPanel[]
}

export interface ICollectionInitialPanel {
	readonly value?: string | number
	readonly id?: string
}

/** Collections can specify the value of their initial items independently of panel keys. */
export interface ICollectionInitialProps<TValue = unknown> {
	initial?: ICollectionInitialSource<TValue>
}
