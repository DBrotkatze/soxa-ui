<script setup lang="ts">
import { ref } from 'vue'
import { Slider } from '@soxa-ui/vue'

const first = ref<[number, number]>([0, 30])
const second = ref<[number, number]>([70, 100])
</script>

<template>
	<Slider
		aria_label="Available intervals"
		:min-steps-between-thumbs="1"
		:thumb-labels="['First start', 'First end', 'Second start', 'Second end']"
	>
		<Slider.Item v-model:value="first" />
		<Slider.Item v-model:value="second" />
	</Slider>
	<output data-testid="intervals">{{ first.join('-') }} / {{ second.join('-') }}</output>
</template>
