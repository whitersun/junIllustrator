import { shortcuts, type Tool, type Key } from './ui'
import type { Editor } from './editor'

export function bindKeys(editor: Editor) {
    const ui = editor.ui
    const commands: Record<string, Key> = {
        s: 'save', o: 'open', n: 'new', a: 'selectAll', z: 'undo', y: 'redo', x: 'cut',
        c: 'copy', v: 'paste', d: 'duplicate', g: 'group', '0': 'fit',
    }
    function down(e: KeyboardEvent) {
        if (e.target instanceof HTMLInputElement && (e.target.type !== 'range' || e.key.startsWith('Arrow'))) return
        if (ui.busy || ui.modal || e.target instanceof HTMLTextAreaElement ||
            e.target instanceof HTMLSelectElement || document.querySelector('[role="menu"]')) return
        const key = e.key.toLowerCase()
        if ((ui.selecting || ui.region) && (key === 'escape' || ((e.ctrlKey || e.metaKey) && key === 'd'))) {
            e.preventDefault()
            editor.regions.clear()
            return
        }
        if (ui.selecting) return
        if (key === 'alt' && !e.repeat) editor.snapping.bypass(true)
        if (e.ctrlKey || e.metaKey) {
            const shifted: Record<string, Key> = { z: 'redo', g: 'ungroup', o: 'import' }
            const command = e.shiftKey ? shifted[key] : commands[key]
            if (command) {
                e.preventDefault()
                void editor.action(command)
            }
            return
        }
        if (e.altKey) return
        if (['brush', 'erase', 'restore', 'regionBrush'].includes(ui.tool) && (key === '[' || key === ']')) {
            e.preventDefault()
            const size = ui.brush.size
            const step = size <= 10 ? 1 : size < 50 ? 2 : 5
            ui.brush.size = Math.max(1, Math.min(500, size + (key === ']' ? step : -step)))
            return
        }
        const tool = (Object.keys(shortcuts) as Tool[]).find(k => shortcuts[k].toLowerCase() === key)
        if (tool) editor.pick(tool)
        else if (key === ' ') { e.preventDefault(); editor.drawing.setSpace(true) }
        else if (key === 'escape' && ui.tool === 'pipette') editor.finishPipette()
        else if (key === 'escape') editor.select([], ui.tool)
        else if (key === 'enter') editor.drawing.finishPen()
        else if (key === 'delete' || key === 'backspace') {
            e.preventDefault()
            if (!ui.region && (ui.tool === 'regionBrush' || (ui.tool === 'wand' && ui.byRegion))) return
            void editor.action('delete')
        }
        else if (key === '+' || key === '=') editor.drawing.zoom(ui.viewport.zoom * 1.25)
        else if (key === '-') editor.drawing.zoom(ui.viewport.zoom * .8)
        else if (key === 'x') editor.appearance({ fill: ui.style.stroke, stroke: ui.style.fill })
        else if (key.startsWith('arrow') && ui.selected) {
            e.preventDefault()
            const axis = key === 'arrowup' || key === 'arrowdown' ? 'y' : 'x'
            const direction = key === 'arrowup' || key === 'arrowleft' ? -1 : 1
            editor.setAxis(axis, ui.box[axis] + direction * (e.shiftKey ? 10 : 1))
        }
    }
    const release = () => {
        editor.snapping?.clear()
        editor.drawing?.setSpace(false)
    }
    const up = (e: KeyboardEvent) => {
        if (e.code === 'Space') editor.drawing?.setSpace(false)
        if (e.key === 'Alt') editor.snapping?.bypass(false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)
    return () => {
        window.removeEventListener('keydown', down)
        window.removeEventListener('keyup', up)
        window.removeEventListener('blur', release)
    }
}
