import {
    ActiveSelection, Canvas, Color, controlsUtils, Ellipse, FabricImage, Group, IText,
    Path, Rect, Point, util,
} from 'fabric'
import { inject, type InjectionKey } from 'vue'
import { toast } from 'vue-sonner'
import { exportPNG, exportSVG, readArtwork } from '@/io/artwork'
import { native, openNative, writeFile } from '@/io/files'
import { loadSession, saveSession } from '@/io/session'
import { applyLayer, deserialize, serialize, type Board, type Item } from './model'
import { LayerManager, type LayerAction } from './layers'
import { Documents, type DocumentTab } from './documents'
import { pathControls } from './anchors'
import { setResizeCursors } from './resizeCursor'
import { Drawing } from './tools'
import { DragSnapping } from './snapping'
import { distributeMask, maskOf, setMask } from './mask'
import { isMaskTool, type UI, type Axis, type Key, type Tool } from './ui'
import { Regions } from './regions'

type Artwork = { board: Board; items: Item[] }
const color = (value: Item['fill']) => typeof value === 'string' && value && value !== 'transparent'
    ? '#' + new Color(value).toHex() : ''
function kind(o: Item): Key {
    if (o instanceof Rect) return 'rect'
    if (o instanceof Ellipse) return 'ellipse'
    if (o instanceof IText) return 'text'
    if (o instanceof FabricImage) return 'image'
    if (o instanceof Group) return 'group'
    return 'path'
}

export const editorKey: InjectionKey<Editor> = Symbol('editor')
export const useEditor = () => inject(editorKey)!

export class Editor {
    canvas!: Canvas
    drawing!: Drawing
    snapping!: DragSnapping
    private layers!: LayerManager
    input?: HTMLInputElement
    private placeNext = false
    private docs = new Documents()
    private get history() { return this.docs.current.history }
    private clipboard = ''
    private nodeTarget?: Path
    private pipetteReturn: 'select' | 'brush' = 'select'
    private storageRevision = 0
    private draftTimer?: number
    pdf = { count: 0, pages: 0, resolve: (_mode: 'vector' | 'image' | null) => {} }

    readonly regions: Regions
    constructor(readonly ui: UI) { this.regions = new Regions(ui) }

    async mount(el: HTMLCanvasElement) {
        const c = this.canvas = new Canvas(el, {
            preserveObjectStacking: true, selectionColor: '#2463eb15', selectionBorderColor: '#2463eb',
            perPixelTargetFind: true, targetFindTolerance: 3, stopContextMenu: true, uniformScaling: this.ui.ratio,
        })
        this.drawing = new Drawing(c, this.ui, () => this.commit(), () => this.view())
        this.layers = new LayerManager(c, this.ui)
        this.snapping = new DragSnapping(c, this.ui, () => this.geometry())
        c.on('object:added', ({ target }) => {
            target.set({
                borderColor: '#2463eb', cornerColor: '#ffffff', cornerStrokeColor: '#2463eb',
                transparentCorners: false, cornerSize: 9, padding: 1,
            })
        })
        c.on('selection:created', () => this.sync())
        c.on('selection:updated', () => this.sync())
        c.on('selection:cleared', () => this.sync())
        c.on('object:modified', () => this.commit())
        c.on('text:changed', () => {
            clearTimeout(this.draftTimer)
            this.ui.status = 'saving'
            this.draftTimer = window.setTimeout(() => this.persist(serialize(this.ui.board, c.getObjects())), 250)
        })
        c.on('text:editing:exited', () => {
            clearTimeout(this.draftTimer)
            const revision = this.storageRevision
            this.commit()
            if (revision === this.storageRevision && this.ui.status === 'saving') this.persist()
        })
        c.on('object:rotating', () => this.geometry())
        c.on('object:scaling', ({ target, transform }) => {
            // Fabric applies uniformScaling only to corners. Keep side handles in sync as well.
            if (this.ui.ratio) {
                const { original, corner } = transform
                if (corner === 'ml' || corner === 'mr') target.set('scaleY', original.scaleY * target.scaleX / original.scaleX)
                if (corner === 'mt' || corner === 'mb') target.set('scaleX', original.scaleX * target.scaleY / original.scaleY)
            }
            target.setCoords()
            this.geometry()
        })
        const { morning } = await import('./example')
        try {
            const saved = await loadSession()
            if (saved && typeof saved !== 'string') {
                this.docs.restore(saved)
                this.display(this.docs.current, await deserialize(this.history.current))
                this.ui.status = 'saved'
            } else {
                this.load(saved ? await deserialize(saved) : morning(this.ui.vi))
            }
        } catch {
            toast.error(this.ui.t('recovered'))
            this.docs = new Documents()
            this.load(morning(this.ui.vi), false)
            this.ui.status = 'failed'
        } finally { this.ui.busy = false }
    }

