<script setup lang="ts">
import { computed } from 'vue'
import { useUI } from '@/editor/ui'

const ui = useUI()
const lines = computed(() => {
    const { x, y, zoom } = ui.viewport
    const pixel = (n: number) => Math.floor(n) + .5
    return ui.guides.map(g => {
        const vertical = g.axis === 'x'
        const at = pixel((vertical ? x : y) + g.position * zoom)
        const start = pixel((vertical ? y : x) + g.start * zoom)
        const end = pixel((vertical ? y : x) + g.end * zoom)
        return { axis: g.axis, transform: vertical ? 'translate(' + at + ' 0)' : 'translate(0 ' + at + ')',
            d: vertical ? `M0 ${start}V${end} M-3 ${start}h6 M-3 ${end}h6`
                : `M${start} 0H${end} M${start} -3v6 M${end} -3v6` }
    })
})
</script>

<template>
    <svg v-if="lines.length" aria-hidden="true" class="pointer-events-none absolute inset-0 size-full" fill="none">
        <g v-for="line in lines" :key="line.axis" :data-guide="line.axis" :transform="line.transform">
            <path :d="line.d" stroke="white" stroke-opacity=".55" stroke-width="3" />
            <path :d="line.d" stroke="#e51b81" />
        </g>
    </svg>
</template>
