import type { Canvas, FabricObject } from 'fabric'
import type { UI } from './ui'

type Bounds = { left: number; top: number; width: number; height: number }
type Anchor = { position: number; box: Bounds; center: boolean }
export type Guide = { axis: 'x' | 'y'; position: number; start: number; end: number }

const SNAP_PX = 6

function anchors(box: Bounds, axis: 'x' | 'y'): Anchor[] {
    const start = axis === 'x' ? box.left : box.top
    const size = axis === 'x' ? box.width : box.height
    return [0, .5, 1].map(t => ({ position: start + size * t, box, center: t === .5 }))
}

// Sort once per drag. Only inspect the two nearest coordinates for each anchor.
export function snapIndex(boxes: Bounds[]) {
    const sorted = (axis: 'x' | 'y') => boxes.flatMap(box => anchors(box, axis))
        .sort((a, b) => a.position - b.position)
    return { x: sorted('x'), y: sorted('y') }
}

function nearest(objects: Anchor[], moving: Anchor[], tolerance: number) {
    let best: { delta: number; target: Anchor; matching: boolean } | undefined
    for (const source of moving) {
        let lo = 0, hi = objects.length
        while (lo < hi) {
            const mid = (lo + hi) >>> 1
            if (objects[mid].position < source.position) lo = mid + 1
            else hi = mid
        }
        for (const target of [objects[lo], objects[lo - 1]]) {
            if (!target) continue
            const delta = target.position - source.position
            const distance = Math.abs(delta)
            if (distance > tolerance) continue
            const matching = target.center === source.center
            if (!best || distance < Math.abs(best.delta) ||
                (distance === Math.abs(best.delta) && matching && !best.matching)) {
                best = { target, delta, matching }
            }
        }
    }
    return best
}

export function snapBounds(index: ReturnType<typeof snapIndex>, box: Bounds, zoom: number) {
    const tolerance = SNAP_PX / zoom
    const x = nearest(index.x, anchors(box, 'x'), tolerance)
    const y = nearest(index.y, anchors(box, 'y'), tolerance)
    const dx = x?.delta ?? 0
    const dy = y?.delta ?? 0
    const guides: Guide[] = []
    if (x) {
        const b = x.target.box
        guides.push({ axis: 'x', position: x.target.position,
            start: Math.min(b.top, box.top + dy), end: Math.max(b.top + b.height, box.top + dy + box.height) })
    }
    if (y) {
        const b = y.target.box
        guides.push({ axis: 'y', position: y.target.position,
            start: Math.min(b.left, box.left + dx), end: Math.max(b.left + b.width, box.left + dx + box.width) })
    }
    return { dx, dy, guides }
}

function references(canvas: Canvas, target: FabricObject, ui: UI) {
    const moving = new Set(canvas.getActiveObjects())
    moving.add(target)
    const { width, height } = ui.board
    const boxes = [{ left: 0, top: 0, width, height }]
    for (const o of canvas.getObjects()) {
        if (!moving.has(o) && o.visible && o.opacity > 0) boxes.push(o.getBoundingRect())
    }
    return snapIndex(boxes)
}

export class DragSnapping {
    private drag?: {
        target: FabricObject
        index: ReturnType<typeof snapIndex>
        left: number
        top: number
    }
    private ui: UI
    private canvas: Canvas
    private updateBox: () => void

    constructor(canvas: Canvas, ui: UI, updateBox: () => void) {
        this.canvas = canvas
        this.ui = ui
        this.updateBox = updateBox
        canvas.on('object:moving', ({ target, e }) => {
            if (ui.snapping) {
                if (this.drag?.target !== target) {
                    this.drag = { target, index: references(canvas, target, ui), left: target.left, top: target.top }
                }
                // Fabric supplies the unsnapped pointer position on every drag event.
                this.drag.left = target.left
                this.drag.top = target.top
                this.bypass(e.altKey)
            } else {
                target.setCoords()
                updateBox()
            }
        })
        canvas.on('mouse:up', () => this.clear())
        canvas.on('selection:cleared', () => this.clear())
        canvas.on('before:transform', () => this.clear())
    }

    bypass(pressed: boolean) {
        if (!this.drag) return
        const { target, left, top, index } = this.drag
        target.set({ left, top })
        // Fabric normally refreshes the bounding box after object:moving.
        target.setCoords()
        if (pressed || !this.ui.snapping) {
            this.ui.guides = []
        } else {
            const { dx, dy, guides } = snapBounds(index, target.getBoundingRect(), this.canvas.getZoom())
            target.set({ left: left + dx, top: top + dy })
            target.setCoords()
            this.ui.guides = guides
        }
        this.updateBox()
        this.canvas.requestRenderAll()
    }

    clear() {
        this.drag = undefined
        if (this.ui.guides.length) this.ui.guides = []
    }
}
