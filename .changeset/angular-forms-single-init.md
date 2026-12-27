---
'@soxa-ui/angular': patch
---

Apply pending Angular Forms writes once through `ValueAccessorDirective.connect()` before template outputs subscribe, and keep initial form writes before `registerOnChange` from emitting spurious `valueChange` outputs.
