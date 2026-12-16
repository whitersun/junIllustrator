import { Canvas, Color, Ellipse, IText, Path, PencilBrush, Point, Rect, type FabricObject } from 'fabric'
import { isMaskTool, type Tool, type UI } from './ui'

function polygon(a: Point, b: Point, star: boolean) {
    const points = star ? 10 : 6
    return Array.from({ length: points }, (_, i) => {
        const angle = i * Math.PI * 2 / points - Math.PI / 2
        const r = star && i % 2 ? 0.44 : 1
        const x = a.x + (b.x - a.x) * (1 + Math.cos(angle) * r) / 2
        const y = a.y + (b.y - a.y) * (1 + Math.sin(angle) * r) / 2
        return (i ? 'L' : 'M') + x + ' ' + y
    }).join(' ') + 'Z'
}

export class Drawing {
    private start?: Point
    private preview?: FabricObject
    private vertices: Point[] = []
    private pan?: Point
    private space = false
    private brush: PencilBrush

    constructor(private canvas: Canvas, private ui: UI, private commit: () => void, private view: () => void) {
        this.brush = new PencilBrush(canvas)
        canvas.freeDrawingBrush = this.brush
        canvas.on('mouse:wheel', ({ e, viewportPoint }) => {
            e.preventDefault()
            this.zoom(ui.viewport.zoom * Math.exp(-e.deltaY * .0015), viewportPoint)
        })
        canvas.on('mouse:down', ({ e, scenePoint, viewportPoint }) => {
            if ('button' in e && e.button !== 0) return
            if (this.space || ui.tool === 'hand') {
                this.pan = viewportPoint
                ui.panning = true
                return
            }
            switch (ui.tool) {
                case 'zoom': this.zoom(ui.viewport.zoom * (e.altKey ? .8 : 1.25), viewportPoint); break
                case 'text': {
                    const text = new IText(ui.t('text'), {
                        left: scenePoint.x, top: scenePoint.y, originX: 'left', originY: 'top',
                        fontSize: ui.style.size, fontFamily: ui.style.family, fill: ui.style.fill || '#172238', strokeWidth: 0,
                    })
                    canvas.add(text)
                    canvas.setActiveObject(text)
                    text.enterEditing()
                    text.selectAll()
                    canvas.requestRenderAll()
                    commit()
                    break
                }
                case 'pen':
                    if (this.vertices.length > 2 && this.vertices[0].distanceFrom(scenePoint) * ui.viewport.zoom < 10) {
                        this.finishPen(true)
                    } else if (this.vertices[this.vertices.length - 1]?.distanceFrom(scenePoint) !== 0) {
                        this.vertices.push(scenePoint)
                        this.drawPen()
                    }
                    break
                case 'rect': case 'ellipse': case 'line': case 'polygon': case 'star':
                    this.start = scenePoint
            }
        })
        canvas.on('mouse:move', ({ e, scenePoint, viewportPoint }) => {
            ui.cursor = { x: scenePoint.x, y: scenePoint.y }
            if (this.pan) {
                canvas.relativePan(viewportPoint.subtract(this.pan))
                this.pan = viewportPoint
                view()
            } else if (this.start) this.drawShape(scenePoint, e.shiftKey)
            else if (this.vertices.length) this.drawPen(scenePoint)
        })
        canvas.on('mouse:up', ({ scenePoint, e }) => {
            this.pan = undefined
            ui.panning = false
            if (!this.start) return
            const point = this.start.distanceFrom(scenePoint) * canvas.getZoom() < 3
                ? this.start.add(new Point(100, ui.tool === 'line' ? 0 : 100)) : scenePoint
            this.drawShape(point, e.shiftKey)
            this.finish()
        })
        canvas.on('path:created', commit)
    }

    zoom(value: number, point = this.canvas.getCenterPoint()) {
        this.canvas.zoomToPoint(point, Math.min(32, Math.max(.005, value)))
        this.view()
    }

    setSpace(pressed: boolean) {
        this.space = pressed
        this.ui.space = pressed
        if (!pressed) {
            this.ui.panning = false
            this.pan = undefined
        }
        this.mode()
    }

