# Initial collection item values

## Who is affected

TypeScript callers passing `initial` to Tabs, Tags or Stepper now need string
or number item keys. Inline declarations with those keys already work.
Shared sources with an explicit `value: unknown` need a narrower type.

## Before

The component accepted the following declaration even if the data contained
an array or an object as a key.

```ts
declare const rows: readonly { value: unknown; text: string }[]
const initial = { items: rows }
```

## After

If you control the data, declare `value: string | number` at its source.
For external data, validate each key before passing the result as `initial`.

```ts
import type { ICollectionInitialSource } from '@soxa-ui/vue'

declare const rows: readonly { value: unknown; text: string }[]

const initial = {
  items: rows.map(({ value, text }) => {
    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new TypeError('Expected a string or number item key')
    }

    return { value, text }
  }),
} satisfies ICollectionInitialSource<string | number>
```

Use the same type from your framework adapter. For [Slider](./slider-multiple-ranges.md),
use `ICollectionInitialSource<[number, number]>` for interval pairs.
Panel keys remain strings or numbers. The numeric `initial` on a child
still points to its position in the declaration.

## Verification

Run the application's type checker with the updated declaration bound to
Tabs, Tags or Stepper. Verify that a string and a number compile and an
array fails. Check that the selected item and its panel still match after
hydration.
