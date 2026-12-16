import {
    ActiveSelection, Circle, Ellipse, FabricImage, FabricObject, FabricText, Gradient,
    Group, IText, Line, Path, Polygon, Polyline, Rect, util, type TMat2D,
} from 'fabric'
import { maskOf, setMask, type MaskStroke } from './mask.ts'

export interface ArtLayer { id: string; name: string; hidden: boolean; locked: boolean }
export interface Board {
    name: string
    width: number
    height: number
    background?: string | null
    artLayers?: ArtLayer[]
}
export type Item = FabricObject & {
    label?: string
    membership?: { id: string; hidden: boolean; locked: boolean }
}

// Keep each object's own settings while the parent overrides its Fabric flags.
export function applyLayer(item: Item, parent: ArtLayer) {
    const state = item.membership ?? { hidden: !item.visible, locked: !item.selectable }
    item.membership = { ...state, id: parent.id }
    const selectable = !parent.locked && !state.locked
    item.set({ visible: !parent.hidden && !state.hidden, selectable, evented: selectable })
}
type Shape =
    | { kind: 'rect'; w: number; h: number; rx: number; ry: number }
    | { kind: 'ellipse'; rx: number; ry: number }
    | { kind: 'path'; d: string }
    | { kind: 'text'; text: string; family: string; size: number; weight: string; italic: boolean }
    | { kind: 'image'; src: string }
    | { kind: 'group'; children: Layer[] }
type Paint = string | null | ReturnType<Gradient<'linear' | 'radial'>['toObject']>
interface Layer {
    layerId?: string
    mask?: MaskStroke[]
    name?: string
    locked: boolean
    hidden: boolean
    matrix: TMat2D
    shape: Shape
    fill: Paint
    stroke: Paint
    strokeWidth: number
    opacity: number
    fillRule: CanvasFillRule
    cap: CanvasLineCap
    join: CanvasLineJoin
    dash: number[] | null
}
interface Project extends Board { version: 1; layers: Layer[] }

function geometry(o: Item): Shape {
    if (o instanceof Group) return { kind: 'group', children: o.getObjects().map(layer) }
    if (o instanceof FabricImage) return { kind: 'image', src: o.getSrc() }
    if (o instanceof FabricText) return {
        kind: 'text', text: o.text, size: o.fontSize, weight: String(o.fontWeight),
        family: o.fontFamily, italic: o.fontStyle === 'italic',
    }
    if (o instanceof Rect) return { kind: 'rect', w: o.width, h: o.height, rx: o.rx, ry: o.ry }
    if (o instanceof Ellipse) return { kind: 'ellipse', rx: o.rx, ry: o.ry }
    if (o instanceof Circle) return { kind: 'ellipse', rx: o.radius, ry: o.radius }
    if (o instanceof Path) return { kind: 'path', d: util.joinPath(o.path) }
    if (o instanceof Line) {
        const { x1, y1, x2, y2 } = o.calcLinePoints()
        return { kind: 'path', d: `M${x1} ${y1}L${x2} ${y2}` }
    }
    if (o instanceof Polyline) {
        const d = o.points.map(({ x, y }, i) => (i ? 'L' : 'M') + x + ' ' + y).join('')
        return { kind: 'path', d: d + (o instanceof Polygon ? 'Z' : '') }
    }
    throw Error('invalid')
}

function paint(value: Item['fill']): Paint {
    if (value instanceof Gradient) return value.toObject()
    return typeof value === 'string' && value ? value : null
}

function layer(o: Item): Layer {
    return {
        mask: maskOf(o).length ? maskOf(o) : undefined,
        name: o.label, layerId: o.membership?.id,
        locked: o.membership?.locked ?? !o.selectable, hidden: o.membership?.hidden ?? !o.visible,
        matrix: o.group instanceof ActiveSelection ? o.calcTransformMatrix() : o.calcOwnMatrix(),
        shape: geometry(o), fill: paint(o.fill), stroke: paint(o.stroke),
        strokeWidth: o.strokeWidth, opacity: o.opacity, fillRule: o.fillRule,
        cap: o.strokeLineCap, join: o.strokeLineJoin, dash: o.strokeDashArray,
    }
}

export function serialize({ name, width, height, background, artLayers }: Board, items: Item[]) {
    return JSON.stringify({ version: 1, name, width, height, background, artLayers, layers: items.map(layer) } satisfies Project)
}

function check(ok: unknown): asserts ok {
    if (!ok) throw Error('invalid')
}

function num(n: number, min = -1e8, max = 1e8) {
    check(Number.isFinite(n) && n >= min && n <= max)
    return n
}

function matrix(m: TMat2D) {
    check(Array.isArray(m) && m.length === 6)
    m.forEach(v => num(v))
    return m
}

