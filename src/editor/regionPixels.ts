export interface RegionJob {
    width: number
    height: number
    rgba: Uint8ClampedArray
    seed?: number
    tolerance: number
    contiguous: boolean
    previous?: Uint8Array
    subtract: boolean
}

// Four-connected flood fill. Each matching pixel enters the queue only once.
export function selectPixels(job: RegionJob) {
    const { width, height, rgba, seed, contiguous, tolerance, previous, subtract } = job
    const n = width * height
    const bits = new Uint8Array(n)
    if (seed === undefined) {
        for (let i = 0; i < n; i++) bits[i] = Number(rgba[i * 4 + 3] >= 128)
    } else {
        const s = seed * 4
        const matches = (i: number) => {
            const p = 4 * i
            return rgba[p + 3] > 0 && Math.abs(rgba[s + 3] - rgba[p + 3]) <= tolerance &&
                Math.abs(rgba[s] - rgba[p]) <= tolerance && Math.abs(rgba[s + 1] - rgba[p + 1]) <= tolerance &&
                Math.abs(rgba[s + 2] - rgba[p + 2]) <= tolerance
        }
        if (!contiguous) {
            for (let i = 0; i < n; i++) bits[i] = Number(matches(i))
        } else {
            const queue = new Uint32Array(n)
            let head = 0, tail = 0
            const visit = (i: number) => {
                if (bits[i] || !matches(i)) return
                bits[i] = 1
                queue[tail++] = i
            }
            visit(seed)
            while (head < tail) {
                const i = queue[head++]
                if (i % width) visit(i - 1)
                if (i % width < width - 1) visit(i + 1)
                if (i >= width) visit(i - width)
                if (i + width < n) visit(i + width)
            }
        }
    }
    if (previous) {
        for (let i = 0; i < n; i++) bits[i] = subtract ? previous[i] & (1 - bits[i]) : previous[i] | bits[i]
    }
    return bits
}

// Clockwise boundary edges on a pixel grid. Merge straight runs and retain holes.
export function outline(bits: Uint8Array, width: number, height: number) {
    const stride = width + 1
    const edges = new Uint8Array(stride * (height + 1))
    const steps = [1, stride, -1, -stride]
    for (let i = 0; i < bits.length; i++) {
        if (!bits[i]) continue
        const x = i % width, v = i + Math.floor(i / width)
        if (!bits[i - width]) edges[v] |= 1
        if (x === width - 1 || !bits[i + 1]) edges[v + 1] |= 2
        if (!bits[i + width]) edges[v + stride + 1] |= 4
        if (!x || !bits[i - 1]) edges[v + stride] |= 8
    }
    let d = '', corners = 0, count = 0
    for (let start = 0; start < edges.length; start++) {
        while (edges[start]) {
            let v = start, dir = 31 - Math.clz32(edges[v])
            // At the top-left vertex, outer contours start rightward, holes downward.
            if (dir === 0) count++
            d += 'M' + v % stride + ' ' + Math.floor(v / stride)
            do {
                edges[v] &= ~(1 << dir)
                v += steps[dir]
                if (v === start) break
                if (edges[v] & (1 << dir)) continue
                d += dir % 2 ? 'V' + Math.floor(v / stride) : 'H' + v % stride
                if (++corners > 160000) throw Error('complex')
                const right = (dir + 1) % 4
                dir = edges[v] & (1 << right) ? right : (dir + 3) % 4
            } while (v !== start)
            d += 'Z'
        }
    }
    return { d, count }
}
