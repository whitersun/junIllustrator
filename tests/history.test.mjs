import { test } from 'node:test'
import assert from 'node:assert/strict'
import { History } from '../src/editor/history.ts'
import { serialize, deserialize } from '../src/editor/model.ts'
import { Rect, Path, Group, ActiveSelection, Gradient } from 'fabric'

const board = { name: 'Thử', width: 900, height: 450 }

test('large artboards survive recovery and invalid dimensions are rejected', async () => {
    const large = { ...board, width: 150000, height: 40000 }
    assert.deepEqual((await deserialize(serialize(large, []))).board, large)
    for (const value of [0, -1, null, '64000', Infinity]) {
        await assert.rejects(deserialize(serialize({ ...board, width: value }, [])))
        await assert.rejects(deserialize(serialize({ ...board, height: value }, [])))
    }
})

test('undo, redo and a new edit on a previous state', () => {
    const h = new History()
    h.reset('a')
    assert.equal(h.commit('a'), false)
    h.commit('b')
    h.commit('c')
    assert.equal(h.step(), 'b')
    assert.equal(h.step(true), 'c')
    assert.equal(h.step(), 'b')
    h.commit('d')
    assert.equal(h.step(true), undefined)
    assert.equal(h.step(), 'b')
    assert.equal(h.step(), 'a')
    assert.equal(h.canUndo, false)
})

test('selected and grouped shapes retain their absolute coordinates', async () => {
    const r = new Rect({ left: 160, top: 110, width: 80, height: 15, angle: 22 })
    const p = new Path('M50 60L80 80L40 90Z', { fill: '#ff9922' })
    const group = new Group([r, p], { angle: 12 })
    const other = new Rect({ width: 30, height: 55, left: 200, top: 300 })
    const s = new ActiveSelection([group, other])
    s.set({ scaleX: 1.7, scaleY: 1.5, angle: 45 })
    const saved = serialize(board, [group, other])
    const result = await deserialize(saved)
    assert.deepEqual(result.board, board)
    const actual = result.items[0].item(0).calcTransformMatrix()
    r.calcTransformMatrix().forEach((n, i) => assert.ok(Math.abs(n - actual[i]) < 0.00001))
})

test('gradient and locked state survive recovery', async () => {
    const fill = new Gradient({ type: 'linear', coords: { x1: 0, y1: 0, x2: 20, y2: 0 },
        colorStops: [{ offset: 0, color: '#112233' }, { offset: 1, color: '#000000' }] })
    const r = new Rect({ width: 30, height: 60, selectable: false, fill })
    const { items } = await deserialize(serialize(board, [r]))
    assert.equal(items[0].evented, false)
    assert.deepEqual(items[0].fill.colorStops, fill.colorStops)
})

test('rejects unexpected file schemas and remote image references', async () => {
    await assert.rejects(deserialize('{}'))
    const doc = JSON.parse(serialize(board, [new Rect()]))
    doc.layers[0].shape = { kind: 'image', src: 'https://example.org/img.png' }
    await assert.rejects(deserialize(JSON.stringify(doc)))
})
