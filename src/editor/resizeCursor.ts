import { controlsUtils, type FabricObject } from 'fabric'

const cursors = ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize']

const cornerCursor: typeof controlsUtils.scaleCursorStyleHandler = (event, control, target, coord) => {
    const native = controlsUtils.scaleCursorStyleHandler(event, control, target, coord)
    if (native === 'not-allowed') return native

    // Use the handle's diagonal, independent of the object's aspect ratio.
    const diagonal = control.x === control.y ? 1 : 3
    const rotation = Math.round(target.getTotalAngle() / 45)
    return cursors[((rotation + diagonal) % 4 + 4) % 4]
}

export function setResizeCursors(target: FabricObject) {
    for (const key of ['tl', 'tr', 'bl', 'br']) {
        const control = target.controls[key]
        if (control) control.cursorStyleHandler = cornerCursor
    }
}
