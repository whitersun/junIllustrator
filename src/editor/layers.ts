import type { Canvas } from 'fabric'
import { applyLayer, type ArtLayer, type Item } from './model.ts'
import type { UI } from './ui'

export type LayerAction = 'rename' | 'hide' | 'lock' | 'up' | 'down' | 'delete'

// Canvas objects stay individually editable. Layer order runs bottom to top.
export class LayerManager {
    private canvas: Canvas
    private ui: UI

    constructor(canvas: Canvas, ui: UI) {
        this.canvas = canvas
        this.ui = ui
    }

    private append() {
        const layers = this.ui.board.artLayers ??= []
        const names = new Set(layers.map(l => l.name))
        let n = layers.length + 1
        const prefix = this.ui.t('layer') + ' '
        while (names.has(prefix + n)) n++
        const layer = { id: crypto.randomUUID(), name: prefix + n, hidden: false, locked: false }
        layers.push(layer)
        this.ui.activeLayer = layer.id
        return layer
    }

    create() {
        if (!this.ui.board.artLayers && this.canvas.size()) {
            const base = this.append()
            for (const item of this.canvas.getObjects()) applyLayer(item, base)
        }
        return this.append()
    }

    sync(selected?: Item) {
        const layers = this.ui.board.artLayers
        const id = selected?.membership?.id ?? this.ui.activeLayer
        this.ui.activeLayer = layers?.find(l => l.id === id)?.id ?? layers?.[layers.length - 1]?.id ?? ''
    }

    // Assign finished strokes, shapes, pasted items and groups in one place.
    collect() {
        const layers = this.ui.board.artLayers
        if (!layers) return
        const items: Item[] = this.canvas.getObjects()
        const added = items.filter(o => !o.membership)
        if (!added.length) return
        const editable = layers.filter(l => !l.hidden && !l.locked)
        const parent = editable.find(l => l.id === this.ui.activeLayer) ?? editable[editable.length - 1] ?? this.append()
        this.ui.activeLayer = parent.id
        for (const o of added) applyLayer(o, parent)
        if (parent !== layers[layers.length - 1]) this.order(items, layers)
    }

    private order(items: Item[], layers: ArtLayer[]) {
        const rank = new Map(layers.map((l, i) => [l.id, i]))
        const sorted = items.slice().sort((a, b) => rank.get(a.membership!.id)! - rank.get(b.membership!.id)!)
        sorted.forEach((o, i) => {
            if (this.canvas.item(i) !== o) this.canvas.moveObjectTo(o, i)
        })
    }

    edit(id: string, action: LayerAction, name?: string) {
        const layers = this.ui.board.artLayers
        if (!layers) return
        const index = layers.findIndex(l => l.id === id)
        const layer = layers[index]
        if (!layer) return
        const items: Item[] = this.canvas.getObjects()
        const children = items.filter(o => o.membership?.id === id)
        if (action === 'rename') {
            layer.name = name?.trim().slice(0, 120) || layer.name
        } else if (action === 'delete') {
            if (layer.locked) return
            this.canvas.remove(...children)
            layers.splice(index, 1)
            if (!layers.length) delete this.ui.board.artLayers
        } else if (action === 'up' || action === 'down') {
            const to = index + (action === 'up' ? 1 : -1)
            if (!layers[to]) return
            layers.splice(index, 1)
            layers.splice(to, 0, layer)
            this.order(items, layers)
        } else {
            if (action === 'hide') layer.hidden = !layer.hidden
            else layer.locked = !layer.locked
            for (const o of children) applyLayer(o, layer)
        }
    }
}
