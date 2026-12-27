import {
	Directive,
	ElementRef,
	EventEmitter,
	Injector,
	afterNextRender,
	forwardRef,
	inject,
	type AfterRenderRef,
	type OnDestroy,
} from '@angular/core'
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms'
import type { TBinding } from './useAdapter'

const initializing = new WeakSet<ValueAccessorDirective>()

/** Whether the directive is applying initial form writes before `registerOnChange`. */
export function isFormInitializing(accessor: ValueAccessorDirective | null): boolean {
	return accessor !== null && initializing.has(accessor)
}

/**
 * One forms bridge for every descriptor with a writable value model.
 *
 * Keeps focus transitions between the host and its own teleported panel
 * untouched, and reports blur once when focus leaves either surface.
 */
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
	private readonly _injector = inject(Injector)
	private _binding?: Pick<TBinding, 'syncInputs' | 'syncEvents' | 'resetInputs'>
	private _pending: Record<string, unknown> = {}
	private _writing = 0
	private _onChange?: (value: unknown) => void
	private _onTouched = () => {}
	private _stop?: () => void
	/** Own teleported panel currently observed for focus leaving the control. */
	private _panel: Element | null = null
	/** Whether focus entered the observed panel and has not left it yet. */
	private _inPanel = false
	/** Pending one-shot render hook for a panel that opened before teleporting. */
	private _pendingPanelWatch: AfterRenderRef | null = null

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

	/** Moving between the host and its own panel does not finish the interaction. */
	private _blur(event: FocusEvent): void {
		const next = event.relatedTarget

		if (next instanceof Node && this._host.contains(next)) return

		const panel = this._panelOf(next)

		if (panel) {
			this._watchPanel(panel)
			this._inPanel = true

			return
		}

		this._onTouched()
	}

	ngOnDestroy(): void {
		this._cancelPanelWatch()
		this._unwatchPanel()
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
		const open = new EventEmitter<unknown>()
		const openSubscription = open.subscribe((value: unknown) => {
			this._onOpenChange(value)
		})
		const stop = this._binding.syncEvents((name) => {
			if (name === 'valueChange') return emitter
			if (name === 'soActionBlur') return blur
			if (name === 'openChange') return open
			return undefined
		})

		this._stop = () => {
			this._cancelPanelWatch()
			this._unwatchPanel()
			stop()
			subscription.unsubscribe()
			blurSubscription.unsubscribe()
			openSubscription.unsubscribe()
		}

		// Catch panels already open at mount before the first render teleports them.
		if (this._stateValue('open') === true) this._syncOpenPanel()
	}

	/** Reads a key from the connected binding's state signal when available. */
	private _stateValue(key: string): unknown {
		if (!this._binding) return undefined

		const read: unknown = Reflect.get(this._binding, 'state')

		if (typeof read !== 'function') return undefined

		const snapshot: unknown = read.call(this._binding)

		return typeof snapshot === 'object' && snapshot !== null
			? Reflect.get(snapshot, key)
			: undefined
	}

	/** Reads the owner marker placed on this instance's teleported panel. */
	private _ownerAttribute(): readonly [string, string] | null {
		const raw: unknown = this._stateValue('dismiss_ownerAttribute')

		if (typeof raw !== 'object' || raw === null) return null

		for (const [name, value] of Object.entries(raw)) {
			if (typeof value === 'string' && value.length > 0) return [name, value]
		}

		return null
	}

	/** Returns this instance's own panel containing `target`, or `null`. */
	private _panelOf(target: EventTarget | null): Element | null {
		if (!(target instanceof Node)) return null

		const attr = this._ownerAttribute()

		if (!attr) return null

		const [name, value] = attr
		let current: Element | null = target instanceof Element ? target : target.parentElement

		while (current) {
			if (current.getAttribute(name) === value) return current
			current = current.parentElement
		}

		return null
	}

	/** Finds this instance's teleported panel outside the host in the same document. */
	private _findPanel(): Element | null {
		const attr = this._ownerAttribute()

		if (!attr) return null

		const [name, value] = attr

		// Scan by attribute name and compare exact values to avoid CSS selector escaping.
		for (const candidate of this._host.ownerDocument.querySelectorAll(`[${name}]`)) {
			if (candidate.getAttribute(name) === value && !this._host.contains(candidate)) {
				return candidate
			}
		}

		return null
	}

	/** Observes focus inside an external panel so leaving it reports touched once. */
	private _watchPanel(panel: Element): void {
		if (this._panel === panel || this._host.contains(panel)) return

		this._cancelPanelWatch()
		this._unwatchPanel()
		this._panel = panel
		panel.addEventListener('focusin', this._onPanelFocusIn)
		panel.addEventListener('focusout', this._onPanelFocusOut)
	}

	/** Stops observing the panel and clears its focus state. */
	private _unwatchPanel(): void {
		if (!this._panel) return

		this._panel.removeEventListener('focusin', this._onPanelFocusIn)
		this._panel.removeEventListener('focusout', this._onPanelFocusOut)
		this._panel = null
		this._inPanel = false
	}

	/** Attaches panel listeners now if teleported, or once after the next render. */
	private _syncOpenPanel(): void {
		const panel = this._findPanel()

		if (panel) {
			this._cancelPanelWatch()
			this._watchPanel(panel)
			this._syncActiveInPanel(panel)

			return
		}

		if (this._ownerAttribute()) this._schedulePanelWatch()
	}

	/** Waits for teleportRoot's write phase so the panel exists outside the host. */
	private _schedulePanelWatch(): void {
		if (this._pendingPanelWatch) return

		this._pendingPanelWatch = afterNextRender(
			{
				read: () => {
					this._pendingPanelWatch = null

					if (this._stateValue('open') !== true) return

					const panel = this._findPanel()

					if (!panel) return

					this._watchPanel(panel)
					this._syncActiveInPanel(panel)
				},
			},
			{ injector: this._injector },
		)
	}

	private _cancelPanelWatch(): void {
		this._pendingPanelWatch?.destroy()
		this._pendingPanelWatch = null
	}

	private _syncActiveInPanel(panel: Element): void {
		const active = this._host.ownerDocument.activeElement

		if (active instanceof Node && panel.contains(active)) this._inPanel = true
	}

	/** Keeps panel listeners bound only while the panel is open. */
	private _onOpenChange(open: unknown): void {
		if (open === true) {
			this._syncOpenPanel()

			return
		}

		if (open !== false) return

		this._cancelPanelWatch()

		const wasInPanel = this._inPanel
		const active = this._host.ownerDocument.activeElement
		const returnedToHost = active instanceof Node && this._host.contains(active)

		this._unwatchPanel()

		// Panel closed while focus was inside it without returning to the host
		// (for example, outside pointerdown dismiss or hiding the focused node).
		if (wasInPanel && !returnedToHost) this._onTouched()
	}

	private readonly _onPanelFocusIn = (): void => {
		this._inPanel = true
	}

	private readonly _onPanelFocusOut = (event: Event): void => {
		if (!(event instanceof FocusEvent)) return

		const next = event.relatedTarget

		if (this._panelOf(next) !== null) return

		this._inPanel = false

		if (this._stateValue('open') !== true) this._unwatchPanel()

		if (next instanceof Node && this._host.contains(next)) return

		this._onTouched()
	}
}
