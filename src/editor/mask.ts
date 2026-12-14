import { Group, Rect, util, type FabricObject, type TMat2D } from 'fabric'

export interface MaskStroke {
    restore: boolean
    width: number
    matrix: TMat2D
    points: number[]
}

// Fabric renders an inverted clip into an isolated alpha buffer for this layer.
// Coordinates are recorded in the drawing plane and mapped into local space.
export class LayerMask extends Rect {
    strokes: MaskStroke[]

    constructor(strokes: MaskStroke[]) {
        super({ inverted: true, strokeWidth: 0, left: 0, top: 0 })
        this.strokes = strokes
    }

    override drawObject(ctx: CanvasRenderingContext2D) {
        for (const { points, width, matrix, restore } of this.strokes) {
            ctx.save()
            ctx.transform(...matrix)
            ctx.globalCompositeOperation = restore ? 'destination-out' : 'source-over'
            ctx.lineCap = ctx.lineJoin = 'round'
            ctx.lineWidth = width
            ctx.beginPath()
            if (points.length === 2) {
                ctx.arc(points[0], points[1], width / 2, 0, Math.PI * 2)
                ctx.fill()
            } else {
                ctx.moveTo(points[0], points[1])
                for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
                ctx.stroke()
            }
            ctx.restore()
        }
    }
}

export function maskOf(item: FabricObject) {
    return item.clipPath instanceof LayerMask ? item.clipPath.strokes : []
}

export function setMask(item: FabricObject, strokes: MaskStroke[]) {
    item.set({ clipPath: strokes.length ? new LayerMask(strokes) : undefined, dirty: true })
}

// Convert the parent mask to each child's local coordinates before ungrouping.
export function distributeMask(group: Group) {
    const strokes = maskOf(group)
    if (!strokes.length) return
    for (const child of group.getObjects()) {
        const inverse = util.invertTransform(child.calcOwnMatrix())
        setMask(child, [...maskOf(child), ...strokes.map(s => ({
            ...s, matrix: util.multiplyTransformMatrices(inverse, s.matrix),
        }))])
    }
}

// SVG luminance masks preserve the native vector paths and the order of edits.
export function layerSVG(item: FabricObject, id: string): string {
    const clip = item.clipPath
    let content: string
    if (item instanceof Group) {
        const children = item.getObjects().map((o, i) => layerSVG(o, id + '-' + i)).join('')
        content = `<g ${item.getSvgTransform()} style="${item.getSvgStyles()}">${children}</g>`
    } else {
        // Fabric's built-in SVG clip path cannot express paint-back operations.
        if (clip instanceof LayerMask) item.clipPath = undefined
        try { content = item.toSVG() } finally { item.clipPath = clip }
    }
    if (!(clip instanceof LayerMask)) return content
    const paths = clip.strokes.map(s => {
        const matrix = util.multiplyTransformMatrices(item.calcOwnMatrix(), s.matrix)
        const color = s.restore ? 'white' : 'black'
        const transform = `transform="matrix(${matrix.join(' ')})"`
        if (s.points.length === 2) return `<circle ${transform} cx="${s.points[0]}" cy="${s.points[1]}" r="${s.width / 2}" fill="${color}"/>`
        return `<path ${transform} d="M${s.points.join(' ')}" stroke="${color}" stroke-width="${s.width}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`
    }).join('')
    const center = item.getRelativeCenterPoint()
    const radius = Math.hypot(item.getScaledWidth(), item.getScaledHeight()) + 2
    const area = `x="${center.x - radius}" y="${center.y - radius}" width="${radius * 2}" height="${radius * 2}"`
    return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="white"/>${paths}</mask></defs><g mask="url(#${id})">${content}</g>`
}
