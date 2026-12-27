# Upgrade Soxa UI CLI to 0.0.4

## Who is affected

Projects that generate editable Slider templates for Vue, React, Angular,
Solid, Svelte or Web Components.

## Before

CLI 0.0.3 can generate a Slider. Its catalog does not include SliderItem.

## After

Install your adapter at 1.4.2 or later within major version 1 for the new
template. Keep directly installed core, setup and plugins on the same
version as your adapter. Run the following in your project directory.

```sh
npx @soxa-ui/cli@0.0.4 add slider-item
```

Use the generated item inside a Slider. Bind each item to a pair of finite
numbers as shown in [multiple ranges in Slider](./slider-multiple-ranges.md).

Existing files need no changes. The Slider template still accepts adapters
in the `^1.3.0` range. ButtonGroup, ButtonGroupItem and MenuButton still
require `^1.4.1`.

## Verification

Type-check and build the generated module. With an installed 1.4.1 adapter,
the CLI should reject `add slider-item` before writing a file and still
accept `add slider`.
