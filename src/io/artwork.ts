import DOMPurify from 'dompurify'
import { layerSVG } from '@/editor/mask'
import { FabricImage, FabricText, IText, loadSVGFromString, util, type Canvas } from 'fabric'
import { deserialize, serialize, type Board, type Item } from '@/editor/model'
import { dataURL } from './files'
import type { readPDF } from './pdf'

async function svg(text: string) {
    if (/<!ENTITY/i.test(text)) throw Error('invalid')
    const safe = DOMPurify.sanitize(text, {
        ALLOWED_TAGS: ['svg', 'g', 'defs', 'path', 'rect', 'ellipse', 'circle', 'polygon',
            'polyline', 'line', 'text', 'tspan', 'linearGradient', 'radialGradient', 'stop', 'image', 'style'],
        FORBID_ATTR: ['src', 'srcset'],
        PARSER_MEDIA_TYPE: 'application/xhtml+xml',
    })
    const doc = new DOMParser().parseFromString(safe, 'image/svg+xml')
    const root = doc.documentElement
    if (root.localName !== 'svg' || doc.querySelector('parsererror')) throw Error('invalid')
    const nodes = doc.querySelectorAll('*')
    for (const el of nodes) {
        if (el.localName === 'style' && /@|url\s*\(|\\/i.test(el.textContent ?? '')) el.remove()
        for (const a of [...el.attributes]) {
            if (a.localName === 'href' && !(el.localName === 'image' && /^data:image\/(png|jpeg|webp);base64,/i.test(a.value))) {
                el.removeAttributeNode(a)
            } else if (/url\s*\(\s*['"]?[^#'"]|@import|\\/i.test(a.value) && a.localName !== 'href') {
                el.removeAttributeNode(a)
            }
        }
        if (el.localName === 'image' && !el.getAttribute('href') && !el.getAttribute('xlink:href')) el.remove()
    }
    const result = await loadSVGFromString(new XMLSerializer().serializeToString(root))
    const items: Item[] = []
    for (const o of result.objects) {
        if (!o) continue
        if (o instanceof FabricText) {
            const t = new IText(o.text, { fontFamily: o.fontFamily, fontSize: o.fontSize,
                fontStyle: o.fontStyle, fontWeight: o.fontWeight, fill: o.fill, stroke: o.stroke,
                strokeWidth: o.strokeWidth, opacity: o.opacity })
            util.applyTransformToObject(t, o.calcOwnMatrix())
            items.push(t)
        } else items.push(o)
    }
    if (!items.length) throw Error('invalid')
    let right = 0, bottom = 0
    if (!result.options.width || !result.options.height) {
        for (const item of items) {
            const box = item.getBoundingRect()
            right = Math.max(right, box.left + box.width)
            bottom = Math.max(bottom, box.top + box.height)
        }
    }
    const width = result.options.width || right
    const height = result.options.height || bottom
    return { width, height, items }
}

export async function readArtwork(file: File, choose: Parameters<typeof readPDF>[1]) {
    const ext = file.name.split('.').pop()?.toLowerCase()
    const name = file.name.replace(/\.[^.]+$/, '').slice(0, 120)
    if (ext === 'jun' || ext === 'json') return deserialize(await file.text())
    let result
    if (ext === 'svg') result = await svg(await file.text())
    else if (ext === 'ai' || ext === 'pdf') result = await (await import('./pdf')).readPDF(file, choose)
    else if (ext && ['png', 'jpeg', 'jpg', 'webp'].includes(ext)) {
        const url = await dataURL(file.slice(0, file.size, 'image/' + (ext === 'jpg' ? 'jpeg' : ext)))
        const image = await FabricImage.fromURL(url)
        const { width, height } = image
        image.set({ left: width / 2, top: height / 2 })
        result = { items: [image], width, height }
    } else throw Error('format')
    if (!result) return
    const { width, height, items } = result
    // Normalize imported objects through the same whitelist used for recovery.
    return deserialize(serialize({ name, width, height }, items))
}

export function exportSVG(canvas: Canvas, { width, height, background }: Board) {
    const visible = canvas.getObjects().filter(o => o.visible)
    const paper = background ? `<rect width="${width}" height="${height}" fill="${background}"/>\n` : ''
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n${paper}${visible.map((o, i) => layerSVG(o, 'jun-mask-' + i)).join('')}\n</svg>`
    return new Blob([xml], { type: 'image/svg+xml' })
}

export async function exportPNG(canvas: Canvas, { width, height, background }: Board) {
    const zoom = canvas.getZoom()
    const [, , , , left, top] = canvas.viewportTransform
    const out = canvas.toCanvasElement(1 / zoom, {
        left, top, width: (Math.round(width) + .0001) * zoom, height: (Math.round(height) + .0001) * zoom,
    })
    try {
        if (out.width !== Math.round(width) || out.height !== Math.round(height)) throw Error('png')
        if (background) {
            const ctx = out.getContext('2d')!
            ctx.globalCompositeOperation = 'destination-over'
            ctx.fillStyle = background
            ctx.fillRect(0, 0, out.width, out.height)
        }
        return await new Promise<Blob>((resolve, reject) => out.toBlob(blob => blob ? resolve(blob) : reject(Error('png'))))
    } finally {
        out.width = out.height = 0
    }
}
