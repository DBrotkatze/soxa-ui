import { TValueControl } from '../value-control'
import type { IValueControlProps, TValueControlVariantEvents } from '../value-control'

function assertKey(value: unknown): void {
	if (typeof value !== 'string' && (typeof value !== 'number' || !Number.isFinite(value))) {
		throw new Error('Collection item key must be a string or a finite number.')
	}
}

/** An item whose value identifies it for selection or activation. */
export abstract class TKeyedItem<
	TProps extends IValueControlProps<string | number>,
	TEvents extends TValueControlVariantEvents<string | number, TProps['variant']>,
> extends TValueControl<string | number, TProps, TEvents> {
	constructor(props: Partial<NoInfer<TProps>> = {}) {
		if (props.value !== undefined) assertKey(props.value)

		super(props)
	}

	override get value(): string | number {
		return super.value
	}

	override set value(value: string | number) {
		assertKey(value)

		super.value = value
	}
}
