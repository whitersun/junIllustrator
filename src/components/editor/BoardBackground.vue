<script setup lang="ts">
import { ref, watch } from 'vue'
import { useEditor } from '@/editor/editor'

const { ui: { t } } = useEditor()
const background = defineModel<string | null>()
const lastColor = ref(background.value || '#ffffff')
watch(background, value => { if (value) lastColor.value = value })

function setHex(el: HTMLInputElement) {
    const hex = el.value.trim().replace(/^#/, '')
    if (/^[0-9a-f]{6}$/i.test(hex)) {
        background.value = '#' + hex.toLowerCase()
        if (el.type !== 'color') el.value = hex.toUpperCase()
    } else el.value = background.value?.slice(1).toUpperCase() ?? ''
}
</script>

<template>
    <div class="flex items-center gap-2">
        <span class="shrink-0 text-sub">{{ t('background') }}</span>
        <div class="field paint-field flex-1" :title="background === undefined ? t('defaultBackground') : undefined">
            <label class="swatch relative size-4.5 shrink-0 rounded-sm" :class="{ 'paper-transparent': background === null }"
                :style="{ backgroundColor: background || '#ffffff' }">
                <input type="color" :aria-label="t('chooseBackground')" :value="background || '#ffffff'"
                    @change="setHex($event.target as HTMLInputElement)" />
            </label>
            <input maxlength="7" :aria-label="t('background')" :value="background?.slice(1).toUpperCase() ?? ''"
                :placeholder="background === null ? t('transparent') : 'FFFFFF'"
                @keydown.enter.prevent="($event.target as HTMLInputElement).blur()" @change="setHex($event.target as HTMLInputElement)" />
        </div>
        <button type="button" class="icon" :title="t('transparent')" :aria-pressed="background === null"
            @click="background = background === null ? lastColor : null">
            <span class="paper-transparent size-4.5 rounded-sm border border-black/10" />
        </button>
    </div>
</template>