    private leaveTab() {
        const c = this.canvas
        const tab = this.docs.current
        if (!tab) return
        const center = c.getCenterPoint().transform(util.invertTransform(c.viewportTransform))
        tab.view = { zoom: c.getZoom(), centerX: center.x, centerY: center.y }
        const selected = new Set(c.getActiveObjects())
        tab.selection = c.getObjects().flatMap((item, i) => selected.has(item) ? [i] : [])
        tab.activeLayer = this.ui.activeLayer
        this.pick('select')
        c.discardActiveObject()
        clearTimeout(this.draftTimer)
        c.remove(...c.getObjects())
    }

    private display(tab: DocumentTab, { board, items }: Artwork) {
        const c = this.canvas
        this.docs.current = tab
        this.ui.board = board
        this.ui.activeLayer = tab.activeLayer
        this.ui.activeId = tab.id
        this.ui.tabs = this.docs.list
        c.add(...items)
        if (tab.view) {
            const { zoom, centerX, centerY } = tab.view
            c.setViewportTransform([zoom, 0, 0, zoom, c.width / 2 - centerX * zoom, c.height / 2 - centerY * zoom])
            this.view()
        } else this.fit()
        if (tab.selection.length) this.select(tab.selection.map(i => items[i]).filter(Boolean))
        this.sync()
    }

    private load(art: Artwork, store = true) {
        const json = serialize(art.board, art.items)
        this.leaveTab()
        this.display(this.docs.add(art.board, json), art)
        if (store) this.persist()
    }

    async switchTab(id: string) {
        const tab = this.docs.find(id)
        if (this.ui.busy || !tab || tab === this.docs.current) return
        this.ui.busy = true
        try {
            const art = await deserialize(tab.history.current)
            this.leaveTab()
            this.display(tab, art)
            this.persist()
        } catch {
            toast.error(this.ui.t('invalid'))
        } finally { this.ui.busy = false }
    }

    requestClose(id: string) {
        const tab = this.docs.find(id)
        if (!tab || this.ui.busy) return
        const active = this.canvas.getActiveObject()
        if (active instanceof IText && active.isEditing) active.exitEditing()
        this.ui.closing = tab.info()
        if (this.ui.closing.dirty) this.ui.modal = 'close'
        else void this.closeTab(false)
    }

    async closeTab(save: boolean) {
        const tab = this.docs.find(this.ui.closing?.id ?? '')
        if (!tab || this.ui.busy) return
        this.ui.busy = true
        try {
            if (save && !await writeFile(tab.name, 'jun', new Blob([tab.history.current], { type: 'application/json' }))) return
            if (tab === this.docs.current) {
                const next = this.docs.neighbor(tab)
                if (next) {
                    const art = await deserialize(next.history.current)
                    this.leaveTab()
                    this.display(next, art)
                } else {
                    this.load({ board: { name: this.ui.t('untitled'), width: 1200, height: 800 }, items: [] }, false)
                }
            }
            this.docs.remove(tab)
            this.ui.modal = null
            this.ui.closing = null
            this.persist(undefined, tab.id)
        } catch {
            toast.error(this.ui.t('error'))
        } finally { this.ui.busy = false }
    }

    create(board: Board) {
        this.load({ board, items: [] })
        this.ui.modal = null
    }

