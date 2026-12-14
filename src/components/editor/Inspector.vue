<script setup lang="ts">
import { ref, computed } from 'vue'
import { AlignHorizontalJustifyStart, AlignHorizontalJustifyCenter, AlignHorizontalJustifyEnd,
    AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, FlipHorizontal2, FlipVertical2,
    RotateCw, Link2, Unlink2, ChevronDown, Minus, SquareDashed, PanelsTopLeft } from '@lucide/vue'
import { useEditor } from '@/editor/editor'
import { units, type Axis } from '@/editor/ui'
import LayerList from './LayerList.vue'
import BrushSettings from './BrushSettings.vue'
const ed = useEditor()
const { ui, ui: { t } } = ed
const fields = computed<Axis[]>(() => ui.selected ? ['x', 'y', 'width', 'height'] : ['width', 'height'])
const labels = { x: 'X', y: 'Y', width: 'W', height: 'H', angle: '°' }
const alignments = { left: AlignHorizontalJustifyStart, center: AlignHorizontalJustifyCenter, right: AlignHorizontalJustifyEnd,
    top: AlignVerticalJustifyStart, middle: AlignVerticalJustifyCenter, bottom: AlignVerticalJustifyEnd }
const colors = ['#102e48', '#2463eb', '#38b5bf', '#49ac6e', '#fbc447', '#ff7139', '#e93862', '#ffffff']
const expanded = ref(true)
const side = ref(282)
const style = computed(() => ui.style)

function resize(e: PointerEvent) {
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)
    target.onpointermove = ev => { side.value = Math.max(245, Math.min(innerWidth * .45, innerWidth - ev.clientX, 450)) }
    target.onlostpointercapture = () => { target.onpointermove = null }
}
function display(key: Axis) {
    const value = !ui.selected && (key === 'width' || key === 'height') ? ui.board[key] : ui.box[key]
    return Number((value / (key === 'angle' ? 1 : units[ui.unit])).toFixed(2))
}
function change(key: Axis, el: HTMLInputElement) {
    ed.setAxis(key, el.valueAsNumber * (key === 'angle' ? 1 : units[ui.unit]))
    el.value = String(display(key))
}
function paint(key: 'fill' | 'stroke', input: HTMLInputElement) {
    const hex = input.value.replace('#', '')
    if (/^[0-9a-f]{6}$/i.test(hex)) ed.appearance({ [key]: '#' + hex })
    input.value = style.value[key].slice(1).toUpperCase()
}
function number(key: 'opacity' | 'size' | 'thickness', el: HTMLInputElement) {
    if (el.validity.valid && Number.isFinite(el.valueAsNumber)) ed.appearance({ [key]: el.valueAsNumber })
    el.value = String(style.value[key])
}
</script>

