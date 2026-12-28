# Upgrade from Soxa UI 1.4.2 to 1.4.3

Update your adapter and directly installed core, setup and plugins together.
Existing component props and events work unchanged.

For whole-row previews, install `TListPointerPlugin` from `@soxa-ui/plugins`
on the chosen list during `bundle:create`. Listen for `change:hover` on that
plugin. See `vue-list-pointer` for a ListBox example and the external component
contract. Lists opt in individually.

Select, DatePicker, Menu.Submenu and Menu.PopoverItem now use
`TActionPanelPlugin` to keep focus inside the control when it moves between
the trigger and its own teleported panel. In Angular Forms, check that the
initial model write emits no extra `valueChange` and that the control becomes
touched only when focus leaves both the field and the panel.
