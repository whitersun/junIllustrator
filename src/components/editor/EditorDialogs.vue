<script setup lang="ts">
import { reactive, watch } from 'vue'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useEditor } from '@/editor/editor'
import { shortcuts } from '@/editor/ui'
import BoardBackground from './BoardBackground.vue'
const ed = useEditor()
const { ui, ui: { t } } = ed
const form = reactive({ name: '', width: 1200, height: 800, background: '#ffffff' as string | null })
watch(() => ui.modal, m => { if (m === 'new') form.name = t('untitled') })
function close(mode: 'image' | 'vector' | null = null) {
    if (ui.modal === 'close') ui.closing = null
    if (ui.modal === 'pdf') ed.pdf.resolve(mode)
    ui.modal = null
}
</script>

<template>
    <Dialog :open="!!ui.modal" @update:open="!$event && close()">
        <DialogContent class="max-h-[90dvh] overflow-auto" :class="ui.modal === 'close' ? 'sm:max-w-[490px]' : 'sm:max-w-[426px]'">
            <template v-if="ui.modal === 'close'">
                <DialogTitle class="truncate pr-5">{{ t('close') }} “{{ ui.closing?.name }}”?</DialogTitle>
                <DialogDescription>{{ t('warnClose') }}</DialogDescription>
                <div class="mt-1 flex flex-wrap justify-end gap-2">
                    <Button size="sm" variant="ghost" :disabled="ui.busy" @click="close()">{{ t('cancel') }}</Button>
                    <Button size="sm" variant="outline" :disabled="ui.busy" @click="ed.closeTab(false)">{{ t('discard') }}</Button>
                    <Button size="sm" :disabled="ui.busy" @click="ed.closeTab(true)">{{ t('saveClose') }}</Button>
                </div>
            </template>
            <template v-else-if="ui.modal === 'new'">
                <DialogTitle>{{ t('create') }}</DialogTitle>
                <DialogDescription class="sr-only">{{ t('board') }}</DialogDescription>
                <form class="space-y-5" @submit.prevent="ed.create({ ...form, name: form.name.trim() || t('untitled') })">
                    <label class="block">{{ t('name') }}<input class="field mt-2 w-full" v-model="form.name" required maxlength="120" /></label>
                    <div class="flex gap-4">
                        <label v-for="key in (['width', 'height'] as const)" :key="key" class="min-w-0 flex-1">{{ t(key) }} (px)
                            <input type="number" min="1" class="field mt-2 w-full" required v-model.number="form[key]" />
                        </label>
                    </div>
                    <BoardBackground v-model="form.background" />
                    <div class="flex justify-end gap-2">
                        <Button type="button" variant="outline" @click="close()">{{ t('cancel') }}</Button>
                        <Button type="submit">{{ t('create') }}</Button>
                    </div>
                </form>
            </template>
            <template v-else-if="ui.modal === 'pdf'">
                <DialogTitle>{{ t('pdf') }}</DialogTitle>
                <p>{{ ed.pdf.pages }} {{ t('pages') }} · {{ ed.pdf.count }} {{ t('paths') }}</p>
                <DialogDescription>{{ t('caution') }}</DialogDescription>
                <div class="flex flex-wrap gap-2">
                    <Button v-if="ed.pdf.count" @click="close('vector')">{{ t('vector') }}</Button>
                    <Button variant="outline" @click="close('image')">{{ t('raster') }}</Button>
                </div>
            </template>
            <template v-else>
                <DialogTitle>{{ t('shortcuts') }}</DialogTitle>
                <DialogDescription>{{ t('aiHint') }}</DialogDescription>
                <div class="grid grid-cols-2 gap-3">
                    <div v-for="(key, name) in shortcuts" :key="name" class="flex items-center justify-between gap-1">
                        {{ t(name) }} <kbd class="rounded bg-muted px-2 py-1">{{ key }}</kbd>
                    </div>
                </div>
                <Button variant="outline" @click="ui.vi = !ui.vi">{{ ui.vi ? 'English' : 'Tiếng Việt' }}</Button>
            </template>
        </DialogContent>
    </Dialog>
</template>