function color(c: string) {
    check(typeof c === 'string' && c.length < 120 && /^(#[\da-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d., %/+\-]+\))$/i.test(c))
    return c
}

function readPaint(p: Paint) {
    if (p === null) return null
    if (typeof p === 'string') return color(p)
    check(p.type === 'linear' || p.type === 'radial')
    check(p.coords && p.colorStops)
    const { x1 = 0, y1 = 0, x2 = 0, y2 = 0 } = p.coords
    const coords = { x1: num(x1), x2: num(x2), y1: num(y1), y2: num(y2) }
    const options = {
        gradientUnits: p.gradientUnits === 'percentage' ? 'percentage' as const : 'pixels' as const,
        gradientTransform: p.gradientTransform ? matrix(p.gradientTransform) : undefined,
        offsetX: num(p.offsetX ?? 0), offsetY: num(p.offsetY ?? 0),
        colorStops: p.colorStops.map(s => ({
            offset: num(s.offset, 0, 1), color: color(s.color),
        })),
    }
    if (p.type === 'radial' && 'r1' in p.coords) {
        return new Gradient<'radial'>({ ...options, type: 'radial', coords: {
            ...coords, r1: num(p.coords.r1 ?? 0, 0), r2: num(p.coords.r2 ?? 0, 0),
        } })
    }
    return new Gradient<'linear'>({ ...options, type: 'linear', coords })
}

async function create(shape: Shape, depth: number): Promise<Item> {
    check(depth < 32)
    switch (shape.kind) {
        case 'group':
            check(Array.isArray(shape.children) && shape.children.length > 0)
            return new Group(await Promise.all(shape.children.map(c => restore(c, depth + 1))))
        case 'image':
            check(typeof shape.src === 'string' && /^data:image\/(png|jpeg|webp);base64,/i.test(shape.src))
            return FabricImage.fromURL(shape.src)
        case 'rect':
            return new Rect({ width: num(shape.w, 0), height: num(shape.h, 0), rx: num(shape.rx, 0), ry: num(shape.ry, 0) })
        case 'ellipse':
            return new Ellipse({ rx: num(shape.rx, 0), ry: num(shape.ry, 0) })
        case 'path':
            check(typeof shape.d === 'string' && /^[Mm][MmLlHhVvCcSsQqTtAaZzEe\d., +\s-]+$/.test(shape.d))
            return new Path(shape.d)
        case 'text':
            check(typeof shape.text === 'string' && typeof shape.family === 'string')
            return new IText(shape.text, {
                fontFamily: shape.family.replace(/[^\p{L}\p{N} _,.-]/gu, '') || 'Arial',
                fontSize: num(shape.size, 0.01, 10000), fontStyle: shape.italic ? 'italic' : 'normal',
                fontWeight: /^(normal|bold|[1-9]00)$/.test(String(shape.weight)) ? String(shape.weight) : 'normal',
            })
        default: throw Error('invalid')
    }
}

export async function restore(l: Layer, depth = 0): Promise<Item> {
    const o = await create(l.shape, depth)
    o.label = typeof l.name === 'string' ? l.name.slice(0, 120) : undefined
    o.set({
        selectable: !l.locked, evented: !l.locked, visible: !l.hidden,
        fill: readPaint(l.fill), stroke: readPaint(l.stroke), strokeWidth: num(l.strokeWidth, 0),
        opacity: num(l.opacity, 0, 1), fillRule: l.fillRule === 'evenodd' ? 'evenodd' : 'nonzero',
        strokeLineCap: l.cap === 'round' || l.cap === 'square' ? l.cap : 'butt',
        strokeLineJoin: l.join === 'round' || l.join === 'bevel' ? l.join : 'miter',
        strokeDashArray: l.dash?.map(d => num(d, 0)) ?? null,
    })
    util.applyTransformToObject(o, matrix(l.matrix))
    if (l.mask !== undefined) {
        check(Array.isArray(l.mask))
        setMask(o, l.mask.map(s => {
            check(typeof s.restore === 'boolean' && Array.isArray(s.points) && (s.region || s.points.length >= 2) && s.points.length % 2 === 0)
            if (s.region) check(typeof s.region.d === 'string' && s.region.d.length < 2000000 && /^M[MHVZ0-9 ]+Z$/.test(s.region.d))
            return {
                region: s.region ? { d: s.region.d, matrix: matrix(s.region.matrix) } : undefined,
                restore: s.restore === true, width: num(s.width, 1, 500), matrix: matrix(s.matrix),
                points: s.points.map(n => num(n)),
            }
        }))
    }
    o.setCoords()
    return o
}

export async function deserialize(json: string) {
    const p: Project = JSON.parse(json)
    check(p.version === 1 && typeof p.name === 'string' && Array.isArray(p.layers))
    check(Number.isFinite(p.width) && p.width >= 1 && Number.isFinite(p.height) && p.height >= 1)
    const board: Board = { name: p.name.slice(0, 120), width: p.width, height: p.height }
    if (p.background !== undefined) {
        check(p.background === null || (typeof p.background === 'string' && /^#[\da-f]{6}$/i.test(p.background)))
        board.background = p.background
    }
    const parents = new Map<string, ArtLayer>()
    if (p.artLayers !== undefined) {
        check(Array.isArray(p.artLayers) && p.artLayers.length > 0)
        board.artLayers = p.artLayers.map(({ id, name, hidden, locked }) => {
            check(typeof id === 'string' && id.length > 0 && id.length <= 64 && !parents.has(id))
            check(typeof name === 'string' && name.trim() && typeof hidden === 'boolean' && typeof locked === 'boolean')
            const parent = { id, name: name.slice(0, 120), hidden, locked }
            parents.set(id, parent)
            return parent
        })
    }
    const items = await Promise.all(p.layers.map(l => restore(l)))
    if (board.artLayers) {
        items.forEach((item, i) => {
            const parent = parents.get(p.layers[i].layerId ?? '')
            check(parent)
            applyLayer(item, parent)
        })
    }
    return { board, items }
}
