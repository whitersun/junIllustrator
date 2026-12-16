import { Point, util, type FabricObject, type TMat2D } from 'fabric'
import { toast } from 'vue-sonner'
import { maskOf, setMask, type MaskRegion } from './mask'
import type { RegionJob } from './regionPixels'
import type { RegionMode, UI } from './ui'

interface Selection {
    item: FabricObject
    bits: Uint8Array
    area: MaskRegion
    count: number
}
interface RegionRequest {
    source: Point | { points: Point[]; size: number }
    mode: RegionMode
    tolerance: number
    contiguous: boolean
}

// Sample the source layer, including parts hidden by its editable mask.
// The selection is in layer coordinates so rotation and non-uniform scales survive.
function sampleLayer(item: FabricObject, point?: Point, stroke?: { points: Point[]; size: number }) {
    const w = Math.max(1, item.width + item.strokeWidth)
    const h = Math.max(1, item.height + item.strokeWidth)
    const scale = Math.min(1, 4096 / Math.max(w, h), Math.sqrt(4194304 / (w * h)))
    const width = Math.ceil(w * scale), height = Math.ceil(h * scale)
    const matrix: TMat2D = [w / width, 0, 0, h / height, -w / 2, -h / 2]
    const inverse = util.invertTransform(util.multiplyTransformMatrices(item.calcTransformMatrix(), matrix))
    const pixel = point?.transform(inverse)
    if (pixel && (pixel.x < 0 || pixel.y < 0 || pixel.x >= width || pixel.y >= height)) return
    const el = document.createElement('canvas')
    el.width = width
    el.height = height
    const ctx = el.getContext('2d', { willReadFrequently: true })!
    ctx.setTransform(...inverse)
    if (stroke) {
        const { points, size } = stroke
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.lineWidth = size
        ctx.beginPath()
        if (points.length === 1) {
            ctx.arc(points[0].x, points[0].y, size / 2, 0, 2 * Math.PI)
            ctx.fill()
        } else {
            ctx.moveTo(points[0].x, points[0].y)
            for (const p of points) ctx.lineTo(p.x, p.y)
            ctx.stroke()
        }
    } else {
        const mask = item.clipPath
        try {
            if (mask) item.set({ clipPath: undefined, dirty: true })
            item.render(ctx)
        } finally {
            if (mask) item.set({ clipPath: mask, dirty: true })
        }
    }
    const rgba = ctx.getImageData(0, 0, width, height).data
    const seed = pixel && Math.floor(pixel.y) * width + Math.floor(pixel.x)
    if (seed !== undefined && !rgba[seed * 4 + 3]) return
    return { width, height, matrix, seed, rgba }
}

export class Regions {
    selection?: Selection
    private pending: RegionRequest[] = []
    private worker?: Worker
    private sampling?: FabricObject
    private controls?: { hasControls: boolean; hasBorders: boolean }
    private ui: UI

    constructor(ui: UI) { this.ui = ui }

    private stopSampling() {
        this.worker?.terminate()
        this.worker = undefined
        this.sampling = undefined
        this.pending.length = 0
        this.ui.selecting = false
    }

    clear() {
        this.stopSampling()
        this.deselect()
    }

    private deselect() {
        if (this.controls && this.selection) {
            this.selection.item.set(this.controls)
            this.selection.item.canvas?.requestRenderAll()
        }
        this.controls = undefined
        this.selection = undefined
        this.ui.region = undefined
    }

    sync(active?: FabricObject) {
        if (this.sampling && this.sampling !== active) return this.clear()
        const current = this.selection
        if (!current) return
        if (current.item !== active) return this.clear()
        if (!this.controls) {
            this.controls = { hasControls: active.hasControls, hasBorders: active.hasBorders }
            active.set({ hasControls: false, hasBorders: false })
            active.canvas?.requestRenderAll()
        }
        this.ui.region = {
            d: current.area.d, count: current.count,
            matrix: util.multiplyTransformMatrices(active.calcTransformMatrix(), current.area.matrix),
        }
    }

    select(item: FabricObject, mode: RegionMode, source: RegionRequest['source']) {
        if (!item.selectable || !item.visible) return
        const target = this.sampling ?? this.selection?.item
        if (target && target !== item) this.clear()
        const { tolerance, contiguous } = this.ui.wand
        this.pending.push({ source, mode, tolerance, contiguous })
        if (!this.sampling) this.next(item)
    }

    private failed() {
        this.stopSampling()
        toast.error(this.ui.t('regionFailed'))
    }

    // Queue gestures, not full layer snapshots. Each operation uses the last completed selection.
    private next(item: FabricObject) {
        try {
            while (this.pending.length) {
                const { source, mode, tolerance, contiguous } = this.pending.shift()!
                const previous = mode === 'replace' ? undefined : this.selection?.bits
                if (mode === 'subtract' && !previous) continue
                const sample = source instanceof Point ? sampleLayer(item, source) : sampleLayer(item, undefined, source)
                if (!sample) {
                    if (mode === 'replace') this.deselect()
                    continue
                }
                const { matrix, ...data } = sample
                const job: RegionJob = { ...data, previous, subtract: mode === 'subtract', tolerance, contiguous }
                const worker = this.worker ??= new Worker(new URL('./region.worker.ts', import.meta.url), { type: 'module' })
                this.sampling = item
                this.ui.selecting = true
                worker.onerror = () => { if (this.worker === worker) this.failed() }
                worker.onmessage = ({ data }: MessageEvent<{ error?: boolean; bits: Uint8Array; d: string; count: number }>) => {
                    if (this.worker !== worker) return
                    if (data.error) return this.failed()
                    if (data.d) {
                        this.selection = { item, bits: data.bits, count: data.count, area: { d: data.d, matrix } }
                        this.sync(item)
                    } else this.deselect()
                    this.next(item)
                }
                worker.postMessage(job, [data.rgba.buffer])
                return
            }
            this.stopSampling()
        } catch { this.failed() }
    }

    apply(restore: boolean) {
        if (!this.selection) return false
        const { item, area } = this.selection
        if (!item.visible || !item.selectable || (restore && !maskOf(item).length)) return false
        setMask(item, [...maskOf(item), { restore, region: area, matrix: [1, 0, 0, 1, 0, 0], points: [], width: 1 }])
        return true
    }
}
