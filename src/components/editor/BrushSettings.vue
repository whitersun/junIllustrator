<script setup lang="ts">
import { computed } from 'vue'
import { Point } from 'fabric'
import { attributes, brushPath, presets } from '@/editor/brushes'
import { useEditor } from '@/editor/editor'
import BrushPreview from './BrushPreview.vue'

const ed = useEditor()
const { ui, ui: { t } } = ed
const maxTolerance = computed(() => ['fill', 'stroke'].includes(ui.wand.attr) ? 255 : 100)
const samples = Array.from({ length: 25 }, (_, i) => new Point(6 + 2.4 * i, 13 - Math.sin(i * .26) * 5))
const choices = presets.map(preset => ({
    preset, path: brushPath(samples, { preset, size: 8, color: 'currentColor', opacity: 100, smoothing: 0 }),
}))
function resize(input: HTMLInputElement) {
    const value = input.valueAsNumber
    if (Number.isFinite(value)) ui.brush.size = Math.max(1, Math.min(500, Math.round(value)))
    input.value = String(ui.brush.size)
}
</script>

<template>
    <div class="space-y-3 border-b p-4">
        <h3 class="flex items-center justify-between font-medium">
            {{ t(ui.tool) }}
            <span v-if="ui.selected" class="text-xs font-normal text-sub">{{ ui.selected }} {{ t('selected') }}</span>
        </h3>
        <template v-if="ui.tool === 'wand'">
            <label class="flex items-center justify-between text-sub">
                {{ t('criterion') }}
                <select v-model="ui.wand.attr" class="field w-32" @change="ui.wand.tolerance = 0">
                    <option v-for="attr in attributes" :key="attr" :value="attr">{{ t(attr) }}</option>
                </select>
            </label>
            <label class="flex items-center gap-2 text-sub">
                {{ t('tolerance') }}
                <input type="range" min="0" :max="maxTolerance" v-model.number="ui.wand.tolerance" class="min-w-0 flex-1 accent-primary" />
                <span class="w-9 text-right tabular-nums">{{ ui.wand.tolerance }}{{ ui.wand.attr === 'opacity' ? '%' : ui.wand.attr === 'thickness' ? 'px' : '' }}</span>
            </label>
            <p class="text-xs leading-5 text-sub">{{ t('wandHint') }}</p>
        </template>
        <template v-else>
            <div v-if="ui.tool === 'brush'" class="grid grid-cols-3 gap-1.5">
                <button v-for="c in choices" :key="c.preset" class="cursor-pointer rounded-md border p-1 text-[11px] hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                    :aria-pressed="ui.brush.preset === c.preset" @click="ui.brush.preset = c.preset">
                    <svg viewBox="0 0 70 26" class="h-6 w-full" aria-hidden="true"><BrushPreview :path="c.path" /></svg>
                    {{ t(c.preset) }}
                </button>
            </div>
            <div class="flex items-center gap-2 text-sub">
                {{ t('diameter') }}
                <input type="range" min="1" max="500" class="min-w-0 flex-1 accent-primary" :aria-label="t('diameter')" v-model.number="ui.brush.size" />
                <label class="field w-17">
                    <input type="number" min="1" max="500" :value="ui.brush.size" :aria-label="t('diameter')" @change="resize($event.target as HTMLInputElement)" />px
                </label>
            </div>
            <template v-if="ui.tool === 'brush'">
                <div class="flex items-center justify-between text-sub">
                    {{ t('ink') }}
                    <label class="field cursor-pointer gap-2 uppercase">
                        <span class="swatch relative size-4.5 rounded-sm" :style="{ backgroundColor: ui.brush.color }">
                            <input type="color" v-model="ui.brush.color" :aria-label="t('ink')" />
                        </span>
                        {{ ui.brush.color }}
                    </label>
                </div>
                <label v-for="key in (['opacity','smoothing'] as const)" :key="key" class="flex items-center gap-2 text-sub">
                    <span class="w-16">{{ t(key) }}</span>
                    <input type="range" :min="key === 'opacity' ? 1 : 0" max="100" class="min-w-0 flex-1 accent-primary" v-model.number="ui.brush[key]" />
                    <span class="w-10 text-right tabular-nums">{{ ui.brush[key] }}%</span>
                </label>
            </template>
            <template v-else>
                <p class="text-xs leading-5 text-sub">{{ t('maskHint') }}</p>
                <button v-if="ui.layers.some(l => l.active && l.masked)" class="cursor-pointer text-primary hover:underline" @click="ed.action('clearMask')">
                    {{ t('clearMask') }}
                </button>
            </template>
        </template>
    </div>
</template>
