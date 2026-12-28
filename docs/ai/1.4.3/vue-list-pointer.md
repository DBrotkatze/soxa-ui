# Preview the whole ListBox row on hover

Save the `list-pointer` example as `ListPointer.vue` at the project root.
Move the mouse over the empty space beside Oslo, cross its label, then
move to Rome. The preview should follow the row without selecting it.
Leaving both rows clears the preview.

Install `TListPointerPlugin` once per list during `bundle:create`.
It tracks the registered item root, including any nested content. Mouse
and pen can change hover. Touch is ignored and disabled rows count as
outside. Read `pointer.hovered` for the current model or `null`.
Subscribing to `change:hover` does not replay the current value.

The payload contains `oldValue`, `newValue` and the original pointer `event`.
Use the model's `uid` for identity. Moving within one row emits no change.
Removing a hovered item clears it with both `newValue` and `event` set to
`null`. Subscribe directly to the plugin when you need the final reset.

## External components

Register item bundles through `TCollectionBundlesPlugin` and bind each root
through `TElementPlugin`. Supply your item model as the type argument to
`TListPointerPlugin`. The same handler works with `onBundleCreate` in React,
Solid and Svelte, `(soBundleCreate)="attach($event)"` in Angular and the
`detail` of `so:bundle:create` in Web Components.

To use the adapter's `plugin:event` channel, import `ListPointerPluginDescriptor`
from `@soxa-ui/setup` and install it once with
`bundle.use(ListPointerPluginDescriptor.ctor)`. Read the change from `args[0]`
when the envelope's `name` is `listPointer:change:hover`. Forwarding stops
when the plugin is removed or the list unmounts.
