import { TBasePlugin } from '../../../base'
import type { IPluginContext } from '../../../base'
import { TActionPlugin } from '../../action'
import { TDismissPlugin } from '../../dismiss'
import { TElementPlugin } from '../../element'
import { bindOverlayOpen } from '../open-state'
import type { IOverlayOpenOptions, IOverlayOpenState } from '../types'

/**
 * TActionPanelPlugin — extends a control's `TActionPlugin` focus boundary to
 * its own teleported panel marked by `TDismissPlugin`.
 *
 * Keeps `focused` true without emitting `blur` while focus moves between the
 * host root and its own panel, and reports a single `blur` when focus leaves
 * the panel or the panel closes without returning focus to the host.
 */
export class TActionPanelPlugin extends TBasePlugin {
	private _element: Element | null = null
	private _action: TActionPlugin | null = null
	private _dismiss: TDismissPlugin | null = null
	private _open: IOverlayOpenState | null = null
	private _removeZone: (() => void) | null = null
	private _listening = false
	private _inPanel = false

	override install(ctx: IPluginContext, options?: IOverlayOpenOptions): void {
		super.install(ctx, options)

		const action = ctx.get(TActionPlugin)
		const dismiss = ctx.get(TDismissPlugin)

		if (!action || !dismiss) return

		this._action = action
		this._dismiss = dismiss

		this._removeZone = action.setFocusZone((target) => {
			if (!dismiss.isInPanel(target)) return false

			this._inPanel = true

			return true
		})

		const elementPlugin = ctx.get(TElementPlugin)

		this._listenTo(elementPlugin?.events, 'ready', (element) => this._attach(element))
		this._listenTo(elementPlugin?.events, 'removed', () => this._detach())

		this._open = bindOverlayOpen(ctx, options, (open) => this._sync(open))
	}

	override destroy(): void {
		this._detach()
		this._open?.unbind()
		this._open = null
		this._removeZone?.()
		this._removeZone = null
		this._action = null
		this._dismiss = null

		super.destroy()
	}

	private _attach(element: Element): void {
		this._detach()
		this._element = element

		if (this._open?.read() || this._dismiss?.enabled) this._sync(true)
	}

	private _detach(): void {
		this._unwatch()
		this._element = null
	}

	/** Tracks document focus transitions only while the control's own panel is open. */
	private _sync(open: boolean): void {
		const element = this._element

		if (!element) return

		const doc = element.ownerDocument

		if (open) {
			if (!this._listening) {
				doc.addEventListener('focusin', this._onDocFocusIn)
				doc.addEventListener('focusout', this._onDocFocusOut)
				this._listening = true
			}

			if (this._dismiss?.isInPanel(doc.activeElement)) {
				this._inPanel = true
				this._action?.reportZoneFocus(true)
			}

			return
		}

		const wasInPanel = this._inPanel

		this._unwatch()

		const active = doc.activeElement

		// Panel closed while focus was inside it and did not return to the host.
		if (wasInPanel && !(active instanceof Node && element.contains(active))) {
			this._action?.reportZoneFocus(
				false,
				new FocusEvent('blur', {
					relatedTarget: active instanceof EventTarget ? active : null,
				}),
			)
		}
	}

	/** Detaches document listeners without emitting blur. */
	private _unwatch(): void {
		if (this._listening && this._element) {
			const doc = this._element.ownerDocument

			doc.removeEventListener('focusin', this._onDocFocusIn)
			doc.removeEventListener('focusout', this._onDocFocusOut)
		}

		this._listening = false
		this._inPanel = false
	}

	private readonly _onDocFocusIn = (event: FocusEvent): void => {
		if (!this._dismiss?.isInPanel(event.target)) return

		this._inPanel = true
		this._action?.reportZoneFocus(true)
	}

	private readonly _onDocFocusOut = (event: FocusEvent): void => {
		if (!this._dismiss?.isInPanel(event.target)) return

		const next = event.relatedTarget

		if (this._dismiss.isInPanel(next)) return

		this._inPanel = false

		if (next instanceof Node && this._element?.contains(next)) return

		this._action?.reportZoneFocus(false, event)
	}
}