    async sample() {
        this.load((await import('./example')).morning(this.ui.vi))
    }

    private persist(draft?: string, closedId?: string) {
        const revision = ++this.storageRevision
        this.ui.status = 'saving'
        this.docs.current.name = this.ui.board.name
        this.ui.tabs = this.docs.list
        saveSession(this.docs.snapshot(draft), closedId).then(() => {
            if (revision === this.storageRevision) this.ui.status = 'saved'
        }).catch(() => { if (revision === this.storageRevision) this.ui.status = 'failed' })
    }

    commit(maskEdit = false) {
        this.layers.collect()
        const indices = maskEdit ? this.ui.layers.filter(l => l.active).map(l => l.index) : undefined
        if (this.history.commit(serialize(this.ui.board, this.canvas.getObjects()), indices)) this.persist()
        this.canvas.requestRenderAll()
        this.sync()
    }

    async step(redo = false) {
        if (this.ui.busy) return
        const tool = this.ui.tool
        const targets = this.history.maskTargets(redo)
        const region = this.regions.selection
        const keepArea = region && targets?.length === 1 && this.canvas.item(targets[0]) === region.item
        if (redo ? !this.history.canRedo : !this.history.canUndo) return
        this.pick('select')
        const value = this.history.step(redo)
        if (!value) return
        this.ui.busy = true
        try {
            const { items, board } = await deserialize(value)
            const c = this.canvas
            const resize = board.width !== this.ui.board.width || board.height !== this.ui.board.height
            c.discardActiveObject()
            c.remove(...c.getObjects())
            this.ui.board = board
            c.add(...items)
            if (resize) this.fit()
            if (isMaskTool(tool)) this.select((targets ?? []).map(i => items[i]), tool)
            else this.pick(tool)
            if (keepArea) this.regions.selection = { ...region, item: items[targets[0]] }
            this.persist()
            this.sync()
        } catch {
            this.history.step(!redo)
            toast.error(this.ui.t('invalid'))
        } finally { this.ui.busy = false }
    }

    view() {
        const [zoom, , , , x, y] = this.canvas.viewportTransform
        this.ui.viewport = { x, y, zoom }
    }

    fit() {
        const { width, height } = this.ui.board
        const c = this.canvas
        const z = Math.max(.005, Math.min((c.width - Math.min(128, c.width * .14)) / width,
            (c.height - Math.min(118, c.height * .2)) / height, 8))
        c.setViewportTransform([z, 0, 0, z, (c.width - width * z) / 2, (c.height - height * z) / 2])
        this.view()
    }

    pick(tool: Tool) {
        if (tool === 'pipette' && this.ui.tool !== 'pipette') {
            this.pipetteReturn = this.ui.tool === 'brush' ? 'brush' : 'select'
        }
        if (!isMaskTool(tool)) this.regions.clear()
        this.snapping.clear()
        this.drawing.pick(tool)
        this.sync()
    }

    finishPipette(point?: Point) {
        if (point) {
            const hex = this.drawing.sampleColor(point)
            if (!hex) return
            const targets = this.canvas.getActiveObjects().filter(o => !(o instanceof Group || o instanceof FabricImage))
            if (targets.length) {
                for (const o of targets) {
                    const strokeOnly = (!o.fill || o.fill === 'transparent') && o.stroke
                    o.set(strokeOnly ? 'stroke' : 'fill', hex)
                }
                this.commit()
            } else {
                this.ui.style.fill = hex
                this.ui.brush.color = hex
            }
        }
        this.pick(this.pipetteReturn)
    }

    private geometry() {
        const o = this.canvas.getActiveObject()
        if (!o) return
        const b = o.getBoundingRect()
        this.ui.box = { x: b.left, y: b.top, width: o.getScaledWidth(), height: o.getScaledHeight(), angle: o.angle }
    }

