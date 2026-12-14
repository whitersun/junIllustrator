<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { Check, ChevronDown, Plus, X } from '@lucide/vue'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useEditor } from '@/editor/editor'

const ed = useEditor()
const { ui, ui: { t } } = ed
const strip = ref<HTMLDivElement>()
const tabs = computed(() => {
    const counts = new Map<string, number>()
    return ui.tabs.map(tab => {
        const n = (counts.get(tab.name) ?? 0) + 1
        counts.set(tab.name, n)
        return { ...tab, label: n === 1 ? tab.name : tab.name + ' (' + n + ')', n }
    })
})
function rename(input: HTMLInputElement) {
    const name = input.value.trim() || ui.board.name
    input.value = name
    if (name === ui.board.name) return
    ui.board.name = name
    ed.commit()
}
function scroll(e: WheelEvent) {
    if (strip.value && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        strip.value.scrollLeft += e.deltaY
        e.preventDefault()
    }
}
async function navigate(index: number, step: number) {
    const tab = ui.tabs[(index + step + ui.tabs.length) % ui.tabs.length]
    await ed.switchTab(tab.id)
    await nextTick()
    strip.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()
}
function revealActive() {
    strip.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
watch(() => ui.activeId, revealActive, { flush: 'post' })
useResizeObserver(strip, revealActive)
</script>

<template>
    <div class="flex h-10 shrink-0 items-center gap-1 border-b bg-muted px-1">
        <div ref="strip" role="tablist" :aria-label="t('tabs')" class="flex min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none]" @wheel="scroll">
            <div v-for="(tab, i) in tabs" :key="tab.id" role="tab" :aria-label="tab.label"
                :aria-selected="tab.id === ui.activeId" :tabindex="tab.id === ui.activeId ? 0 : -1"
                :title="tab.label + (tab.dirty ? ' · ' + t('unsaved') : '')"
                class="flex h-8 w-max min-w-32 max-w-full shrink-0 cursor-pointer items-center gap-1 rounded-md pr-1 pl-3"
                :class="tab.id === ui.activeId ? 'bg-background text-foreground shadow-xs' : 'text-sub hover:bg-background/60'"
                @click="ed.switchTab(tab.id)" @keydown.left.stop.prevent="navigate(i, -1)" @keydown.right.stop.prevent="navigate(i, 1)"
                @keydown.delete.stop.prevent="ed.requestClose(tab.id)">
                <span v-if="tab.dirty" class="mr-1 size-1.5 shrink-0 rounded-full bg-primary" :aria-label="t('unsaved')" />
                <input v-if="tab.id === ui.activeId" :aria-label="t('name')" :value="ui.board.name"
                    class="max-w-40 flex-1 truncate rounded px-1 py-1 font-medium focus:bg-background"
                    :size="Math.min(22, Math.max(6, ui.board.name.length + 2))" maxlength="120"
                    @keydown.stop @keydown.enter="($event.target as HTMLInputElement).blur()"
                    @keydown.esc="($event.target as HTMLInputElement).value = ui.board.name; ($event.target as HTMLInputElement).blur()"
                    @change="rename($event.target as HTMLInputElement)" />
                <span v-else class="max-w-40 flex-1 truncate">{{ tab.name }}</span>
                <span v-if="tab.n > 1" class="text-sub">({{ tab.n }})</span>
                <button class="grid size-6 shrink-0 place-items-center rounded text-sub hover:bg-foreground/10 hover:text-foreground"
                    :aria-label="t('close') + ' ' + tab.label" :title="t('close')" @click.stop="ed.requestClose(tab.id)">
                    <X class="size-3.5" />
                </button>
            </div>
        </div>
        <button class="icon" :title="t('new')" @click="ui.modal = 'new'"><Plus /></button>
        <DropdownMenu v-if="tabs.length > 1">
            <DropdownMenuTrigger class="icon ml-auto" :title="t('tabs')"><ChevronDown /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="max-h-80 w-60 overflow-y-auto">
                <DropdownMenuItem v-for="tab in tabs" :key="tab.id" @select="ed.switchTab(tab.id)">
                    <span class="truncate">{{ tab.label }}</span>
                    <span v-if="tab.dirty" class="size-1.5 shrink-0 rounded-full bg-primary" />
                    <Check v-if="tab.id === ui.activeId" class="ml-auto" />
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    </div>
</template>
