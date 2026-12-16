<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { useEventListener } from '@vueuse/core'
import { FabricImage, Group, Point } from 'fabric'
import { toast } from 'vue-sonner'
import { useEditor } from '@/editor/editor'
import { brushPath, makeBrush, matchStyle } from '@/editor/brushes'
import { maskOf } from '@/editor/mask'
import { maskDrag } from '@/editor/paintStroke'
import type { Item } from '@/editor/model'
import type { RegionMode } from '@/editor/ui'
import BrushPreview from './BrushPreview.vue'

const ed = useEditor()
const { ui, canvas } = ed
const preview = shallowRef<ReturnType<typeof brushPath>>()
const hovering = ref(false)
const crosshair = computed(() => ui.tool === 'wand' || ui.tool === 'pipette')
let pointer: number | undefined
let mask: ReturnType<typeof maskDrag> | undefined
let points: Point[] = []
let frame = 0
let pan: Point | undefined
let strokeMode: RegionMode = 'add'

function regionMode(e: PointerEvent): RegionMode {
    return e.altKey ? 'subtract' : e.shiftKey ? 'add' : ui.regionMode
}

function targetLayer(point: Point) {
    const active = canvas.getActiveObject()
    if (active && canvas.getActiveObjects().length === 1 && active.containsPoint(point)) return active
    const objects = canvas.getObjects()
    return canvas.searchPossibleTargets(objects, point).target ??
        objects.reverse().find(o => o.visible && o.selectable && maskOf(o).length && o.containsPoint(point))
}

function wand(point: Point, e: PointerEvent) {
    const objects = canvas.getObjects()
    const layer = targetLayer(point)
    const mode = regionMode(e)
    if (!layer && (ui.region || ui.selecting) && mode !== 'replace') return
    if (ui.wand.mode === 'region' || (ui.wand.mode === 'auto' && (layer instanceof FabricImage || layer instanceof Group))) {
        if (!layer) return ed.regions.clear()
        if (mode === 'subtract' && layer !== canvas.getActiveObject()) return
        if (layer !== canvas.getActiveObject()) ed.select([layer], 'wand')
        ed.regions.select(layer, mode, point)
        return
    }
    ed.regions.clear()
    const target = canvas.searchPossibleTargets(objects, point).target
    const active = canvas.getActiveObjects()
    const matches = target ? matchStyle(objects, target, ui.wand.attr, ui.wand.tolerance) : []
    const list = e.altKey ? active.filter(o => !matches.includes(o)) :
        e.shiftKey ? [...new Set([...active, ...matches])] : matches
    ed.select(list, 'wand')
}

function begin(e: PointerEvent) {
    if (ui.busy || e.button !== 0 || pointer !== undefined) return
    if (ui.selecting && ui.tool !== 'wand' && ui.tool !== 'regionBrush') return
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const point = canvas.getScenePoint(e)
    if (ui.space) {
        pan = canvas.getViewportPoint(e)
        ui.panning = true
    } else if (ui.tool === 'pipette') return ed.finishPipette(point)
    else if (ui.tool === 'wand') return wand(point, e)
    else if (ui.tool === 'regionBrush') {
        const layer = canvas.getActiveObjects().length === 1 ? canvas.getActiveObject() : targetLayer(point)
        if (!layer) return toast.info(ui.t('pickLayer'))
        if (layer !== canvas.getActiveObject()) ed.select([layer], 'regionBrush')
        strokeMode = regionMode(e)
    } else if (ui.tool !== 'brush') {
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
        mask = maskDrag(items, restore, ui.brush.size, ed.regions.selection?.area)
    }
    pointer = e.pointerId
    const surface = e.currentTarget as HTMLElement
    surface.setPointerCapture(pointer)
    sample(e)
}

function sample(e: PointerEvent, last = false) {
    if (pointer !== undefined && pointer !== e.pointerId) return
    if (pan) {
        const next = canvas.getViewportPoint(e)
        canvas.relativePan(next.subtract(pan))
        pan = next
        ed.view()
        return
    }
    const p = canvas.getScenePoint(e)
    ui.cursor = { x: p.x, y: p.y }
    hovering.value = true
    if (pointer === undefined) return
    const gap = last ? .01 : ui.tool === 'brush' ? .5 + ui.brush.smoothing * .08 : .5
    if (points.length && points[points.length - 1].distanceFrom(p) * ui.viewport.zoom < gap) return
    points.push(p)
    if (mask) {
        mask.sample(p)
        canvas.requestRenderAll()
    } else if (!frame) frame = requestAnimationFrame(() => {
        frame = 0
        preview.value = ui.tool === 'regionBrush' ? {
            d: 'M' + points.map(p => p.x + ' ' + p.y).join('L'), stroke: strokeMode === 'subtract' ? '#ef4444' : '#3385ff',
            strokeWidth: ui.brush.size, opacity: .45, fill: null, transform: [1, 0, 0, 1, 0, 0],
        } : brushPath(points, ui.brush)
    })
}

function reset() {
    cancelAnimationFrame(frame)
    frame = 0
    pointer = undefined
    pan = undefined
    ui.panning = false
    mask = undefined
    preview.value = undefined
    points = []
}

function end(e: PointerEvent) {
    if (pointer !== e.pointerId) return
    sample(e, true)
    if (pan) return reset()
    if (ui.tool === 'regionBrush') {
        const item = canvas.getActiveObject()
        if (item) ed.regions.select(item, strokeMode, { points, size: ui.brush.size })
        return reset()
    }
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
    <div class="absolute inset-0 touch-none overflow-hidden"
        :class="ui.panning ? 'cursor-grabbing' : ui.space ? 'cursor-grab' : crosshair ? 'cursor-crosshair' : ui.selecting && ui.tool !== 'regionBrush' ? 'cursor-wait' : 'cursor-none'"
        @pointerdown.prevent="begin" @pointermove="sample($event)" @pointerup="end" @pointerleave="hovering = false"
        @pointercancel="cancel" @lostpointercapture="cancel" @wheel.prevent="zoom">
        <svg class="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
            <g :transform="'translate(' + ui.viewport.x + ' ' + ui.viewport.y + ') scale(' + ui.viewport.zoom + ')'">
                <g v-if="ui.region" :transform="'matrix(' + ui.region.matrix.join(' ') + ')'" fill="none" stroke-width="1.5">
                    <path :d="ui.region.d" stroke="white" vector-effect="non-scaling-stroke" />
                    <path :d="ui.region.d" stroke="#111827" vector-effect="non-scaling-stroke" stroke-dasharray="5 5">
                        <animate attributeName="stroke-dashoffset" from="0" to="-10" dur="0.8s" repeatCount="indefinite" />
                    </path>
                </g>
                <BrushPreview v-if="preview" :path="preview" />
                <g v-if="hovering && !ui.space && (!ui.selecting || ui.tool === 'regionBrush') && !crosshair" :transform="'translate(' + ui.cursor.x + ' ' + ui.cursor.y + ')'" fill="none">
                    <circle :r="ui.brush.size / 2" stroke="white" :stroke-width="3 / ui.viewport.zoom" />
                    <circle :r="ui.brush.size / 2" stroke="#172238" :stroke-width="1 / ui.viewport.zoom" />
                    <circle :r="1.5 / ui.viewport.zoom" :fill="ui.tool === 'brush' ? ui.brush.color : '#172238'" />
                </g>
            </g>
        </svg>
    </div>
</template>
