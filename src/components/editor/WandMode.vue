<script setup lang="ts">
import { useEditor } from '@/editor/editor'
const ed = useEditor()
const { ui, ui: { t } } = ed
</script>

<template>
    <select class="field w-36" :aria-label="t('wandMode')" v-model="ui.wand.mode" @change="ed.regions.clear()">
        <option v-for="mode in (['auto', 'region', 'byObject'] as const)" :key="mode" :value="mode">{{ t(mode) }}</option>
    </select>
</template>
