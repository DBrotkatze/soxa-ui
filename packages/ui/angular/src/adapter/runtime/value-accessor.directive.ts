import {
	Directive,
	ElementRef,
	EventEmitter,
	forwardRef,
	inject,
	type OnDestroy,
} from '@angular/core'
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms'
import type { TBinding } from './useAdapter'

const initializing = new WeakSet<ValueAccessorDirective>()

/** Whether the directive is applying initial form writes before `registerOnChange`. */
export function isFormInitializing(accessor: ValueAccessorDirective | null): boolean {
	return accessor !== null && initializing.has(accessor)
}

/** One forms bridge for every descriptor with a writable value model. */
@Directive({
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => ValueAccessorDirective),
			multi: true,
		},
	],
})
export class ValueAccessorDirective implements ControlValueAccessor, OnDestroy {
	private readonly _host = inject<ElementRef<Element>>(ElementRef).nativeElement
	private _binding?: Pick<TBinding, 'syncInputs' | 'syncEvents' | 'resetInputs'>
	private _pending: Record<string, unknown> = {}
	private _writing = 0
	private _onChange?: (value: unknown) => void
	private _onTouched = () => {}
	private _stop?: () => void

	/** Pending form writes queued before `connect()` attaches the binding. */
	initialInputs(): Record<string, unknown> {
		return this._pending
	}

	connect(binding: Pick<TBinding, 'syncInputs' | 'syncEvents' | 'resetInputs'>): void {
		this._binding = binding
		const pending = this._pending
		this._pending = {}

		if (Object.keys(pending).length > 0) this._write(pending)

		this._listen()
	}

	writeValue(value: unknown): void {
		// null is Angular's reset sentinel; undefined resets the descriptor to its default.
		this._write({ value: value ?? undefined })
	}

	setDisabledState(disabled: boolean): void {
		this._write({ disabled })
	}

	registerOnChange(fn: (value: unknown) => void): void {
		this._onChange = fn
		this._listen()
	}

	registerOnTouched(fn: () => void): void {
		this._onTouched = fn
	}

	/** Moving focus between elements inside the host does not finish the interaction. */
	private _blur(event: FocusEvent): void {
		const next = event.relatedTarget

		if (next instanceof Node && this._host.contains(next)) return

		this._onTouched()
	}

	ngOnDestroy(): void {
		this._stop?.()
	}

	private _write(inputs: Record<string, unknown>): void {
		if (!this._binding) {
			Object.assign(this._pending, inputs)
			return
		}

		// Angular's setUpControlValueAccessor writes initial value and disabled
		// before calling registerOnChange; keep template outputs silent during it.
		const silent = !this._onChange

		this._writing++
		if (silent) initializing.add(this)

		try {
			if (Object.hasOwn(inputs, 'value') && inputs['value'] === undefined) {
				this._binding.resetInputs(['value'])
			}
			this._binding.syncInputs(inputs)
		} finally {
			this._writing--
			if (silent && this._writing === 0) initializing.delete(this)
		}
	}

	private _listen(): void {
		if (!this._binding || !this._onChange || this._stop) return

		const emitter = new EventEmitter<unknown>()
		const subscription = emitter.subscribe((value: unknown) => {
			if (!this._writing) this._onChange?.(value)
		})
		const blur = new EventEmitter<unknown>()
		const blurSubscription = blur.subscribe((event: unknown) => {
			if (event instanceof FocusEvent) this._blur(event)
		})
		const stop = this._binding.syncEvents((name) => {
			if (name === 'valueChange') return emitter
			if (name === 'soActionBlur') return blur
			return undefined
		})

		this._stop = () => {
			stop()
			subscription.unsubscribe()
			blurSubscription.unsubscribe()
		}
	}
}
