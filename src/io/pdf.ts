import { FabricImage, Path, util, type TMat2D } from 'fabric'
import { getDocument, GlobalWorkerOptions, OPS, type PDFPageProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { Item } from '@/editor/model'

GlobalWorkerOptions.workerSrc = worker

// PDF.js 5.7 constructPath stores draw commands in a packed Float32Array.
function pathData(data: ArrayLike<number>) {
    const names = ['M', 'L', 'C', 'Q', 'Z']
    const sizes = [2, 2, 6, 4, 0]
    const chunks: string[] = []
    for (let i = 0; i < data.length;) {
        const op = data[i++]
        if (!names[op]) throw Error('invalid')
        chunks.push(names[op])
        for (let j = 0; j < sizes[op]; j++) {
            if (!Number.isFinite(data[i])) throw Error('invalid')
            chunks.push(String(data[i++]))
        }
    }
    return chunks.join(' ')
}

async function vectors(page: PDFPageProxy, matrix: TMat2D) {
    const { fnArray, argsArray } = await page.getOperatorList()
    const items: Item[] = []
    let state = {
        matrix, fill: '#000000', stroke: '#000000', width: 1, alpha: 1, strokeAlpha: 1,
        cap: 'butt' as CanvasLineCap, join: 'miter' as CanvasLineJoin, dash: [] as number[],
    }
    const stack: typeof state[] = []
    const transform = (m: TMat2D) => { state.matrix = util.multiplyTransformMatrices(state.matrix, m) }
    let incomplete = false
    for (const [index, op] of fnArray.entries()) {
        const args = argsArray[index]
        switch (op) {
            case OPS.save:
            case OPS.beginGroup:
            case OPS.paintFormXObjectBegin:
                stack.push({ ...state })
                if (op === OPS.paintFormXObjectBegin && args[0]) transform(args[0])
                if (op === OPS.beginGroup) incomplete = true
                break
            case OPS.restore:
            case OPS.endGroup:
            case OPS.paintFormXObjectEnd:
                state = stack.pop() ?? state
                break
            case OPS.transform: transform(args); break
            case OPS.setFillRGBColor: state.fill = args[0]; break
            case OPS.setStrokeRGBColor: state.stroke = args[0]; break
            case OPS.setFillTransparent: state.fill = 'transparent'; break
            case OPS.setStrokeTransparent: state.stroke = 'transparent'; break
            case OPS.setLineWidth: state.width = args[0]; break
            case OPS.setLineCap: state.cap = (['butt', 'round', 'square'] as const)[args[0]]; break
            case OPS.setLineJoin: state.join = (['miter', 'round', 'bevel'] as const)[args[0]]; break
            case OPS.setDash: state.dash = Array.from(args[0]); break
            case OPS.setGState:
                for (const [key, value] of args[0]) {
                    if (key === 'ca') state.alpha = value
                    if (key === 'CA') state.strokeAlpha = value
                    if (key === 'LW') state.width = value
                    if (key === 'SMask' || key === 'BM') incomplete = true
                }
                break
            case OPS.constructPath: {
                const [paint, [data]] = args
                if (paint === OPS.endPath || !data?.length) break
                const closed = [OPS.closeStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(paint)
                const fill = paint !== OPS.stroke && paint !== OPS.closeStroke
                const stroke = paint !== OPS.fill && paint !== OPS.eoFill
                const even = [OPS.eoFill, OPS.eoFillStroke, OPS.closeEOFillStroke].includes(paint)
                const path = new Path(pathData(data) + (closed ? ' Z' : ''), {
                    fill: fill ? state.fill : null, fillRule: even ? 'evenodd' : 'nonzero',
                    stroke: stroke ? state.stroke : null, strokeWidth: stroke ? state.width || 0.25 : 0,
                    strokeLineJoin: state.join, strokeLineCap: state.cap,
                    strokeDashArray: state.dash.length ? state.dash : null,
                    opacity: fill ? state.alpha : state.strokeAlpha,
                })
                util.addTransformToObject(path, state.matrix)
                items.push(path)
                if (items.length > 20000) return { items: [], incomplete: true }
                break
            }
            default:
                if (op === OPS.clip || op === OPS.eoClip || op === OPS.showText ||
                    op === OPS.setFillColorN || op === OPS.setStrokeColorN ||
                    op === OPS.shadingFill || op >= OPS.paintImageMaskXObject) incomplete = true
        }
    }
    return { items, incomplete }
}

export async function readPDF(file: File, choose: (paths: number, pages: number) => Promise<'vector' | 'image' | null>) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes('%PDF-')) throw Error('ai')
    const task = getDocument({ data: bytes, maxImageSize: 24_000_000 })
    try {
        const pdf = await task.promise
        const page = await pdf.getPage(1)
        const view = page.getViewport({ scale: 96 / 72 })
        const { width, height } = view
        if (width > 32000 || height > 32000) throw Error('limit')
        if (/\.ai$/i.test(file.name)) {
            const text = (await page.getTextContent()).items.map(t => 'str' in t ? t.str : '').join('')
            if (/without PDF Content|Create PDF Compatible File/i.test(text.replace(/\s+/g, ' '))) throw Error('ai')
        }
        const { items, incomplete } = await vectors(page, view.transform as TMat2D)
            .catch(() => ({ items: [] as Item[], incomplete: true }))
        if (incomplete || !items.length || pdf.numPages > 1) {
            const mode = await choose(items.length, pdf.numPages)
            if (!mode) return
            if (mode === 'image') {
                const ratio = Math.min(2, Math.sqrt(12_000_000 / (width * height)), 8192 / Math.max(width, height))
                const viewport = page.getViewport({ scale: ratio * 96 / 72 })
                const canvas = document.createElement('canvas')
                canvas.width = Math.ceil(viewport.width)
                canvas.height = Math.ceil(viewport.height)
                await page.render({ canvas, viewport }).promise
                const image = await FabricImage.fromURL(canvas.toDataURL())
                image.set({ left: width / 2, top: height / 2, scaleX: width / image.width, scaleY: height / image.height })
                return { items: [image], width, height }
            }
        }
        return { items, width, height }
    } finally {
        await task.destroy()
    }
}
