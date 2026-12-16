<script setup lang="ts">
import { Minus, Plus, Maximize, CheckCheck, Grid2x2, Ruler, Moon, Sun, Magnet } from '@lucide/vue'
import { units } from '@/editor/ui'
import { useEditor } from '@/editor/editor'
const ed = useEditor()
const { ui, ui: { t } } = ed
const measure = (value: number) => Number((value / units[ui.unit]).toFixed(1))
</script>

<template>
    <footer class="bar flex h-9 shrink-0 items-center gap-1 border-t px-2 text-[11px] text-sub tabular-nums">
        <button class="icon" :title="t('zoomOut')" @click="ed.drawing.zoom(ui.viewport.zoom * .8)"><Minus /></button>
        <button class="w-12 cursor-pointer text-foreground" @click="ed.drawing.zoom(1)">{{ Math.round(ui.viewport.zoom * 1000) / 10 }}%</button>
        <button class="icon" :title="t('zoomIn')" @click="ed.drawing.zoom(ui.viewport.zoom * 1.25)"><Plus /></button>
        <button class="icon" :title="t('fit')" @click="ed.fit()"><Maximize /></button>
        <span class="mx-2 h-4 border-l" />
        <span>{{ measure(ui.board.width) }} × {{ measure(ui.board.height) }} {{ ui.unit }}</span>
        <span class="ml-4 hidden w-40 md:inline">X {{ measure(ui.cursor.x) }} &nbsp; Y {{ measure(ui.cursor.y) }}</span>
        <span class="hidden min-w-0 truncate lg:block">{{ ui.guides.length ? t('hintSnap') : ui.tool === 'pen' ? t('hintPen') : ui.tool === 'nodes' ? t('hintNodes') :
            ui.tool === 'pipette' ? t('hintPipette') : ui.region ? t('regionHint') : ['brush', 'regionBrush', 'erase', 'restore'].includes(ui.tool) ? t('sizeHint') : ui.selected ? ui.selected + ' ' + t('selected') : t('hintOpen') }}</span>
        <div class="ml-auto flex items-center gap-1">
            <span class="mr-3 hidden items-center gap-1.5 sm:flex" :class="ui.status === 'failed' && 'text-destructive'">
                <CheckCheck v-if="ui.status === 'saved'" class="size-4 text-emerald-600" />{{ t(ui.status) }}
            </span>
            <button class="icon" :aria-pressed="ui.snapping" :aria-label="t('snapping')" :title="t('snapping') + ' · ' + t('hintSnap')" @click="ui.snapping = !ui.snapping"><Magnet /></button>
            <button class="icon" :aria-pressed="ui.grid" :title="t('grid')" @click="ui.grid = !ui.grid"><Grid2x2 /></button>
            <button class="icon max-sm:hidden" :aria-pressed="ui.rulers" :title="t('rulers')" @click="ui.rulers = !ui.rulers"><Ruler /></button>
            <button class="icon" :aria-label="t(ui.dark ? 'light' : 'dark')" :title="t(ui.dark ? 'light' : 'dark')" @click="ui.dark = !ui.dark"><Sun v-if="ui.dark" /><Moon v-else /></button>
        </div>
    </footer>
</template>
