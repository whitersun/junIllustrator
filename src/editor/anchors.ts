import { controlsUtils, Path, Point, util } from 'fabric'

// Keep the path's local origin fixed while its bounds change. This also works
// for the first anchor of a closed path, where the preceding command is Z.
export function pathControls(path: Path) {
    const controls = controlsUtils.createPathControls(path, {
        pointStyle: { controlFill: '#ffffff', controlStroke: '#2161e9' },
        controlPointStyle: { controlFill: '#2161e9', controlStroke: '#2161e9' },
    })
    for (const control of Object.values(controls)) {
        const { commandIndex, pointIndex } = control as typeof control & { commandIndex: number; pointIndex: number }
        control.actionHandler = (_e, _transform, x, y) => {
            const matrix = path.calcOwnMatrix()
            const offset = path.pathOffset
            const p = new Point(x, y).transform(util.invertTransform(matrix)).add(offset)
            const command = path.path[commandIndex]
            command[pointIndex] = p.x
            command[pointIndex + 1] = p.y
            path.setDimensions()
            const center = path.pathOffset.subtract(offset).transform(matrix)
            path.setPositionByOrigin(center, 'center', 'center')
            path.set('dirty', true)
            path.setCoords()
            return true
        }
    }
    return controls
}