<template>
    <aside class="bar relative z-10 flex shrink-0 flex-col border-l max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:shadow-lg"
        :style="{ width: side + 'px' }" @keydown.enter="($event.target as HTMLElement).blur()">
        <div class="absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize touch-none max-md:hidden" @pointerdown="resize" />
        <button class="section-title h-12 shrink-0 border-b px-4" @click="expanded = !expanded">
            {{ t('props') }} <ChevronDown :class="{ '-rotate-90': !expanded }" />
        </button>
        <div v-show="expanded" :key="ui.tool" class="max-h-[61%] shrink-0 overflow-auto">
            <BrushSettings v-if="['brush', 'erase', 'restore', 'wand'].includes(ui.tool)" />
            <template v-else>
            <div class="space-y-3 border-b p-4">
                <div class="flex h-5 items-center gap-2 font-medium">
                    <SquareDashed v-if="ui.selected" class="size-4 text-sub" /><PanelsTopLeft v-else class="size-4 text-sub" />
                    {{ ui.selected ? t('transform') : t('board') }}
                    <select class="ml-auto cursor-pointer text-xs text-sub" :aria-label="t('unit')" v-model="ui.unit">
                        <option v-for="(_, unit) in units" :key="unit">{{ unit }}</option>
                    </select>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <label v-for="k in fields" :key="k" class="field">
                        <span>{{ labels[k] }}</span>
                        <input type="number" :aria-label="labels[k]" step="any" :value="display(k)" @change="change(k, $event.target as HTMLInputElement)" />
                    </label>
                    <template v-if="ui.selected">
                        <label class="field"><RotateCw /><input type="number" :aria-label="t('angle')" :value="display('angle')" step="any" @change="change('angle', $event.target as HTMLInputElement)" />°</label>
                        <div class="flex justify-between">
                            <button class="icon" :aria-pressed="ui.ratio" :title="t('ratio')" @click="ui.ratio = !ui.ratio"><Link2 v-if="ui.ratio" /><Unlink2 v-else /></button>
                            <button class="icon" :title="t('flipX')" @click="ed.action('flipX')"><FlipHorizontal2 /></button>
                            <button class="icon" :title="t('flipY')" @click="ed.action('flipY')"><FlipVertical2 /></button>
                        </div>
                    </template>
                </div>
                <div v-if="ui.selected" class="flex justify-between">
                    <button v-for="(icon, axis) in alignments" :key="axis" class="icon" :title="t(axis)" @click="ed.align(axis)"><component :is="icon" /></button>
                </div>
            </div>
            <div v-if="ui.type === 'text'" class="flex gap-2 border-b p-4">
                <select class="field min-w-0 flex-1" :value="style.family" :aria-label="t('font')" @change="ed.appearance({ family: ($event.target as HTMLSelectElement).value })">
                    <option v-for="font in ['Arial', 'Be Vietnam Pro', 'Times New Roman', 'Georgia', 'Courier New', 'Verdana']" :key="font">{{ font }}</option>
                </select>
                <label class="field w-20"><input type="number" min="1" max="1000" :aria-label="t('fontSize')" :value="style.size" @change="number('size', $event.target as HTMLInputElement)" />px</label>
            </div>
            <div class="space-y-3 border-b p-4">
                <h3 class="font-medium">{{ t('style') }}</h3>
                <template v-if="ui.type !== 'image' && (ui.type !== 'group' || ui.selected > 1)">
                    <div v-for="key in (['fill', 'stroke'] as const)" :key="key" class="flex items-center gap-2">
                        <span class="w-12 shrink-0 text-sub">{{ t(key) }}</span>
                        <div class="field paint-field flex-1">
                            <label class="swatch relative size-4.5 shrink-0 rounded-sm" :class="{ clear: !style[key] }" :style="{ backgroundColor: style[key] || 'white' }">
                                <input type="color" :value="style[key] || '#222222'" @change="paint(key, $event.target as HTMLInputElement)" />
                            </label>
                            <input maxlength="7" :aria-label="t(key)" placeholder="—" :value="style[key].slice(1).toUpperCase()" @change="paint(key, $event.target as HTMLInputElement)" />
                        </div>
                        <label v-if="key === 'stroke'" class="field paint-field w-14">
                            <input type="number" min="0" max="500" step="any" :value="style.thickness" :aria-label="t('thickness')" @change="number('thickness', $event.target as HTMLInputElement)" />px
                        </label>
                        <button class="icon clear-paint" :title="t('none')" @click="ed.appearance({ [key]: '' })"><Minus /></button>
                    </div>
                    <div class="flex justify-between py-1">
                        <button v-for="c in colors" :key="c" class="size-5.5 cursor-pointer rounded-full border border-black/10 hover:scale-110" :style="{ backgroundColor: c }" :title="c" @click="ed.appearance({ fill: c })" />
                    </div>
                </template>
                <button v-else-if="ui.type === 'group'" class="cursor-pointer text-primary" @click="ed.action('ungroup')">{{ t('hintGroup') }}</button>
                <div class="flex items-center gap-2.5">
                    <span class="min-w-14 text-sub">{{ t('opacity') }}</span>
                    <input class="min-w-0 flex-1 cursor-pointer accent-primary" type="range" min="0" max="100" :value="style.opacity" :aria-label="t('opacity')" @change="number('opacity', $event.target as HTMLInputElement)" />
                    <label class="field w-16"><input type="number" min="0" max="100" :value="style.opacity" @change="number('opacity', $event.target as HTMLInputElement)" />%</label>
                </div>
            </div>
            </template>
        </div>
        <LayerList />
    </aside>
</template>
