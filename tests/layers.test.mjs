import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Rect } from 'fabric'
import { applyLayer, deserialize, serialize } from '../src/editor/model.ts'

const parent = { id: 'a', name: 'Nền', hidden: true, locked: true }
const empty = { id: 'b', name: 'Chữ', hidden: false, locked: false }
const board = { name: 'Thử', width: 100, height: 80, artLayers: [parent, empty] }

test('empty layers, background and independent object settings survive recovery', async () => {
    const items = [new Rect(), new Rect({ visible: false }), new Rect({ selectable: false })]
    items.forEach(o => applyLayer(o, parent))
    for (const background of [null, '#00ab89']) {
        const saved = serialize({ ...board, background }, items)
        const restored = await deserialize(saved)
        assert.deepEqual(restored.board, { ...board, background })
        assert.ok(restored.items.every(o => !o.visible && !o.selectable && !o.evented))
        restored.items.forEach(o => applyLayer(o, { ...parent, hidden: false, locked: false }))
        assert.deepEqual(restored.items.map(o => [o.visible, o.selectable, o.evented]), [
            [true, true, true], [false, true, true], [true, false, false],
        ])
    }
})

test('rejects unsafe backgrounds, duplicate layers and missing membership', async () => {
    for (const background of ['url(https://example.com)', '#fff" onload="', 123, '#12345g']) {
        await assert.rejects(deserialize(serialize({ ...board, background }, [])))
    }
    await assert.rejects(deserialize(serialize({ ...board, artLayers: [parent, parent] }, [])))
    await assert.rejects(deserialize(serialize(board, [new Rect()])))
})
