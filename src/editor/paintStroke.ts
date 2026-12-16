import { Point, util, type FabricObject } from 'fabric'
import { maskOf, setMask, type MaskRegion, type MaskStroke } from './mask.ts'

export function maskDrag(items: FabricObject[], restore: boolean, width: number, region?: MaskRegion) {
    const points: number[] = []
    const targets = items.filter(o => o.visible && o.selectable && (!restore || maskOf(o).length)).map(item => {
        const stroke: MaskStroke = { restore, width, matrix: util.invertTransform(item.calcTransformMatrix()), points, region }
        return { item, stroke, prior: maskOf(item), box: item.getBoundingRect(), started: false }
    })
    const r = width / 2
    return {
        sample(p: Point) {
            const x = points[points.length - 2] ?? p.x, y = points[points.length - 1] ?? p.y
            points.push(p.x, p.y)
            for (const target of targets) {
                const { item, stroke, prior, box } = target
                if (!target.started) {
                    if (Math.max(x, p.x) < box.left - r || Math.min(x, p.x) > box.left + box.width + r ||
                        Math.max(y, p.y) < box.top - r || Math.min(y, p.y) > box.top + box.height + r) continue
                    target.started = true
                    setMask(item, [...prior, stroke])
                } else item.set('dirty', true)
            }
        },
        cancel() {
            for (const { started, item, prior } of targets) if (started) setMask(item, prior)
        },
        changed: () => targets.some(target => target.started),
    }
}
