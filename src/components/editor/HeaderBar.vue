<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDown, Download, FolderOpen, PanelRight, Redo2, Save, Undo2, Check } from '@lucide/vue'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuShortcut, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { useEditor } from '@/editor/editor'
import type { Key } from '@/editor/ui'
import QuickControls from './QuickControls.vue'

const ed = useEditor()
const { ui, ui: { t } } = ed
type Entry = [Key, string?, boolean?]
const menus = computed((): { name: Key; rows: Entry[] }[] => [
    { name: 'file', rows: [['new', 'Ctrl N'], ['open', 'Ctrl O'], ['import', 'Ctrl ⇧ O'], ['save', 'Ctrl S'], ['sample']] },
    { name: 'edit', rows: [['undo', 'Ctrl Z', !ui.undo], ['redo', 'Ctrl ⇧ Z', !ui.redo],
        ['cut', 'Ctrl X', !ui.selected], ['copy', 'Ctrl C', !ui.selected], ['paste', 'Ctrl V', !ui.clipboard],
        [ui.region ? 'deselect' : 'duplicate', 'Ctrl D', !ui.selected], [ui.region ? 'hideRegion' : 'delete', 'Del', !ui.selected], ['selectAll', 'Ctrl A']] },
    { name: 'object', rows: [['group', 'Ctrl G', ui.selected < 2], ['ungroup', 'Ctrl ⇧ G', ui.selected !== 1 || ui.type !== 'group'],
        ['up', '', ui.selected !== 1], ['down', '', ui.selected !== 1], ['lock', '', ui.selected !== 1], ['hide', '', ui.selected !== 1]] },
    { name: 'view', rows: [['fit', 'Ctrl 0'], ['snapping'], ['grid'], ['rulers'], ['panel'], [ui.dark ? 'light' : 'dark']] },
])
</script>

<template>
    <header class="bar flex h-12 shrink-0 items-center justify-between gap-2 border-b px-3.5">
        <nav class="flex shrink-0 items-center gap-0.5">
            <img src="/jun.svg" class="mr-2 size-8" alt="Jun Illustrator" />
            <DropdownMenu v-for="m in menus" :key="m.name">
                <DropdownMenuTrigger class="menu-btn" :class="m.name !== 'file' && 'max-md:hidden'">{{ t(m.name) }}</DropdownMenuTrigger>
                <DropdownMenuContent align="start" class="min-w-52">
                    <DropdownMenuItem v-for="[key, combo, disabled] in m.rows" :key="key" :disabled="disabled" @select="ed.action(key)">
                        {{ t(key) }} <DropdownMenuShortcut>{{ combo }}</DropdownMenuShortcut>
                        <Check v-if="(key === 'snapping' || key === 'grid' || key === 'rulers' || key === 'panel') && ui[key]" />
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
                <DropdownMenuTrigger class="menu-btn max-lg:hidden">{{ t('help') }}</DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                    <DropdownMenuItem @select="ui.modal = 'help'">{{ t('shortcuts') }}</DropdownMenuItem>
                    <DropdownMenuItem @select="ui.vi = !ui.vi">{{ ui.vi ? 'English' : 'Tiếng Việt' }}</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </nav>
        <QuickControls />
        <div class="flex shrink-0 items-center gap-1">
            <button class="icon max-sm:hidden" :disabled="!ui.undo" :title="t('undo') + ' (Ctrl Z)'" @click="ed.step()"><Undo2 /></button>
            <button class="icon max-sm:hidden" :disabled="!ui.redo" :title="t('redo') + ' (Ctrl Shift Z)'" @click="ed.step(true)"><Redo2 /></button>
            <i class="mx-2 h-5 border-l max-sm:hidden" />
            <button class="icon" :title="t('save') + ' (Ctrl S)'" @click="ed.save('jun')"><Save /></button>
            <button class="icon lg:w-auto lg:gap-2 lg:px-2.5" :title="t('open')" @click="ed.open()"><FolderOpen /><span class="max-lg:hidden">{{ t('open') }}</span></button>
            <DropdownMenu>
                <DropdownMenuTrigger as-child>
                    <Button :aria-label="t('export')" class="mx-1 h-8 bg-primary px-3 text-xs text-white"><Download /><span class="max-sm:hidden">{{ t('export') }}</span><ChevronDown class="size-3" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem @select="ed.save('svg')">SVG · Vector</DropdownMenuItem>
                    <DropdownMenuItem @select="ed.save('png')">PNG · Bitmap</DropdownMenuItem>
                    <DropdownMenuItem @select="ed.save('jun')">JUN · {{ t('save') }}</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <button class="icon" :title="t('panel')" @click="ui.panel = !ui.panel"><PanelRight /></button>
        </div>
    </header>
</template>
