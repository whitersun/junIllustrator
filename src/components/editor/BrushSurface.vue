<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef } from 'vue'
import { useEventListener } from '@vueuse/core'
import { Point } from 'fabric'
import { toast } from 'vue-sonner'
import { useEditor } from '@/editor/editor'
import { brushPath, makeBrush, matchStyle } from '@/editor/brushes'
import { maskOf } from '@/editor/mask'
import { maskDrag } from '@/editor/paintStroke'
import type { Item } from '@/editor/model'
import BrushPreview from './BrushPreview.vue'

const ed = useEditor()
const { ui, canvas } = ed
const preview = shallowRef<ReturnType<typeof brushPath>>()
const hovering = ref(false)
let pointer: number | undefined
let mask: ReturnType<typeof maskDrag> | undefined
let points: Point[] = []
let frame = 0

function wand(point: Point, e: PointerEvent) {
    const objects = canvas.getObjects()
    const target = canvas.searchPossibleTargets(objects, point).target
    const active = canvas.getActiveObjects()
    const matches = target ? matchStyle(objects, target, ui.wand.attr, ui.wand.tolerance) : []
    const list = e.altKey ? active.filter(o => !matches.includes(o)) :
        e.shiftKey ? [...new Set([...active, ...matches])] : matches
    ed.select(list, 'wand')
}

function begin(e: PointerEvent) {
    if (ui.busy || e.button !== 0 || pointer !== undefined) return
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const point = canvas.getScenePoint(e)
    if (ui.tool === 'wand') return wand(point, e)
    if (ui.tool !== 'brush') {
        const restore = (ui.tool === 'restore') !== e.altKey
        let items = canvas.getActiveObjects()
        if (!items.length) {
            const objects = canvas.getObjects()
            const hit = restore ? objects.reverse().find(o => o.visible && o.selectable && maskOf(o).length && o.containsPoint(point)) :
                canvas.searchPossibleTargets(objects, point).target
            if (!hit) return toast.info(ui.t('pickLayer'))
            items = [hit]
            ed.select(items, ui.tool)
        }
        mask = maskDrag(items, restore, ui.brush.size)
    }
    pointer = e.pointerId
    const surface = e.currentTarget as HTMLElement
    surface.setPointerCapture(pointer)
    sample(e)
}

function sample(e: PointerEvent, last = false) {
    if (pointer !== undefined && pointer !== e.pointerId) return
    const p = canvas.getScenePoint(e)
    ui.cursor = { x: p.x, y: p.y }
    hovering.value = true
    if (pointer === undefined) return
    const gap = last ? .01 : mask ? .5 : .5 + ui.brush.smoothing * .08
    if (points.length && points[points.length - 1].distanceFrom(p) * ui.viewport.zoom < gap) return
    points.push(p)
    if (mask) {
        mask.sample(p)
        canvas.requestRenderAll()
    } else if (!frame) frame = requestAnimationFrame(() => {
        frame = 0
        preview.value = brushPath(points, ui.brush)
    })
}

function reset() {
    cancelAnimationFrame(frame)
    frame = 0
    pointer = undefined
    mask = undefined
    preview.value = undefined
    points = []
}

function end(e: PointerEvent) {
    if (pointer !== e.pointerId) return
    sample(e, true)
    if (!mask) {
        const path: Item = makeBrush(points, ui.brush)
        path.label = ui.t('brush') + ' · ' + ui.t(ui.brush.preset)
        canvas.add(path)
    }
    if (!mask || mask.changed()) ed.commit(!!mask)
    reset()
}

function cancel() {
    if (pointer === undefined) return
    mask?.cancel()
    reset()
    canvas.requestRenderAll()
}

function zoom(e: WheelEvent) {
    if (pointer !== undefined) return
    ed.drawing.zoom(ui.viewport.zoom * Math.exp(-e.deltaY * .0015), canvas.getViewportPoint(e))
}

// A half-painted mask is a preview. Never let a shortcut persist it.
useEventListener(window, 'keydown', e => {
    if (pointer === undefined || e.key === 'Alt' || e.key === 'Shift') return
    if (e.key === 'Escape') cancel()
    e.preventDefault()
    e.stopImmediatePropagation()
}, { capture: true })
useEventListener(window, 'blur', cancel)
onBeforeUnmount(cancel)
</script>

<template>
    <div class="absolute inset-0 touch-none overflow-hidden" :class="ui.tool === 'wand' ? 'cursor-crosshair' : 'cursor-none'"
        @pointerdown.prevent="begin" @pointermove="sample($event)" @pointerup="end" @pointerleave="hovering = false"
        @pointercancel="cancel" @lostpointercapture="cancel" @wheel.prevent="zoom">
        <svg v-if="ui.tool !== 'wand'" class="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
            <g :transform="'translate(' + ui.viewport.x + ' ' + ui.viewport.y + ') scale(' + ui.viewport.zoom + ')'">
                <BrushPreview v-if="preview" :path="preview" />
                <g v-if="hovering" :transform="'translate(' + ui.cursor.x + ' ' + ui.cursor.y + ')'" fill="none">
                    <circle :r="ui.brush.size / 2" stroke="white" :stroke-width="3 / ui.viewport.zoom" />
                    <circle :r="ui.brush.size / 2" stroke="#172238" :stroke-width="1 / ui.viewport.zoom" />
                    <circle :r="1.5 / ui.viewport.zoom" :fill="ui.tool === 'brush' ? ui.brush.color : '#172238'" />
                </g>
            </g>
        </svg>
    </div>
</template>