    private sync() {
        const { ui, canvas: c } = this
        const selected = new Set(c.getActiveObjects())
        const active = c.getActiveObject()
        this.regions.sync(active)
        this.layers.sync(active)
        ui.selected = selected.size
        ui.type = active ? kind(active) : 'board'
        ui.undo = this.history.canUndo
        ui.redo = this.history.canRedo
        if (this.nodeTarget && (active !== this.nodeTarget || ui.tool !== 'nodes')) {
            this.nodeTarget.controls = controlsUtils.createObjectDefaultControls()
            this.nodeTarget.setCoords()
            this.nodeTarget = undefined
        }
        if (ui.tool === 'nodes' && active instanceof Path && !this.nodeTarget) {
            active.controls = pathControls(active)
            active.setCoords()
            this.nodeTarget = active
        }
        ui.layers = c.getObjects().map((o: Item, index) => ({
            parentId: o.membership?.id,
            index, type: kind(o), active: selected.has(o), visible: o.visible, locked: !o.selectable, masked: !!maskOf(o).length,
            name: o.label || (o instanceof IText ? o.text : undefined),
            color: color(o instanceof Group ? o.item(0)?.fill : o.fill) || color(o.stroke),
        })).reverse()
        if (!active) return
        setResizeCursors(active)
        this.geometry()
        const first = c.getActiveObjects()[0]
        if (!(first instanceof Group || first instanceof FabricImage)) {
            ui.style.fill = color(first.fill)
            ui.style.stroke = color(first.stroke)
            ui.style.thickness = first.strokeWidth || 1
        }
        ui.style.opacity = Math.round(first.opacity * 100)
        if (first instanceof IText) {
            ui.style.family = first.fontFamily
            ui.style.size = first.fontSize
        }
    }

    select(items: Item[], tool: Tool = 'select') {
        const c = this.canvas
        this.pick(tool)
        c.discardActiveObject()
        const allowed = items.filter(o => o.visible && o.selectable)
        if (allowed.length) c.setActiveObject(allowed.length === 1 ? allowed[0] : new ActiveSelection(allowed, { canvas: c }))
        c.requestRenderAll()
    }

    row(index: number, multi: boolean) {
        const o = this.canvas.item(index)
        const list = this.canvas.getActiveObjects()
        const tool = isMaskTool(this.ui.tool) ? this.ui.tool : 'select'
        this.select(!multi ? [o] : list.includes(o) ? list.filter(i => i !== o) : [...list, o], tool)
    }

