---
'@soxa-ui/angular': patch
---

Keep Angular form controls untouched when focus moves between a control host and its own teleported panel (such as `Select` and `DatePicker`), and report `onTouched` once when focus leaves either surface.
