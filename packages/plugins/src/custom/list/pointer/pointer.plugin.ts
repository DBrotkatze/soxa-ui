import type { IComponentView } from '@soxa-ui/core'
import { TBasePlugin } from '../../../base'
import type { IPluginBundle, IPluginContext } from '../../../base'
import type { IDomEventTarget } from '../../../utils'
import { TCollectionBundlesPlugin } from '../../collection'
import { TElementPlugin } from '../../element'
import type { TListPointerPluginEvents } from './types'

function canHover(event: PointerEvent): boolean {
	return event.pointerType === 'mouse' || event.pointerType === 'pen'
}

function available(item: IComponentView<any, any>): boolean {
	return item.present && !('disabled' in item && item.disabled)
}

/**
 * Reports mouse and pen hover on registered collection rows, independently
 * of selection, focus and keyboard navigation. Install on the owner bundle.
 *
 * Listen on each mounted root so a portalled list works too. Only the initial
 * attachment reads the collection. A transition looks up the destination
 * along its DOM ancestors, including when it lands inside a slot.
 */
export class TListPointerPlugin<
	TItem extends IComponentView<any, any> = IComponentView,
> extends TBasePlugin<unknown, TListPointerPluginEvents<TItem>> {
	private readonly _rows = new Map<Element, TItem>()
	private readonly _mounts = new Map<string | number, () => void>()
	private _hovered: TItem | null = null

	/** The current row, or null outside enabled rows. Subscriptions do not replay it. */
	get hovered(): TItem | null {
		return this._hovered
	}

	override install(ctx: IPluginContext): void {
		super.install(ctx)

		const registry = ctx.get(TCollectionBundlesPlugin)

		if (!registry) return

		this._listenTo(registry.events, 'bundle:registered', ({ bundle }) => this._mount(bundle))
		this._listenTo(registry.events, 'bundle:unregistered', ({ uid }) => this._unmount(uid))

		// An external plugin may be installed after the rows have mounted.
		this._whenAccepted(() => {
			for (const bundle of registry.getAll()) this._mount(bundle)
		})
	}

	override destroy(): void {
		for (const uid of this._mounts.keys()) this._unmount(uid)

		super.destroy()
	}

	private _mount(bundle: IPluginBundle): void {
		const item = bundle.getInstance<TItem>()
		const root = bundle.get(TElementPlugin)

		if (!item || !root) return

		// A replacement mount can register before the old one releases its bundle.
		this._unmount(item.uid)

		let node: Element | null = null

		const bind = (next: Element | null): void => {
			if (node === next) return

			if (node) this._detach(node)

			node = next

			if (node) {
				const target: IDomEventTarget = node

				this._rows.set(node, item)
				target.addEventListener('pointerenter', this._enter)
				target.addEventListener('pointerleave', this._leave)
				target.addEventListener('pointercancel', this._cancel, true)
			}
		}

		root.events.on('bind', bind)
		bind(root.element)

		this._mounts.set(item.uid, () => {
			root.events.off('bind', bind)
			bind(null)
		})
	}

	private _unmount(uid: string | number): void {
		const release = this._mounts.get(uid)

		this._mounts.delete(uid)
		release?.()
	}

	private _detach(node: Element): void {
		const target: IDomEventTarget = node
		const item = this._rows.get(node)

		target.removeEventListener('pointerenter', this._enter)
		target.removeEventListener('pointerleave', this._leave)
		target.removeEventListener('pointercancel', this._cancel, true)
		this._rows.delete(node)

		if (item === this._hovered) this._change(null, null)
	}

	private readonly _enter = (event: PointerEvent): void => {
		if (!canHover(event)) return

		this._change(this._rowAt(event.currentTarget), event)
	}

	private readonly _leave = (event: PointerEvent): void => {
		if (!canHover(event)) return

		// The next enter is a no-op, so adjacent rows never emit a transient null.
		this._change(this._rowAt(event.relatedTarget), event)
	}

	private readonly _cancel = (event: PointerEvent): void => {
		if (canHover(event)) this._change(null, event)
	}

	private _rowAt(target: EventTarget | null): TItem | null {
		if (!(target instanceof Element)) return null

		for (let node: Element | null = target; node; node = node.parentElement) {
			const item = this._rows.get(node)

			if (item) return available(item) ? item : null
		}

		return null
	}

	/** Only the hovered model needs subscriptions, and only until the next transition. */
	private readonly _check = (): void => {
		const item = this._hovered

		if (item && !available(item)) this._change(null, null)
	}

	private _change(newValue: TItem | null, event: PointerEvent | null): void {
		const oldValue = this._hovered

		if (oldValue === newValue) return

		oldValue?.events.off('change:present', this._check)
		oldValue?.events.off('change:disabled', this._check)

		this._hovered = newValue
		newValue?.events.on('change:present', this._check)
		newValue?.events.on('change:disabled', this._check)

		this.events.emit('change:hover', { newValue, oldValue, event })
	}
}
