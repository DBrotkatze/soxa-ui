---
'@soxa-ui/setup': minor
'@soxa-ui/plugins': minor
'@soxa-ui/vue': minor
'@soxa-ui/react': minor
'@soxa-ui/solid': minor
'@soxa-ui/svelte': minor
'@soxa-ui/webc': minor
'@soxa-ui/angular': minor
---

Tabs, Tags and Stepper now infer string or number keys for `initial.items[].value`. Narrow unknown keys before passing them to a component. For shared declarations, use `ICollectionInitialSource<string | number>`. See the [migration guide](https://github.com/youra-h/soxa-ui/blob/main/docs/upgrade/collection-initial.md).
