# @soxa-ui/plugins

**Runtime behavior installed into a plugin bundle: DOM, focus, keyboard, overlay.**

Part of [Soxa UI](https://github.com/youra-h/soxa-ui) — UI components with the logic written once: a
framework-agnostic core and thin adapters that render it in Vue, React, Angular, Svelte, Solid and
Web Components.

Models in `@soxa-ui/core` have no access to the DOM. Everything that needs a live node — listening
for events, moving focus, measuring and positioning an overlay, normalizing keyboard activation —
is a plugin here, written once for all six adapters.

## Component availability and DOM readiness

`TReadyPlugin` reports that a component is loaded and available: its instance exists and its
root DOM element has been announced. It maintains `instance.ready` and the model's `ready`
event. The instance itself is created before the DOM root becomes available.

| Signal                   | Meaning                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `element:ready(element)` | The bound root is announced in the next animation frame. DOM plugins can attach listeners, measure, or observe it.     |
| `element:removed()`      | An announced root was removed or replaced. DOM plugins detach their behavior.                                          |
| `ready(true / false)`    | Component availability changed. `TReadyPlugin` translates element readiness and removal into this boolean model state. |

The `element:` prefix is the public plugin namespace. Inside a plugin, subscribe to
`bundle.get(TElementPlugin)?.events.on('ready', handler)` and `'removed'` on the same bus.
The model's `ready` event carries a boolean rather than a DOM node:

```ts
import { TButton } from '@soxa-ui/core'

const button = new TButton({ text: 'Save' })

// Subscribe before mounting this controller with an adapter.
button.events.on('ready', (available) => {
  console.log(available ? 'Component available' : 'Component unavailable')
})
```

`ready` starts as `false`. Removing an announced root sets it to `false`; announcing a root
again sets it to `true`. Replacing an announced root follows the same cycle: `false`
synchronously, then `true` in the next animation frame. A binding removed before its first
announcement emits neither element event. Server rendering does not announce a DOM root.

Availability does not imply visibility or completion of every plugin's DOM handler,
asynchronous initialization, layout observation, or animation. A `ready(true)` handler can run
before other plugins' handlers of the same element announcement. The events do not replay:
when subscribing after mounting, read `instance.ready` for current availability. DOM plugins
can also read `TElementPlugin.element`, which is assigned immediately, before its announcement.

`TLayer` continues to use `instance.ready` to expose `zIndex` and `data-layer` while the
component is available; on the server or without an announced root, its exposed `zIndex` is `0`.

## Install

```bash
npm install @soxa-ui/plugins
```

An adapter assembles the bundle for you, so you rarely install this package on its own — it comes
with `@soxa-ui/setup`.

## Usage

Reach a plugin of a mounted component from its instance — the bundle announces itself on the same
event bus the template uses:

```ts
import { TButton } from '@soxa-ui/core'
import { TActionPlugin, TPluginBundle } from '@soxa-ui/plugins'

const button = new TButton({ text: 'Save' })

button.events.on('bundle:create', (bundle: unknown) => {
  if (bundle instanceof TPluginBundle) {
    // press is a normalized activation: a click, or Enter/Space on any tag
    bundle.get(TActionPlugin)?.events.on('press', () => console.log('pressed'))
  }
})
```

Add a plugin of your own to every component of a type — see
[Plugins and extensions from outside](https://github.com/youra-h/soxa-ui/blob/main/AGENTS.md):

```ts
import { usePlugins } from '@soxa-ui/setup'
import { TButton } from '@soxa-ui/core'

usePlugins(TButton, [TRipplePlugin])
```

Set the motion mode of the whole library at the entry point of the application. By default motion
follows the system's reduced-motion setting:

```ts
import { useMotion } from '@soxa-ui/plugins'

useMotion('full') // motion even when the system asks to reduce it; 'reduce' — never
```

The language and the strings of the library are one value — a locale — that comes from the
nearest `LocaleProvider` of the framework adapter. A component has neither of its own: the
language and name plugins write them on mount and on every change, so the first render — the
server one too — is already in the subtree's language. This package ships the locales and the tools
to make your own:

```ts
import { enUS, esES, ruRU, extendLocale, formatName } from '@soxa-ui/plugins'
import type { TLocale } from '@soxa-ui/plugins'

const esMX = extendLocale(esES, { tag: 'es-MX' }) // another region of a ready language
const mn: TLocale = extendLocale(enUS, { tag: 'mn-MN', translations: { modal: { close: 'Хаах' } } })

formatName(ruRU.translations.tabs.close, 'Почта') // 'Закрыть Почта'
```

## Whole-row pointer hover

Install `TListPointerPlugin` once on the list's `bundle:create`. It works with any Soxa
collection that registers item bundles through `TCollectionBundlesPlugin` and binds their roots
through `TElementPlugin`. The plugin also works when rows render in a separate panel.

The row boundary is the registered **item root**. If it wraps a panel or a group of
children, its area includes that content. For example, a gap inside a Tree branch belongs
to the parent item. A gap outside all item roots clears hover.

This Vue example tracks one list. The slot can stay as narrow as its text.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { IListBoxItem } from '@soxa-ui/core'
import { TListPointerPlugin, TPluginBundle, type TListPointerChange } from '@soxa-ui/plugins'
import { ListBox } from '@soxa-ui/vue'

const items = [
  { value: 'a', text: 'Apple' },
  { value: 'b', text: 'Berry' },
]
const hovered = ref<number | null>(null)

function update({ newValue }: TListPointerChange<IListBoxItem>) {
  hovered.value = newValue?.uid ?? null
}

function attach(bundle: unknown) {
  if (!(bundle instanceof TPluginBundle)) return

  const pointer = bundle.use(TListPointerPlugin).get(TListPointerPlugin<IListBoxItem>)
  if (!pointer) return

  pointer.events.on('change:hover', update)
  pointer.events.on('destroy', () => pointer.events.off('change:hover', update))
}
</script>

<template>
  <ListBox :items="items" @bundle:create="attach">
    <template #item="{ text }">{{ text }}</template>
  </ListBox>
  <output>{{ hovered }}</output>
</template>
```

Use the same handler with `onBundleCreate` in React, Solid and Svelte, `(soBundleCreate)="attach($event)"`
in Angular, or pass the `detail` of `so:bundle:create` in Web Components. External components
can supply their own item model as the type argument to `TListPointerPlugin`.

For the adapter's `plugin:event` channel, import `ListPointerPluginDescriptor` from
`@soxa-ui/setup` and install with `bundle.use(ListPointerPluginDescriptor.ctor)` once
in `attach`. The envelope has `name: 'listPointer:change:hover'` and the change in
`args[0]`. Forwarding stops when the plugin is removed or the list is unmounted.
A child may unmount before or after forwarding stops. Subscribe directly to the plugin
to reliably receive the final reset.

- `pointer.hovered` is the current item or `null`. Subscribing does not replay the current value.
- `change:hover` gives you `{ oldValue, newValue, event }`. Each value is the actual item or
  `null`. Use `item.uid` for identity across moves and virtual remounts of the same model.
  Moving directly between siblings emits one change with the destination's original
  `pointerenter`. Moving within a row emits none. Returning from a nested row to its parent
  uses the child's `pointerleave` because the pointer stayed inside the parent.
- Mouse and pen hover leave focus, keyboard highlighting, selection and ARIA untouched.
  Touch is ignored. Disabled rows count as outside. The last mouse or pen to enter an
  enabled row owns hover until it leaves, is cancelled or another pointer takes over.
- When a hovered item is hidden, disabled, removed or unmounted, the plugin clears it with
  `newValue: null` and `event: null`. The same reset precedes the plugin's `destroy` event.
  Unmounting the list removes the plugin. To stop earlier, call `bundle.remove(TListPointerPlugin)`.
  To unsubscribe just one listener, call `pointer.events.off('change:hover', update)`.

### External components and type-wide registration

For your own collection descriptor, install the pointer plugin after the item registry.
If the base descriptor already includes the registry, add only `ListPointerPluginDescriptor`.

```ts
import { TComponentView } from '@soxa-ui/core'
import {
  CollectionBundlesPluginDescriptor,
  ComponentViewDescriptor,
  defineComponent,
  ListPointerPluginDescriptor,
} from '@soxa-ui/setup'

class MyList extends TComponentView {}

const descriptor = defineComponent({
  ctor: MyList,
  extends: ComponentViewDescriptor(),
  plugins: [CollectionBundlesPluginDescriptor, ListPointerPluginDescriptor],
})
```

Your collection must register its mounted rows. The descriptor exposes
`listPointer:change:hover` directly on the component. Use `@listPointer:change:hover` in Vue,
`onListPointerChangeHover` in React, Solid and Svelte, `(soListPointerChangeHover)` in Angular,
or `so:listPointer:change:hover` in Web Components.

To opt in across future application instances of an existing component, register once
at startup and listen through `plugin:event`. Skip the per-instance installation in this case.

```ts
import { TListBox } from '@soxa-ui/core'
import { ListPointerPluginDescriptor, usePlugins } from '@soxa-ui/setup'

const unregister = usePlugins(TListBox, [ListPointerPluginDescriptor])

// During application teardown. Existing bundles keep their plugins.
unregister()
```

## Documentation

- [Soxa UI README](https://github.com/youra-h/soxa-ui#readme) — what the library is and how it is
  put together.
- [Architecture overview](https://github.com/youra-h/soxa-ui/blob/main/docs/architecture.md) —
  layers, descriptors, plugins, collections, adapters.

## License

[MIT](https://github.com/youra-h/soxa-ui/blob/main/LICENSE)

## Breadcrumbs

Breadcrumbs provides an ordered navigation trail with native links, localized accessible names
and an overflow menu. See the [API and examples](../../docs/api/breadcrumbs.md).
