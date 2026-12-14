import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Path, Point, Rect, util } from 'fabric'
import { makeBrush, matchStyle, presets } from '../src/editor/brushes.ts'
import { maskDrag } from '../src/editor/paintStroke.ts'
import { maskOf, distributeMask } from '../src/editor/mask.ts'
import { serialize, deserialize } from '../src/editor/model.ts'

const board = { name: 'Cọ', width: 900, height: 600 }

test('all brushes create editable paths for both dots and drags and survive JUN reload', async () => {
    const points = [new Point(155, 180), new Point(200, 135), new Point(260, 180)]
    const items = presets.flatMap(preset => [points.slice(0, 1), points].map(sample =>
        makeBrush(sample, { preset, color: '#effaba', opacity: 54, size: 25, smoothing: 50 })))
    const saved = await deserialize(serialize(board, items))
    saved.items.forEach((item, i) => {
        assert.ok(item instanceof Path && item.path.length > 1)
        assert.equal(item.opacity, .54)
        assert.equal(item.fill || item.stroke, '#effaba')
        const actual = item.calcTransformMatrix()
        items[i].calcTransformMatrix().forEach((n, j) => assert.ok(Math.abs(n - actual[j]) < .00001))
    })
})

test('wand compares colors, stroke weights and opacity while skipping locked and hidden objects', () => {
    const ref = new Rect({ fill: '#224466', stroke: 'red', strokeWidth: 5, opacity: .8 })
    const near = new Rect({ fill: 'rgb(36,68,102)', stroke: '#ff0000', strokeWidth: 6, opacity: .75 })
    const items = [ref, near, new Rect({ fill: '#224466', visible: false }), new Rect({ fill: '#224466', selectable: false })]
    for (const [attr, threshold] of [['fill', 2], ['thickness', 1], ['opacity', 5]]) {
        assert.deepEqual(matchStyle(items, ref, attr, threshold - 1), [ref])
        assert.deepEqual(matchStyle(items, ref, attr, threshold), [ref, near])
    }
    assert.deepEqual(matchStyle(items, ref, 'stroke', 0), [ref, near])
})

test('mask cancel, transform and ungroup keep strokes aligned to their own objects', async () => {
    const item = new Rect({ left: 150, top: 180, width: 200, height: 120, angle: 30 })
    const locked = new Rect({ left: 150, top: 180, width: 200, height: 120, selectable: false })
    const edit = maskDrag([item, locked], false, 24)
    const p = new Point(170, 180)
    edit.sample(p)
    assert.equal(maskOf(locked).length, 0)
    const fix = maskDrag([item], true, 12)
    fix.sample(p)
    assert.equal(maskOf(item).length, 2)
    fix.cancel()
    assert.equal(maskOf(item).length, 1)
    const group = new Group([item, new Rect({ left: 350, top: 180, width: 40, height: 120 })])
    maskDrag([group], false, 42).sample(p)
    group.set({ angle: 23, scaleX: 1.7, scaleY: .7 })
    const moved = p.transform(maskOf(group)[0].matrix).transform(group.calcTransformMatrix())
    const { items: [copy] } = await deserialize(serialize(board, [group]))
    distributeMask(copy)
    const [first, second] = copy.removeAll()
    assert.equal(maskOf(first).length, 2)
    assert.equal(maskOf(second).length, 1)
    for (const child of [first, second]) for (const s of maskOf(child)) {
        assert.ok(p.transform(s.matrix).transform(child.calcTransformMatrix()).distanceFrom(moved) < 1e-6)
    }
})

test('rejects malformed mask strokes from project files', async () => {
    const doc = JSON.parse(serialize(board, [new Rect()]))
    for (const invalid of [{ width: 0 }, { points: [1] }, { matrix: [] }, { restore: 'yes' }]) {
        doc.layers[0].mask = [{ width: 25, restore: false, points: [1, 1], matrix: util.createTranslateMatrix(2, 2), ...invalid }]
        await assert.rejects(deserialize(JSON.stringify(doc)))
    }
})
