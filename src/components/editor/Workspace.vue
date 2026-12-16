<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, computed } from 'vue'
import { useEditor } from '@/editor/editor'
import { units, isMaskTool } from '@/editor/ui'
import SnapGuides from './SnapGuides.vue'
import BrushSurface from './BrushSurface.vue'
const ed = useEditor()
const ui = ed.ui
const host = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
const width = ref(0), height = ref(0)
const px = (v: number) => v + 'px'
const paper = computed(() => ({
    left: px(ui.viewport.x), top: px(ui.viewport.y), width: px(ui.board.width * ui.viewport.zoom),
    height: px(ui.board.height * ui.viewport.zoom),
}))
const scale = computed(() => ui.viewport.zoom * units[ui.unit])
const interval = computed(() => {
    const rough = 66 / scale.value
    const power = Math.pow(10, Math.floor(Math.log10(rough)))
    return ([1, 2, 5, 10].find(n => n * power >= rough) ?? 10) * power
})
const step = computed(() => interval.value * scale.value)
function marks(axis: 'x' | 'y') {
    const offset = ui.viewport[axis]
    const start = Math.floor(-offset / step.value)
    const length = Math.ceil((axis === 'x' ? width.value : height.value) / step.value) + 2
    return Array.from({ length }, (_, i) => ({
        label: Number(((start + i) * interval.value).toFixed(2)), position: px(offset + (start + i) * step.value),
    }))
}
const horizontal = computed(() => marks('x'))
const vertical = computed(() => marks('y'))
const observer = new ResizeObserver(([entry]) => {
    width.value = entry.contentRect.width
    height.value = entry.contentRect.height
    if (!ed.canvas || !width.value || !height.value) return
    ed.canvas.setDimensions({ width: width.value, height: height.value })
    ed.fit()
})
onMounted(() => {
    void ed.mount(canvas.value!)
    observer.observe(host.value!)
})
onBeforeUnmount(() => { observer.disconnect(); ed.regions.clear(); void ed.canvas?.dispose() })
</script>

<template>
    <section class="stage relative min-h-0 min-w-0 flex-1 overflow-hidden">
        <template v-if="ui.rulers">
            <span class="bar absolute top-0 left-0 size-[22px] border-r border-b text-center text-[10px] leading-[21px] text-sub">{{ ui.unit }}</span>
            <div class="bar ruler absolute inset-x-0 top-0 ml-[22px] h-[22px] overflow-hidden border-b">
                <span v-for="m in horizontal" :key="m.label" class="tick" :style="{ left: m.position, width: px(step) }">{{ m.label }}</span>
            </div>
            <div class="bar ruler vertical absolute inset-y-0 left-0 mt-[22px] w-[22px] overflow-hidden border-r">
                <span v-for="m in vertical" :key="m.label" class="tick" :style="{ top: m.position, width: px(step) }">{{ m.label }}</span>
            </div>
        </template>
        <div ref="host" class="absolute inset-0 overflow-hidden" :class="{ 'mt-[22px] ml-[22px]': ui.rulers, grabbing: ui.panning }">
            <div class="absolute bg-white shadow-[0_3px_14px_#27334e20,0_0_0_1px_#17274910]"
                :class="{ 'paper-transparent': ui.board.background === null }"
                :style="[paper, { backgroundColor: ui.board.background ?? undefined }]">
                <span class="absolute -top-6 left-0 text-[11px] text-sub">{{ ui.t('board') }} 1</span>
            </div>
            <canvas ref="canvas" />
            <div v-if="ui.grid" class="paper-grid pointer-events-none absolute" :style="[paper, { backgroundSize: px(step * .2) }]" />
            <SnapGuides />
            <BrushSurface v-if="ui.tool === 'brush' || ui.tool === 'pipette' || isMaskTool(ui.tool)" :key="ui.activeId + ui.tool" />
        </div>
    </section>
</template>
