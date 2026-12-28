<script setup lang="ts">
import { ref } from 'vue'
import type { IListBoxItem } from '@soxa-ui/core'
import { TListPointerPlugin, TPluginBundle, type TListPointerChange } from '@soxa-ui/plugins'
import { ListBox } from '@soxa-ui/vue'

const cities = [
	{ value: 'osl', text: 'Oslo' },
	{ value: 'rom', text: 'Rome' },
]
const preview = ref('')

function update({ newValue }: TListPointerChange<IListBoxItem>) {
	preview.value = newValue?.text ?? ''
}

function attach(bundle: unknown) {
	if (!(bundle instanceof TPluginBundle)) return

	const pointer = bundle.use(TListPointerPlugin).get(TListPointerPlugin<IListBoxItem>)
	if (!pointer) return

	pointer.events.on('change:hover', update)
	pointer.events.on('destroy', () => pointer.events.off('change:hover', update))
}
</script>

<template>
	<ListBox :items="cities" aria_label="City preview" @bundle:create="attach">
		<template #item="{ text }"
			><span>{{ text }}</span></template
		>
	</ListBox>
	<output data-testid="city-preview">{{ preview || 'No preview' }}</output>
</template>
