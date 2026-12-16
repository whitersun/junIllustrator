<script setup lang="ts">
import { Link2, Unlink2, FlipHorizontal2, FlipVertical2, Maximize, Sun, Moon, Grid2x2, Magnet, Ruler } from '@lucide/vue'
import { useEditor } from '@/editor/editor'
import { presets } from '@/editor/brushes'
import { isMaskTool } from '@/editor/ui'
import AxisField from './AxisField.vue'
import WandMode from './WandMode.vue'
import RegionActions from './RegionActions.vue'

const ed = useEditor()
const { ui, ui: { t } } = ed
const toggles = { snapping: Magnet, grid: Grid2x2, rulers: Ruler }
function resize(input: HTMLInputElement) {
    if (input.validity.valid && Number.isFinite(input.valueAsNumber)) ui.brush.size = input.valueAsNumber
    input.value = String(ui.brush.size)
}
function opacity(input: HTMLInputElement) {
    if (input.validity.valid && Number.isFinite(input.valueAsNumber)) ed.appearance({ opacity: input.valueAsNumber })
    input.value = String(ui.style.opacity)
}
</script>

<template>
    <div class="@container min-w-0 flex-1" @keydown.enter="($event.target as HTMLElement).blur()">
        <div class="hidden items-center justify-center gap-1 @min-[305px]:flex">
            <template v-if="ui.tool === 'wand'">
                <WandMode :class="ui.region && 'hidden! @min-[435px]:flex!'" />
                <label v-if="!ui.region" class="ml-2 flex items-center gap-2 text-sub">
                    {{ t('tolerance') }}
                    <input type="range" class="w-24 accent-primary" v-model.number="ui.wand.tolerance" min="0"
                        :max="ui.maxTolerance" />
                    <span class="w-7 tabular-nums">{{ ui.wand.tolerance }}</span>
                </label>
            </template>
            <template v-else-if="ui.tool === 'brush' || isMaskTool(ui.tool)">
                <select v-if="ui.tool === 'brush'" v-model="ui.brush.preset" class="field w-28" :aria-label="t('brushPreset')">
                    <option v-for="preset in presets" :key="preset" :value="preset">{{ t(preset) }}</option>
                </select>
                <label class="field w-32" :class="ui.region && 'hidden! @min-[410px]:flex!'">
                    <span>{{ t('diameter') }}</span>
                    <input type="number" min="1" max="500" :value="ui.brush.size" @change="resize($event.target as HTMLInputElement)" />px
                </label>
                <input v-if="!ui.region" type="range" class="mx-2 hidden w-28 accent-primary @min-[420px]:block" min="1" max="500"
                    :aria-label="t('diameter')" v-model.number="ui.brush.size" />
                <label v-if="ui.tool === 'brush'" class="swatch relative ml-1 size-5 rounded-sm" :style="{ backgroundColor: ui.brush.color }">
                    <input type="color" :aria-label="t('ink')" v-model="ui.brush.color" />
                </label>
                <div v-else-if="!ui.region" class="flex gap-0.5">
                    <button v-for="mode in (['regionBrush', 'erase', 'restore'] as const)" :key="mode" class="menu-btn hidden! @min-[590px]:flex!"
                        :class="ui.tool === mode && 'bg-muted text-primary'" @click="ed.pick(mode)">{{ t(mode) }}</button>
                </div>
            </template>
            <template v-else-if="ui.selected || ['rect', 'ellipse', 'star', 'polygon', 'pen', 'line', 'pencil', 'text'].includes(ui.tool)">
                <div v-if="ui.type !== 'image' && ui.type !== 'group'" class="mr-2 items-center gap-3" :class="ui.selected ? 'hidden @min-[350px]:flex' : 'flex'">
                    <label v-for="key in (['fill','stroke'] as const)" :key="key" class="swatch relative size-5 rounded-sm"
                        :title="t(key)" :class="!ui.style[key] && 'clear'" :style="{ backgroundColor: ui.style[key] || 'white' }">
                        <span v-if="key === 'stroke' && ui.style.stroke" class="absolute inset-1 bg-background" />
                        <input type="color" :value="ui.style[key] || '#000000'" :aria-label="t('style') + ' · ' + t(key)"
                            @change="ed.appearance({ [key]: ($event.target as HTMLInputElement).value })" />
                    </label>
                </div>
                <template v-if="ui.selected">
                    <AxisField class="w-23" axis="width" compact />
                    <button class="icon" :aria-pressed="ui.ratio" :aria-label="t('ratio')" :title="t('ratio')" @click="ed.toggleRatio()">
                        <Link2 v-if="ui.ratio" /><Unlink2 v-else />
                    </button>
                    <AxisField class="w-23" axis="height" compact />
                    <span class="ml-1 text-sub">{{ ui.unit }}</span>
                    <div class="ml-2 hidden gap-0.5 border-l pl-2 @min-[560px]:flex">
                        <button class="icon" :title="t('flipX')" @click="ed.action('flipX')"><FlipHorizontal2 /></button>
                        <button class="icon" :title="t('flipY')" @click="ed.action('flipY')"><FlipVertical2 /></button>
                    </div>
                </template>
                <label class="field ml-2 w-32" :class="ui.selected > 0 && 'hidden! @min-[475px]:flex!'">
                    {{ t('opacity') }}
                    <input type="number" min="0" max="100" :value="ui.style.opacity" @change="opacity($event.target as HTMLInputElement)" />%
                </label>
            </template>
            <template v-else>
                <button class="menu-btn gap-2 tabular-nums" :aria-label="t('fit')" @click="ed.fit()">
                    <Maximize class="size-4" />{{ Math.round(ui.viewport.zoom * 1000) / 10 }}%
                </button>
                <span class="mx-2 h-5 border-l" />
                <button v-for="(icon, key) in toggles" :key="key" class="icon" :aria-pressed="ui[key]"
                    :aria-label="t('view') + ' · ' + t(key)" :title="t(key)" @click="ed.action(key)"><component :is="icon" /></button>
                <button class="icon" :aria-label="t(ui.dark ? 'light' : 'dark')" @click="ui.dark = !ui.dark">
                    <Sun v-if="ui.dark" /><Moon v-else />
                </button>
            </template>
            <RegionActions v-if="ui.region" />
        </div>
    </div>
</template>
