import { outline, selectPixels, type RegionJob } from './regionPixels'

self.onmessage = ({ data }: MessageEvent<RegionJob>) => {
    try {
        const bits = selectPixels(data)
        const { d, count } = outline(bits, data.width, data.height)
        self.postMessage({ bits, d, count }, { transfer: [bits.buffer] })
    } catch {
        self.postMessage({ error: true })
    }
}
