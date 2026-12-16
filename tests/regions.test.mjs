import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selectPixels, outline } from '../src/editor/regionPixels.ts'
import { serialize, deserialize } from '../src/editor/model.ts'
import { Rect } from 'fabric'

test('wand separates touching colors by tolerance and disconnected colors by connectivity', () => {
    const job = { width: 4, height: 1, seed: 0, tolerance: 10, contiguous: true,
        rgba: Uint8ClampedArray.from([200,0,0,255, 190,0,0,255, 200,0,0,0, 200,0,0,255]) }
    const first = selectPixels(job)
    assert.deepEqual([...first], [1,1,0,0])
    assert.deepEqual([...selectPixels({ ...job, contiguous: false })], [1,1,0,1])
    assert.deepEqual([...selectPixels({ ...job, tolerance: 9 })], [1,0,0,0])
    const combined = selectPixels({ ...job, seed: 3, previous: first })
    assert.deepEqual([...combined], [1,1,0,1])
    assert.deepEqual([...selectPixels({ ...job, previous: combined, subtract: true })], [0,0,0,1])
})

test('selection contours preserve islands, holes and diagonal contacts for every 3×3 mask', () => {
    for (let n = 0; n < 512; n++) {
        const bits = Uint8Array.from({ length: 9 }, (_, i) => (n >> i) & 1)
        const { d: path, count } = outline(bits, 3, 3)
        const unseen = bits.slice()
        function visit(i) {
            if (!unseen[i]) return
            unseen[i] = 0
            if (i % 3) visit(i - 1)
            if (i % 3 !== 2) visit(i + 1)
            visit(i - 3)
            visit(i + 3)
        }
        let islands = 0
        for (let i = 0; i < 9; i++) {
            if (!unseen[i]) continue
            islands++
            visit(i)
        }
        assert.equal(count, islands, path)
        const pixels = new Uint8Array(9)
        let x, y, startY
        for (const [_, cmd, v, w] of path.matchAll(/([MHVZ])(\d+)?(?: (\d+))?/g)) {
            if (cmd === 'M') {
                x = Number(v)
                startY = y = Number(w)
            } else if (cmd === 'H') x = Number(v)
            else {
                const to = cmd === 'Z' ? startY : Number(v)
                for (let row = Math.min(y, to); row < Math.max(y, to); row++) {
                    for (let col = 0; col < x; col++) pixels[row * 3 + col] ^= 1
                }
                y = to
            }
        }
        assert.deepEqual(pixels, bits, path)
    }
})

test('project rejects unsafe selection path data before SVG export', async () => {
    const project = JSON.parse(serialize({ width: 100, height: 100, name: 'test' }, [new Rect()]))
    const matrix = [1,0,0,1,0,0]
    project.layers[0].mask = [{ matrix, restore: false, points: [], width: 1, region: { d: 'M0 0Z"/><image/>', matrix } }]
    await assert.rejects(deserialize(JSON.stringify(project)))
})