    private mode() {
        const { canvas, ui } = this
        const tool = this.space ? 'hand' : ui.tool
        canvas.selection = tool === 'select' || tool === 'nodes'
        canvas.skipTargetFind = !canvas.selection
        canvas.defaultCursor = tool === 'hand' ? 'grab' : tool === 'zoom' ? 'zoom-in' :
            canvas.selection ? 'default' : tool === 'text' ? 'text' : 'crosshair'
        canvas.isDrawingMode = tool === 'pencil'
        this.brush.color = ui.style.stroke || ui.style.fill || '#172238'
        this.brush.width = Math.max(1, ui.style.thickness)
        canvas.setCursor(canvas.defaultCursor)
    }

    pick(tool: Tool) {
        this.cancel()
        this.ui.tool = tool
        if (tool !== 'select' && tool !== 'nodes' && tool !== 'pipette' && !isMaskTool(tool)) this.canvas.discardActiveObject()
        this.mode()
        this.canvas.requestRenderAll()
    }

    sampleColor(point: Point) {
        const { canvas, ui } = this
        const { x, y } = point.transform(canvas.viewportTransform)
        const scale = canvas.getRetinaScaling()
        // A cropped Fabric render excludes selection handles and editor overlays.
        const pixel = canvas.toCanvasElement(scale, {
            left: Math.floor(x * scale) / scale, top: Math.floor(y * scale) / scale,
            width: 1, height: 1,
        })
        const ctx = pixel.getContext('2d')!
        if (ui.board.background !== null && point.x >= 0 && point.y >= 0 && point.x < ui.board.width && point.y < ui.board.height) {
            ctx.globalCompositeOperation = 'destination-over'
            ctx.fillStyle = ui.board.background ?? '#ffffff'
            ctx.fillRect(0, 0, 1, 1)
        }
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
        if (a) return '#' + new Color([r, g, b]).toHex()
    }

    private replace(o: FabricObject) {
        if (this.preview) this.canvas.remove(this.preview)
        this.preview = o
        this.canvas.add(o)
    }

    private drawShape(b: Point, square: boolean) {
        const a = this.start!
        const { style, tool } = this.ui
        if (square) {
            const d = b.subtract(a)
            const side = Math.max(Math.abs(d.x), Math.abs(d.y))
            b = a.add(new Point(Math.sign(d.x || 1) * side, Math.sign(d.y || 1) * side))
        }
        const width = Math.abs(a.x - b.x), height = Math.abs(a.y - b.y)
        const options = {
            left: (a.x + b.x) / 2, top: (a.y + b.y) / 2, fill: style.fill || null,
            stroke: style.stroke || null, strokeWidth: style.stroke ? style.thickness : 0, opacity: style.opacity / 100,
        }
        if (!options.fill && !options.stroke) options.fill = '#2463eb'
        if (tool === 'rect') this.replace(new Rect({ ...options, width, height }))
        else if (tool === 'ellipse') this.replace(new Ellipse({ ...options, rx: width / 2, ry: height / 2 }))
        else if (tool === 'line') this.replace(new Path(`M${a.x} ${a.y}L${b.x} ${b.y}`, {
            ...options, fill: null, stroke: options.stroke || options.fill, strokeWidth: style.thickness || 1,
        }))
        else this.replace(new Path(polygon(a, b, tool === 'star'), options))
    }

    private drawPen(cursor?: Point, close = false) {
        const points = cursor ? [...this.vertices, cursor] : this.vertices
        const { style } = this.ui
        const d = points.map(({ x, y }, i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ')
        this.replace(new Path(d + (close ? 'Z' : ''), {
            fill: close ? style.fill || null : null, stroke: style.stroke || style.fill || '#172238',
            strokeWidth: style.thickness || 1, opacity: style.opacity / 100,
        }))
    }

    finishPen(close = false) {
        if (this.vertices.length < 2) return
        this.drawPen(undefined, close)
        this.finish()
    }

    private finish() {
        const item = this.preview
        this.preview = undefined
        this.start = undefined
        this.vertices = []
        if (item) this.canvas.setActiveObject(item)
        this.commit()
    }

    cancel() {
        if (this.preview) this.canvas.remove(this.preview)
        this.preview = undefined
        this.start = undefined
        this.vertices = []
    }
}
