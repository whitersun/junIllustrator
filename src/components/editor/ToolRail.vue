<script setup lang="ts">
import { MousePointer2, MousePointer, PenTool, Pencil, Square, Circle, Minus, Pentagon, Paintbrush, Eraser, RotateCcw, WandSparkles, Brush,
    Star, Type, Pipette, Hand, ZoomIn, ArrowLeftRight, CircleHelp } from '@lucide/vue'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useEditor } from '@/editor/editor'
import { shortcuts, type Tool } from '@/editor/ui'
const ed = useEditor()
const { ui, ui: { t } } = ed
const icons = { select: MousePointer2, nodes: MousePointer, pen: PenTool, pencil: Pencil, rect: Square,
    brush: Paintbrush, erase: Eraser, restore: RotateCcw, wand: WandSparkles, regionBrush: Brush,
    ellipse: Circle, line: Minus, polygon: Pentagon, star: Star, text: Type, pipette: Pipette, hand: Hand, zoom: ZoomIn }
const groups: Tool[][] = [['select', 'nodes', 'wand', 'regionBrush'], ['pen', 'pencil', 'brush', 'erase', 'restore'],
    ['rect', 'ellipse', 'line', 'polygon', 'star'], ['text', 'pipette'], ['hand', 'zoom']]
</script>

<template>
    <aside class="bar rail flex w-14 shrink-0 flex-col items-center gap-1 overflow-y-auto border-r py-3">
        <div v-for="group in groups" :key="group[0]" class="flex flex-col gap-0.5 border-b pb-1.5">
            <Tooltip v-for="tool in group" :key="tool">
                <TooltipTrigger as-child>
                    <button class="icon tool" :aria-label="t(tool)" :aria-pressed="ui.tool === tool" @click="ed.pick(tool)">
                        <component :is="icons[tool]" :fill="tool === 'select' ? 'currentColor' : 'none'" />
                    </button>
                </TooltipTrigger>
                <TooltipContent side="right">{{ t(tool) }} <kbd class="ml-2 opacity-70">{{ shortcuts[tool] }}</kbd></TooltipContent>
            </Tooltip>
        </div>
        <label v-if="ui.tool === 'brush'" class="swatch relative mt-2 size-7 shrink-0 rounded-md" :title="t('ink')" :style="{ backgroundColor: ui.brush.color }">
            <input type="color" v-model="ui.brush.color" :aria-label="t('ink')" />
        </label>
        <div v-else class="relative mt-2 h-14 w-10 shrink-0">
            <label v-for="key in (['stroke','fill'] as const)" :key="key" :title="t(key)"
                class="swatch absolute size-6 rounded" :class="[key === 'fill' ? 'left-0 top-0' : 'right-0 top-3.5', !ui.style[key] && 'clear']"
                :style="{ backgroundColor: ui.style[key] || 'white' }">
                <span v-if="key === 'stroke' && ui.style.stroke" class="absolute inset-1 rounded-xs bg-white" />
                <input type="color" :value="ui.style[key] || '#000000'" @change="ed.appearance({ [key]: ($event.target as HTMLInputElement).value })" />
            </label>
            <button class="absolute -right-0.5 -top-1 cursor-pointer" :title="t('swap')" @click="ed.appearance({ fill: ui.style.stroke, stroke: ui.style.fill })"><ArrowLeftRight class="size-3" /></button>
        </div>
        <button class="icon mt-auto" :title="t('shortcuts')" @click="ui.modal = 'help'"><CircleHelp /></button>
    </aside>
</template>
