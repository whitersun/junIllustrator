<script setup lang="ts">
import { computed, ref, type Directive } from 'vue'
import { useVirtualList } from '@vueuse/core'
import { Eye, EyeOff, Lock, LockOpen, ArrowUp, ArrowDown, Trash2, Layers, Group, Type, Image, Spline, Circle, Square, Ungroup, Eraser } from '@lucide/vue'
import { useEditor } from '@/editor/editor'
const ed = useEditor()
const { ui, ui: { t } } = ed
const current = computed(() => ui.layers.find(l => l.active)?.index ?? -1)
const { list, containerProps, wrapperProps } = useVirtualList(computed(() => ui.layers), { itemHeight: 36, overscan: 14 })
const editing = ref(-1)
const vFocus: Directive<HTMLInputElement> = { mounted: el => el.select() }
const icons: Record<string, typeof Group> = { group: Group, text: Type, image: Image, ellipse: Circle, rect: Square }
function rename(index: number, el: HTMLInputElement) {
    if (index === editing.value) ed.layer(index, 'rename', el.value)
    editing.value = -1
}
</script>

<template>
    <div class="flex h-12 shrink-0 items-center gap-2 px-4">
        <Layers class="size-4" /><h3 class="font-semibold">{{ t('layers') }}</h3>
        <span class="text-xs text-sub">{{ ui.layers.length }}</span>
        <div class="ml-auto flex">
            <button v-if="ui.selected > 1" class="icon" :title="t('group')" @click="ed.action('group')"><Group /></button>
            <button v-if="ui.selected === 1 && ui.type === 'group'" class="icon" :title="t('ungroup')" @click="ed.action('ungroup')"><Ungroup /></button>
            <button class="icon" :disabled="ui.selected !== 1 || current === ui.layers.length - 1" :title="t('up')" @click="ed.action('up')"><ArrowUp /></button>
            <button class="icon" :disabled="ui.selected !== 1 || current <= 0" :title="t('down')" @click="ed.action('down')"><ArrowDown /></button>
            <button class="icon" :disabled="!ui.selected" :title="t('delete')" @click="ed.action('delete')"><Trash2 /></button>
        </div>
    </div>
    <div v-bind="containerProps" class="min-h-0 flex-1 overflow-auto px-2 pb-2">
        <p v-if="!ui.layers.length" class="p-5 text-center text-sub">{{ t('empty') }}</p>
        <div v-bind="wrapperProps">
        <div v-for="{ data: l } in list" :key="l.index" class="layer group flex h-9 items-center gap-1 rounded-md px-1.5 hover:bg-muted" :class="{ chosen: l.active }">
            <button class="icon size-6" :title="t(l.visible ? 'hide' : 'show')" @click="ed.layer(l.index, 'hide')"><Eye v-if="l.visible" /><EyeOff v-else /></button>
            <span class="mx-1 flex size-5 shrink-0 items-center justify-center rounded-sm border border-black/10"
                :style="{ backgroundColor: l.color || 'var(--muted)' }">
                <component :is="icons[l.type] || Spline" class="size-3.5" :class="l.color && 'text-white drop-shadow-sm'" />
            </span>
            <input v-if="editing === l.index" class="field min-w-0 flex-1" :value="l.name || t(l.type)" maxlength="100"
                v-focus @blur="rename(l.index, $event.target as HTMLInputElement)" @keydown.esc="editing = -1" />
            <button v-else class="h-full min-w-0 flex-1 cursor-pointer truncate text-left" :class="!l.visible && 'opacity-45'"
                :disabled="l.locked || !l.visible" @click="ed.row(l.index, $event.shiftKey || $event.ctrlKey || $event.metaKey)" @dblclick="editing = l.index">
                {{ l.name || t(l.type) }}
            </button>
            <span v-if="l.masked" :title="t('masked')"><Eraser class="size-3.5 text-sub" /></span>
            <button class="icon size-6" :class="!l.locked && 'opacity-0 group-hover:opacity-100 focus:opacity-100'" :title="t(l.locked ? 'unlock' : 'lock')" @click="ed.layer(l.index, 'lock')">
                <Lock v-if="l.locked" /><LockOpen v-else />
            </button>
        </div>
        </div>
    </div>
</template>
