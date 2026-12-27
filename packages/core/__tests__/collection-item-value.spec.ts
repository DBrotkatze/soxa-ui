import { describe, expect, it, vi } from 'vitest'
import { TStepperItem, TTabsItem, TTagsItem } from '@soxa-ui/core'

const cases = [
	{ name: 'Tabs', create: (value?: string | number) => new TTabsItem({ value }) },
	{ name: 'Tags', create: (value?: string | number) => new TTagsItem({ value }) },
	{ name: 'Stepper', create: (value?: string | number) => new TStepperItem({ value }) },
]

describe.each(cases)('$name item key', ({ create }) => {
	it('keeps the default key and accepts both strings and numbers', () => {
		const item = create()

		expect(item.value).toBe('')

		item.value = 0
		expect(item.value).toBe(0)

		item.value = 'next'
		expect(item.value).toBe('next')
	})

	it('rejects invalid keys before changing the item or notifying the collection', () => {
		const item = create('first')
		const emit = vi.spyOn(item.events, 'emit')

		for (const value of [null, true, {}, [0, 30], NaN, Infinity, -Infinity]) {
			// @ts-expect-error JavaScript callers can supply a non-scalar key.
			expect(() => create(value)).toThrow('string or a finite number')
			expect(() => Reflect.set(item, 'value', value)).toThrow('string or a finite number')
		}

		expect(item.value).toBe('first')
		expect(emit).not.toHaveBeenCalled()
	})
})
