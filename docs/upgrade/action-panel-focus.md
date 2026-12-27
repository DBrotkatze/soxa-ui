# Teleported panel focus boundary

## Who is affected

Applications using `Select`, `DatePicker`, `Menu.Submenu`, `Menu.PopoverItem`,
or custom plugin bundles built on `TActionPlugin` and `TDismissPlugin`. Existing
component props, events, slots, and Angular Forms bindings continue to work
without changes.

## Before

`TActionPlugin` only listened to `focusout` on the host root element. Moving
focus from the host into its own teleported panel emitted `action:blur` and
cleared `focused`, requiring framework-specific workarounds in Angular Forms.

## After

`TActionPanelPlugin` extends `TActionPlugin`'s focus boundary to the component's
own teleported panel marked by `TDismissPlugin`:

- `TDismissPlugin` adds `isInPanel(target)` to test whether a target lies inside
  the instance's own teleported panel.
- `TActionPlugin` adds `setFocusZone(contains)` and `reportZoneFocus(focused, event)`
  so sibling plugins can register external focus zones without coupling
  `TActionPlugin` to overlay code.
- `SelectDescriptor`, `DatePickerDescriptor`, `MenuSubmenuDescriptor`, and
  `MenuPopoverItemDescriptor` install `ActionPanelPluginDescriptor` with an
  empty public contribution (`contribution: {}`), keeping existing component
  props, events, slots, and authoring signatures compatible.

## Verification

Open a `Select` or `DatePicker`, move focus between the field and its own
teleported panel, and confirm `focused` stays `true` without emitting
`action:blur` (or marking Angular form controls as touched) until focus leaves
both surfaces or the panel closes without returning focus to the host.