    setBackground(value: string | null) {
        if (value !== null && !/^#[\da-f]{6}$/i.test(value)) return
        this.drawing.cancel()
        this.ui.board.background = value
        this.commit()
    }

    newLayer() {
        this.select([], this.ui.tool)
        this.layers.create()
        this.commit()
    }

    focusLayer(id: string) {
        this.select([], this.ui.tool)
        this.ui.activeLayer = id
    }

    editLayer(id: string, action: LayerAction, name?: string) {
        this.focusLayer(id)
        this.layers.edit(id, action, name)
        this.commit()
    }

    layer(index: number, action: 'lock' | 'hide' | 'rename' | 'up' | 'down', name?: string) {
        const c = this.canvas
        const o: Item = c.item(index)
        if (!o) return
        const parent = this.ui.board.artLayers?.find(l => l.id === o.membership?.id)
        if (parent?.locked || parent?.hidden) return
        this.drawing.cancel()
        if (action === 'lock' || action === 'hide') {
            c.discardActiveObject()
            if (parent && o.membership) {
                const key = action === 'lock' ? 'locked' : 'hidden'
                o.membership[key] = !o.membership[key]
                applyLayer(o, parent)
            } else if (action === 'lock') o.set({ selectable: !o.selectable, evented: !o.selectable })
            else o.set({ visible: !o.visible })
        }
        if (action === 'rename') o.label = name?.trim() || undefined
        if (action === 'up' || action === 'down') {
            const to = index + (action === 'up' ? 1 : -1)
            const neighbor: Item | undefined = c.item(to)
            if (neighbor && neighbor.membership?.id === o.membership?.id) c.moveObjectTo(o, to)
        }
        this.commit()
    }

    toggleRatio() {
        this.ui.ratio = !this.ui.ratio
        this.canvas.uniformScaling = this.ui.ratio
        this.canvas.uniScaleKey = this.ui.ratio ? undefined : 'shiftKey'
    }

    setAxis(axis: Axis, value: number) {
        if (!Number.isFinite(value)) return
        const o = this.canvas.getActiveObject()
        if (!o) {
            if ((axis === 'width' || axis === 'height') && value >= 1) {
                this.ui.board[axis] = value
                this.fit()
                this.commit()
            }
            return
        }
        if (Math.abs(value) > 100000) return
        const box = o.getBoundingRect()
        if (axis === 'angle') o.rotate(value)
        else if (axis === 'x') o.left += value - box.left
        else if (axis === 'y') o.top += value - box.top
        else if (value > 0) {
            const ratio = value / this.ui.box[axis]
            if (!Number.isFinite(ratio)) return
            if (axis === 'width' || this.ui.ratio) o.scaleX *= ratio
            if (axis === 'height' || this.ui.ratio) o.scaleY *= ratio
            o.setCoords()
            const after = o.getBoundingRect()
            o.left += box.left - after.left
            o.top += box.top - after.top
        }
        o.setCoords()
        this.commit()
    }

    appearance(patch: Partial<UI['style']>) {
        const s = Object.assign(this.ui.style, patch)
        for (const o of this.canvas.getActiveObjects()) {
            if ('opacity' in patch) o.set('opacity', s.opacity / 100)
            if (o instanceof Group || o instanceof FabricImage) continue
            if ('fill' in patch) o.set('fill', s.fill || null)
            if ('stroke' in patch || 'thickness' in patch) o.set({ stroke: s.stroke || null, strokeWidth: s.stroke ? s.thickness : 0 })
            if (o instanceof IText) {
                if ('size' in patch) o.set('fontSize', s.size)
                if ('family' in patch) o.set('fontFamily', s.family)
            }
            o.setCoords()
        }
        if (this.canvas.isDrawingMode) this.drawing.pick('pencil')
        if (this.ui.selected) this.commit()
    }

    align(axis: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') {
        const c = this.canvas
        const list = c.getActiveObjects()
        const { width, height } = this.ui.board
        const box = list.length === 1 ? { left: 0, top: 0, width, height } : c.getActiveObject()?.getBoundingRect()
        if (!box) return
        c.discardActiveObject()
        for (const o of list) {
            const b = o.getBoundingRect()
            if (['left', 'center', 'right'].includes(axis))
                o.left += box.left - b.left + (box.width - b.width) * (axis === 'left' ? 0 : axis === 'center' ? .5 : 1)
            else o.top += box.top - b.top + (box.height - b.height) * (axis === 'top' ? 0 : axis === 'middle' ? .5 : 1)
            o.setCoords()
        }
        this.select(list)
        this.commit()
    }

    async action(key: Key) {
        if (key === 'deselect') return this.regions.clear()
        if (this.ui.selecting) return
        if (key === 'hideRegion' || key === 'showRegion' || (key === 'delete' && this.ui.region)) {
            if (this.regions.apply(key === 'showRegion')) this.commit(true)
            return
        }
        const c = this.canvas
        const list = c.getActiveObjects()
        const active = c.getActiveObject()
        switch (key) {
            case 'new': this.ui.modal = 'new'; return
            case 'help': this.ui.modal = 'help'; return
            case 'sample': return this.sample()
            case 'open': return this.open()
            case 'import': return this.open(undefined, true)
            case 'save': return this.save('jun')
            case 'undo': return this.step()
            case 'redo': return this.step(true)
            case 'fit': return this.fit()
            case 'panel': case 'rulers': case 'grid': case 'snapping': this.ui[key] = !this.ui[key]; return
            case 'dark': case 'light': this.ui.dark = !this.ui.dark; return
            case 'selectAll': return this.select(c.getObjects())
            case 'copy': case 'cut': case 'duplicate':
                if (!list.length) return
                if (key !== 'duplicate') {
                    this.clipboard = serialize(this.ui.board, list)
                    this.ui.clipboard = true
                }
                if (key === 'copy') return
                if (key === 'duplicate') return this.paste(serialize(this.ui.board, list))
                break
            case 'paste': return this.paste(this.clipboard)
            case 'clearMask':
                for (const o of list) if (maskOf(o).length) setMask(o, [])
                return this.commit(true)
            case 'flipX': case 'flipY':
                if (active) active.set(key, !active[key])
                break
            case 'group':
                if (list.length < 2) return
                c.discardActiveObject()
                c.remove(...list)
                for (const o of list as Item[]) delete o.membership
                const g = new Group(list)
                c.add(g)
                this.select([g])
                break
            case 'ungroup':
                if (!(active instanceof Group) || active instanceof ActiveSelection) return
                const index = c.getObjects().indexOf(active)
                c.discardActiveObject()
                distributeMask(active)
                const children = active.removeAll()
                children.forEach(o => o.set('opacity', active.opacity * o.opacity))
                c.remove(active)
                c.insertAt(index, ...children)
                this.select(children)
                break
            case 'up': case 'down': case 'hide': case 'lock':
                if (active && list.length === 1) this.layer(c.getObjects().indexOf(active), key)
                return
            case 'delete': break
            default: return
        }
        if (key === 'delete' || key === 'cut') {
            c.discardActiveObject()
            c.remove(...list)
        }
        this.commit()
    }

    private async paste(json: string) {
        if (!json || this.ui.busy) return
        this.ui.busy = true
        try {
            const { items } = await deserialize(json)
            items.forEach(o => { delete o.membership; o.left += 16; o.top += 16 })
            this.canvas.add(...items)
            this.select(items)
            this.commit()
        } finally { this.ui.busy = false }
    }

    async openFiles(files: File[], place = this.placeNext) {
        for (const file of files) await this.open(file, place)
    }

    private place({ board, items }: Artwork) {
        const { width, height } = this.ui.board
        const factor = Math.min(1, width / board.width, height / board.height)
        const offset = new Point((width - factor * board.width) / 2, (height - factor * board.height) / 2)
        for (const item of items) {
            delete item.membership
            util.addTransformToObject(item, [factor, 0, 0, factor, offset.x, offset.y])
        }
        this.canvas.add(...items)
        this.select(items)
        this.commit()
    }

    async open(file?: File, place = false) {
        if (this.ui.busy) return
        if (!file && !native) {
            this.placeNext = place
            return this.input?.click()
        }
        this.ui.busy = true
        try {
            file ??= await openNative()
            if (!file) return
            const data = await readArtwork(file, (count, pages) => new Promise(resolve => {
                this.pdf = { count, pages, resolve }
                this.ui.modal = 'pdf'
            }))
            if (data) {
                if (place) this.place(data)
                else this.load(data)
            }
        } catch (error) {
            const code = error instanceof Error ? error.message : error
            toast.error(this.ui.t(code === 'ai' || code === 'format' ? code : 'invalid'))
        } finally { this.ui.busy = false }
    }

    async save(format: 'jun' | 'svg' | 'png') {
        if (this.ui.busy || this.ui.selecting) return
        const region = this.regions.selection
        const active = this.canvas.getActiveObjects()
        const tool = this.ui.tool
        this.pick('select')
        this.canvas.discardActiveObject()
        this.canvas.requestRenderAll()
        this.ui.busy = true
        try {
            const board = this.ui.board
            const blob = format === 'jun' ? new Blob([serialize(board, this.canvas.getObjects())], { type: 'application/json' })
                : format === 'svg' ? exportSVG(this.canvas, board) : await exportPNG(this.canvas, board)
            if (await writeFile(board.name, format, blob)) {
                if (format === 'jun') {
                    this.docs.current.markSaved()
                    this.persist()
                }
                toast.success(this.ui.t('out'))
            }
        } catch (error) {
            toast.error(this.ui.t(error instanceof Error && error.message === 'png' ? 'pngError' : 'error'))
        } finally {
            if (active.length) this.select(active)
            this.pick(tool)
            this.regions.selection = region
            this.regions.sync(this.canvas.getActiveObject())
            this.ui.busy = false
        }
    }
}
