<script setup lang="ts">
import { RotateCcw, Eraser, X } from '@lucide/vue'
import { useEditor } from '@/editor/editor'
const ed = useEditor()
const { ui, ui: { t } } = ed
</script>

<template>
    <div class="flex shrink-0 items-center gap-1">
        <button class="menu-btn gap-1.5 text-xs" :disabled="ui.selecting" @click="ed.action('hideRegion')">
            <Eraser class="size-4" />{{ t('hideRegion') }}
        </button>
        <button class="menu-btn gap-1.5 text-xs" :disabled="ui.selecting || !ui.layers.some(l => l.active && l.masked)" @click="ed.action('showRegion')">
            <RotateCcw class="size-4" />{{ t('showRegion') }}
        </button>
        <button class="icon" :title="t('deselect') + ' (Esc)'" :aria-label="t('deselect')" @click="ed.action('deselect')"><X /></button>
    </div>
</template>
