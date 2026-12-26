import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick, reactive, ref } from 'vue'
import { TTabsItem } from '@soxa-ui/core'
import { Tabs, TabsContent } from '@soxa-ui/vue'

const byValue = (item: { value?: unknown }) => item.value
const content = () => ['a', 'b', 'c'].map((value) => h(TabsContent, { value }, () => value))

describe.each([false, true])('reactive tab controllers with trackBy = %s', (keyed) => {
	it.each(['filter', 'slice', 'spread'] as const)(
		'switches tabs across %s',
		async (operation) => {
			const items = ref([
				new TTabsItem({ value: 'a', text: 'A' }),
				new TTabsItem({ value: 'b', text: 'B' }),
				new TTabsItem({ value: 'c', text: 'C' }),
			])
			const replace = {
				filter: () => items.value.filter((item) => item.value !== 'a'),
				slice: () => items.value.slice(1),
				spread: () => [...items.value],
			}
			const trackBy = keyed ? byValue : undefined
			const wrapper = mount({
				render: () => h(Tabs, { items: items.value, trackBy }, { content }),
			})
			const tabs = () => wrapper.findAll('[role=tab]')
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

			function expectActive(text: string) {
				const panels = wrapper.findAll('[role=tabpanel]')

				expect(tabs().map((tab) => tab.attributes('aria-selected'))).toEqual(
					tabs().map((tab) => String(tab.text() === text)),
				)
				expect(panels.map((panel) => panel.text())).toEqual([text.toLowerCase()])
			}

			try {
				await tabs()[1].trigger('click')
				expectActive('B')

				items.value = replace[operation]()
				await nextTick()

				const labels = operation === 'spread' ? ['A', 'B', 'C'] : ['B', 'C']
				expect(tabs().map((tab) => tab.text())).toEqual(labels)

				if (keyed || operation === 'spread') {
					expect(warn).not.toHaveBeenCalled()
					expectActive('B')
				} else {
					expect(warn).toHaveBeenCalledExactlyOnceWith(
						expect.stringContaining('without trackBy'),
					)
				}

				await tabs()[labels.indexOf('C')].trigger('click')
				expectActive('C')

				await tabs()[labels.indexOf('B')].trigger('click')
				expectActive('B')
			} finally {
				warn.mockRestore()
				wrapper.unmount()
			}
		},
	)
})

it('preserves reactive source records alongside proxied controllers', async () => {
	const source = (text: string) => reactive({ value: 'a', text: ref(text) })
	const b = reactive(new TTabsItem({ value: 'b', text: 'B' }))
	const c = reactive(new TTabsItem({ value: 'c', text: 'C' }))
	const wrapper = mount(Tabs, { props: { items: [source('A'), b], trackBy: byValue } })

	try {
		expect(wrapper.get('[role=tab]').text()).toBe('A')

		await wrapper.setProps({ items: [source('Updated'), c] })

		const tabs = wrapper.findAll('[role=tab]')
		expect(tabs.map((tab) => tab.text())).toEqual(['Updated', 'C'])

		await tabs[1].trigger('click')

		expect(tabs[1].attributes('aria-selected')).toBe('true')
	} finally {
		wrapper.unmount()
	}
})
