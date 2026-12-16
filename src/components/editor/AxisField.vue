<script setup lang="ts">
import { computed } from 'vue'
import { useEditor } from '@/editor/editor'
import { units, type Axis } from '@/editor/ui'

const props = defineProps<{ axis: Exclude<Axis, 'angle'>; compact?: boolean }>()
const ed = useEditor()
const { ui } = ed
const labels = { x: 'X', y: 'Y', width: 'W', height: 'H' }
const display = computed(() => {
    const key = props.axis
    const value = !ui.selected && (key === 'width' || key === 'height') ? ui.board[key] : ui.box[key]
    return Number((value / units[ui.unit]).toFixed(2))
})
function change(input: HTMLInputElement) {
    ed.setAxis(props.axis, input.valueAsNumber * units[ui.unit])
    input.value = String(display.value)
}
</script>

<template>
    <label class="field">
        <span>{{ labels[axis] }}</span>
        <input type="number" :aria-label="compact && (axis === 'width' || axis === 'height') ? ui.t(axis) : labels[axis]"
            step="any" :value="display" @change="change($event.target as HTMLInputElement)" />
    </label>
</template>
