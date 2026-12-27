---
'@soxa-ui/plugins': patch
'@soxa-ui/setup': patch
'@soxa-ui/angular': patch
---

Extract teleported panel focus-boundary tracking into a dedicated `TActionPanelPlugin` paired with `TActionPlugin` and `TDismissPlugin` on `Select`, `DatePicker`, `MenuSubmenu`, and `MenuPopoverItem`, removing the duplicated panel-blur tracking from Angular's `ValueAccessorDirective`.
