import { test } from 'node:test'
import assert from 'node:assert/strict'
import { snapBounds, snapIndex } from '../src/editor/snapping.ts'

const board = { left: 0, top: 0, width: 1000, height: 800 }
const index = snapIndex([board])
const rect = (left, top) => ({ left, top, width: 80, height: 40 })

test('snap all corners and center, including fractional zoom and outside approaches', () => {
    for (const left of [0, 460, 920]) {
        for (const top of [0, 380, 760]) {
            const { dx, dy, guides } = snapBounds(index, rect(left - 4, top + 3), 1.25)
            assert.deepEqual([dx, dy], [4, -3])
            assert.equal(guides.length, 2)
        }
    }
})

test('each axis releases independently beyond 6 screen pixels', () => {
    for (const zoom of [.25, .75, 1, 2, 8]) {
        const { dx, dy, guides } = snapBounds(index, rect(6 / zoom, 7 / zoom), zoom)
        assert.equal(dx, -6 / zoom)
        assert.equal(dy, 0)
        assert.deepEqual(guides, [{ axis: 'x', position: 0, start: 0, end: 800 }])
    }
})

test('adjacent shapes meet and guides follow the final snapped bounds', () => {
    const other = { left: 300, top: 122, width: 220, height: 160 }
    const result = snapBounds(snapIndex([board, other]), rect(223, 286), 1)
    assert.deepEqual(result, { dx: -3, dy: -4, guides: [
        { axis: 'x', position: 300, start: 122, end: 322 },
        { axis: 'y', position: 282, start: 220, end: 520 },
    ] })
})

test('choose nearest target across the entire scene', () => {
    const targets = snapIndex([board, rect(2, 140), rect(9, 208), rect(5, 273)])
    const { dx, dy, guides } = snapBounds(targets, rect(4, 211), 1)
    assert.equal(dx, 1)
    assert.equal(dy, -3)
    assert.equal(guides[0].position, 5)
})
