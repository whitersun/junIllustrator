<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref, watchEffect } from 'vue'
import { Toaster } from 'vue-sonner'
import 'vue-sonner/style.css'
import { FileInput, LoaderCircle } from '@lucide/vue'
import { TooltipProvider } from '@/components/ui/tooltip'
import HeaderBar from '@/components/editor/HeaderBar.vue'
import DocumentTabs from '@/components/editor/DocumentTabs.vue'
import ToolRail from '@/components/editor/ToolRail.vue'
import Workspace from '@/components/editor/Workspace.vue'
import Inspector from '@/components/editor/Inspector.vue'
import StatusBar from '@/components/editor/StatusBar.vue'
import EditorDialogs from '@/components/editor/EditorDialogs.vue'
import { useUI } from '@/editor/ui'
import { Editor, editorKey } from '@/editor/editor'
import { bindKeys } from '@/editor/keyboard'
import { accept } from '@/io/files'

const ui = useUI()
const ed = new Editor(ui)
provide(editorKey, ed)
const drag = ref(false)
const input = ref<HTMLInputElement>()
let unbind: () => void
onMounted(() => {
    ed.input = input.value
    unbind = bindKeys(ed)
})
onBeforeUnmount(() => unbind?.())
watchEffect(() => {
    document.documentElement.classList.toggle('dark', ui.dark)
    document.documentElement.lang = ui.vi ? 'vi' : 'en'
    localStorage.setItem('jun-lang', ui.vi ? 'vi' : 'en')
    localStorage.setItem('jun-snapping', ui.snapping ? 'on' : 'off')
})
function drop(e: DragEvent) {
    drag.value = false
    if (ui.modal) return
    const files = e.dataTransfer?.files
    if (files?.length) void ed.openFiles([...files], e.shiftKey)
}
function choose(el: HTMLInputElement) {
    if (el.files?.length) void ed.openFiles([...el.files])
    el.value = ''
}
</script>

<template>
    <TooltipProvider :delay-duration="300">
        <main class="relative flex h-dvh flex-col overflow-hidden select-none" @dragover.prevent="drag = true"
            @dragleave="!$event.relatedTarget && (drag = false)" @drop.prevent="drop">
            <input ref="input" class="hidden" type="file" multiple :accept="accept" @change="choose($event.target as HTMLInputElement)" />
            <HeaderBar />
            <div class="relative flex min-h-0 flex-1">
                <ToolRail />
                <div class="flex min-w-0 flex-1 flex-col">
                    <DocumentTabs />
                    <Workspace />
                </div>
                <Inspector v-if="ui.panel" />
            </div>
            <StatusBar />
            <div v-if="drag || ui.busy" class="absolute inset-0 z-30 grid place-content-center bg-background/60 backdrop-blur-[2px]" :class="drag && 'pointer-events-none'">
                <div class="bar flex items-center gap-3 rounded-xl border px-6 py-4 text-sm font-medium shadow-lg">
                    <FileInput v-if="drag" class="text-primary" /><LoaderCircle v-else class="animate-spin text-primary" />
                    {{ ui.t(drag ? 'drop' : 'loading') }}
                </div>
            </div>
        </main>
        <EditorDialogs />
        <Toaster position="bottom-center" :theme="ui.dark ? 'dark' : 'light'" />
    </TooltipProvider>
</template>
