import { Color, FabricImage, Group, Path, Point, util, type FabricObject, type TMat2D } from 'fabric'

export const presets = ['round', 'calligraphy', 'taper', 'bristle', 'scatter', 'pattern'] as const
export type Preset = typeof presets[number]
export const attributes = ['fill', 'stroke', 'thickness', 'opacity'] as const
export type Attribute = typeof attributes[number]
export interface BrushSettings {
    preset: Preset
    size: number
    smoothing: number
    color: string
    opacity: number
}

const xy = (p: Point) => p.x.toFixed(3) + ' ' + p.y.toFixed(3)
function smooth(points: Point[]) {
    const end = points[points.length - 1]
    let d = 'M' + xy(points[0])
    for (let i = 1; i < points.length - 1; i++) {
        d += 'Q' + xy(points[i]) + ' ' + xy(points[i].midPointFrom(points[i + 1]))
    }
    return d + 'L' + xy(points.length === 1 ? end.add(new Point(.01, 0)) : end)
}

function normal(points: Point[], index: number) {
    const delta = (points[index + 1] ?? points[index]).subtract(points[index - 1] ?? points[index])
    const length = Math.hypot(delta.x, delta.y)
    return length ? new Point(-delta.y / length, delta.x / length) : new Point(0, 1)
}

function stamps(points: Point[], size: number, star: boolean) {
    let d = '', count = 0, gap = 0
    function stamp(p: Point) {
        const radius = size * (star ? .5 : .12 + .14 * (1 + Math.sin(count * 1.7)))
        const sides = star ? 10 : 14
        for (let j = 0; j < sides; j++) {
            const a = j * 2 * Math.PI / sides - Math.PI / 2
            const r = star && j % 2 ? radius * .45 : radius
            d += (j ? 'L' : 'M') + xy(p.add(new Point(Math.cos(a) * r, Math.sin(a) * r)))
        }
        d += 'Z'
        count++
    }
    stamp(points[0])
    gap = size * (star ? 1.2 : .75)
    for (let i = 1; i < points.length && count < 3000; i++) {
        const a = points[i - 1], b = points[i], length = a.distanceFrom(b)
        if (!length) continue
        const direction = normal(points, i)
        while (gap <= length && count < 3000) {
            const p = a.lerp(b, gap / length)
            stamp(star ? p : p.add(direction.scalarMultiply(Math.sin(count * 4) * size * .4)))
            gap += size * (star ? 1.2 : .75)
        }
        gap -= length
    }
    return d
}

export function brushPath(points: Point[], settings: BrushSettings) {
    const { size, preset, color } = settings
    let d = '', width = size, filled = false
    let transform: TMat2D = [1, 0, 0, 1, 0, 0]
    if (preset === 'calligraphy') {
        transform = [.866, -.5, .16, .277, 0, 0]
        const inverse = util.invertTransform(transform)
        d = smooth(points.map(p => p.transform(inverse)))
    } else if (preset === 'scatter' || preset === 'pattern') {
        d = stamps(points, size, preset === 'pattern')
        filled = true
    } else if (preset === 'taper' && points.length > 1) {
        const samples = points.length === 2 ? [points[0], points[0].midPointFrom(points[1]), points[1]] : points
        const edge = (sign: number) => samples.map((p, i) => {
            const radius = size * .5 * Math.sin(Math.PI * i / (samples.length - 1))
            return p.add(normal(samples, i).scalarMultiply(sign * radius))
        })
        d = smooth(edge(1)) + smooth(edge(-1).reverse()).replace(/^M/, 'L') + 'Z'
        filled = true
    } else if (preset === 'bristle') {
        width = size / 13
        const normals = points.map((_, i) => normal(points, i))
        for (let i = -4; i <= 4; i++) {
            const offset = (i + .14 * Math.sin(i * 7)) * size / 9
            d += smooth(points.map((p, j) => p.add(normals[j].scalarMultiply(offset))))
        }
    } else d = smooth(points)
    return {
        d, transform, opacity: settings.opacity / 100,
        stroke: filled ? null : color, fill: filled ? color : null, strokeWidth: filled ? 0 : width,
    }
}

export function makeBrush(points: Point[], settings: BrushSettings) {
    const { d, transform, ...style } = brushPath(points, settings)
    const item = new Path(d, { ...style, strokeLineCap: 'round', strokeLineJoin: 'round' })
    util.addTransformToObject(item, transform)
    return item
}

function rgb(item: FabricObject, key: 'fill' | 'stroke') {
    const value = item[key]
    if (item instanceof Group || item instanceof FabricImage || !value || typeof value !== 'string') return
    const c = new Color(value)
    if (c.getAlpha()) return c.getSource()
}

export function matchStyle(objects: FabricObject[], source: FabricObject, attr: Attribute, tolerance: number) {
    const sample = (attr === 'fill' || attr === 'stroke') ? rgb(source, attr) : undefined
    return objects.filter(o => {
        if (!o.selectable || !o.visible) return false
        if (o === source) return true
        if (attr === 'opacity') return Math.abs(source.opacity - o.opacity) * 100 <= tolerance + 1e-8
        if (attr === 'thickness') return !!source.stroke && !!o.stroke && Math.abs(source.strokeWidth - o.strokeWidth) <= tolerance + 1e-8
        const candidate = rgb(o, attr)
        return sample && candidate && sample.every((v, i) => i === 3 || Math.abs(v - candidate[i]) <= tolerance)
    })
}
