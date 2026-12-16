<script setup lang="ts">
import { computed, nextTick, ref, watch, type Directive } from 'vue'
import { useVirtualList } from '@vueuse/core'
import { Eye, EyeOff, Lock, LockOpen, ArrowUp, ArrowDown, Trash2, Layers, Group, Type, Image, Spline, Circle, Square, Ungroup, Eraser, Plus, ChevronDown } from '@lucide/vue'
import { useEditor } from '@/editor/editor'
import type { ArtLayer } from '@/editor/model'
import type { Row } from '@/editor/ui'
const ed = useEditor()
const { ui, ui: { t } } = ed
const collapsed = ref(new Set<string>())
const parents = computed(() => ui.board.artLayers ?? [])
const current = computed(() => parents.value.find(l => l.id === ui.activeLayer))
const blocked = computed(() => new Set(parents.value.filter(l => l.hidden || l.locked).map(l => l.id)))
const rows = computed(() => {
    const result: (Row | { header: ArtLayer; count: number })[] = []
    if (!parents.value.length) return ui.layers
    const children = new Map(parents.value.map(l => [l.id, [] as Row[]]))
    for (const row of ui.layers) if (row.parentId) children.get(row.parentId)?.push(row)
    for (const header of [...parents.value].reverse()) {
        const items = children.get(header.id)!
        result.push({ header, count: items.length })
        if (!collapsed.value.has(header.id)) for (const item of items) result.push(item)
    }
    return result
})
const { list, containerProps, wrapperProps, scrollTo } = useVirtualList(rows, { itemHeight: 36, overscan: 14 })
const editing = ref<number | string>(-1)
const vFocus: Directive<HTMLInputElement> = { mounted: el => el.select() }
const icons: Record<string, typeof Group> = { group: Group, text: Type, image: Image, ellipse: Circle, rect: Square }
watch(() => ui.activeId, () => {
    collapsed.value.clear()
    editing.value = -1
    scrollTo(0)
})
function rename(index: number | string, el: HTMLInputElement) {
    if (index !== editing.value) return
    editing.value = -1
    if (typeof index === 'string') ed.editLayer(index, 'rename', el.value)
    else ed.layer(index, 'rename', el.value)
}
function create() {
    ed.newLayer()
    nextTick(() => scrollTo(0))
}
function canMove(direction: number) {
    if (!ui.selected) return current.value && !!parents.value[parents.value.indexOf(current.value) + direction]
    const i = ui.layers.findIndex(l => l.active)
    const next = ui.layers[i - direction]
    return ui.selected === 1 && next && next.parentId === ui.layers[i]?.parentId
}
function act(action: 'up' | 'down' | 'delete') {
    if (ui.selected) void ed.action(action)
    else if (current.value) ed.editLayer(current.value.id, action)
}
</script>

<template>
    <div class="layer-tools flex h-12 shrink-0 items-center gap-1.5 px-3">
        <Layers class="size-4" /><h3 class="font-semibold">{{ t('layers') }}</h3>
        <span class="text-xs text-sub">{{ parents.length || ui.layers.length }}</span>
        <div class="ml-auto flex">
            <button v-if="ui.selected > 1" class="icon" :title="t('group')" @click="ed.action('group')"><Group /></button>
            <button v-if="ui.selected === 1 && ui.type === 'group'" class="icon" :title="t('ungroup')" @click="ed.action('ungroup')"><Ungroup /></button>
            <button class="icon" :disabled="!canMove(1)" :title="t('up')" @click="act('up')"><ArrowUp /></button>
            <button class="icon" :disabled="!canMove(-1)" :title="t('down')" @click="act('down')"><ArrowDown /></button>
            <button class="icon" :disabled="ui.selecting || (!ui.selected && (!current || current.locked))"
                :title="t(ui.region ? 'hideRegion' : !ui.selected && current ? 'deleteLayer' : 'delete')" @click="act('delete')"><Trash2 /></button>
            <button class="icon" :disabled="ui.busy || ui.selecting" :title="t('newLayer')" @click="create"><Plus /></button>
        </div>
    </div>
    <div v-bind="containerProps" class="min-h-0 flex-1 overflow-auto px-2 pb-2">
        <p v-if="!rows.length" class="p-5 text-center text-sub">{{ t('empty') }}</p>
        <div v-bind="wrapperProps">
        <template v-for="{ data: l } in list" :key="'header' in l ? l.header.id : l.index">
        <div v-if="'header' in l" class="layer-header group flex h-9 items-center gap-1 rounded-md px-1.5 hover:bg-muted"
            :class="{ chosen: ui.activeLayer === l.header.id && !ui.selected }">
            <button class="icon" :title="t(l.header.hidden ? 'show' : 'hide')" @click="ed.editLayer(l.header.id, 'hide')">
                <EyeOff v-if="l.header.hidden" /><Eye v-else />
            </button>
            <button class="icon" :disabled="!l.count" :aria-expanded="!collapsed.has(l.header.id)"
                :title="t(collapsed.has(l.header.id) ? 'expandLayer' : 'collapseLayer')"
                @click="collapsed.has(l.header.id) ? collapsed.delete(l.header.id) : collapsed.add(l.header.id)">
                <ChevronDown :class="{ '-rotate-90': collapsed.has(l.header.id) }" />
            </button>
            <input v-if="editing === l.header.id" class="field min-w-0 flex-1" :value="l.header.name" maxlength="120"
                v-focus :aria-label="t('rename')" @blur="rename(l.header.id, $event.target as HTMLInputElement)" @keydown.esc="editing = -1" />
            <button v-else class="h-full min-w-0 flex-1 truncate text-left font-medium" :class="l.header.hidden && 'opacity-50'"
                @click="ed.focusLayer(l.header.id)" @dblclick="editing = l.header.id">{{ l.header.name }}</button>
            <span class="text-xs text-sub">{{ l.count }}</span>
            <button class="icon" :title="t(l.header.locked ? 'unlock' : 'lock')" @click="ed.editLayer(l.header.id, 'lock')">
                <Lock v-if="l.header.locked" /><LockOpen v-else />
            </button>
        </div>
        <div v-else class="layer group flex h-9 items-center gap-1 rounded-md px-1.5 hover:bg-muted" :class="{ chosen: l.active, 'ml-5': l.parentId }">
            <button class="icon size-6" :disabled="blocked.has(l.parentId ?? '')" :title="t(l.visible ? 'hide' : 'show')" @click="ed.layer(l.index, 'hide')"><Eye v-if="l.visible" /><EyeOff v-else /></button>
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
            <button class="icon size-6" :disabled="blocked.has(l.parentId ?? '')" :class="!l.locked && 'opacity-0 group-hover:opacity-100 focus:opacity-100'" :title="t(l.locked ? 'unlock' : 'lock')" @click="ed.layer(l.index, 'lock')">
                <Lock v-if="l.locked" /><LockOpen v-else />
            </button>
        </div>
        </template>
        </div>
    </div>
</template>
