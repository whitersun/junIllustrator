import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import type { MaskRegion } from './mask'
import type { Board } from './model'
import type { TabInfo } from './documents'
import type { Attribute, BrushSettings } from './brushes'
import type { Guide } from './snapping'

const messages = {
    layer: ['Lớp', 'Layer'], newLayer: ['Tạo lớp mới', 'New layer'], deleteLayer: ['Xóa lớp', 'Delete layer'],
    collapseLayer: ['Thu gọn lớp', 'Collapse layer'], expandLayer: ['Mở rộng lớp', 'Expand layer'],
    background: ['Màu nền', 'Background'], transparent: ['Trong suốt', 'Transparent'],
    chooseBackground: ['Chọn màu nền', 'Choose background color'],
    defaultBackground: ['Nền trắng khi xem, trong suốt khi xuất', 'White preview, transparent export'],
    regionBrush: ['Cọ chọn vùng', 'Selection brush'], region: ['Vùng màu', 'Color region'], auto: ['Tự động', 'Auto'],
    byObject: ['Theo đối tượng', 'By object'], contiguous: ['Vùng liền kề', 'Contiguous'],
    hideRegion: ['Xóa vùng', 'Erase area'], showRegion: ['Khôi phục vùng', 'Restore area'], deselect: ['Bỏ chọn vùng', 'Deselect area'],
    wandMode: ['Kiểu chọn', 'Selection mode'], brushPreset: ['Kiểu cọ', 'Brush preset'],
    regionMode: ['Cách chọn vùng', 'Selection operation'], replace: ['Chọn mới', 'New'], add: ['Thêm', 'Add'], subtract: ['Bớt', 'Subtract'],
    oneRegion: ['vùng', 'area'], manyRegions: ['vùng', 'areas'],
    areaHint: ['Chọn Thêm rồi nhấp lần lượt vào các vùng trên cùng một lớp. Giữ Shift để thêm, Alt để bớt.', 'Use Add to click multiple areas on one layer. Shift adds and Alt subtracts.'],
    paintHint: ['Chọn Thêm rồi tô từng vùng trên cùng một lớp. Giữ Shift để thêm, Alt để bớt.', 'Use Add to paint multiple areas on one layer. Shift adds and Alt subtracts.'],
    regionHint: ['Cọ chỉ tác động trong vùng chọn. Nhấn Esc để bỏ chọn.', 'Brush strokes stay inside the selection. Press Esc to deselect.'],
    regionFailed: ['Không thể chọn vùng này. Thử dùng cọ chọn vùng hoặc chỉnh sai lệch màu.', 'Unable to select this area. Try the selection brush or adjust the tolerance.'],
    selecting: ['Đang chọn vùng…', 'Selecting area…'],
    brush: ['Cọ vẽ', 'Paintbrush'], erase: ['Cọ xóa', 'Eraser'], restore: ['Cọ khôi phục', 'Restore brush'],
    wand: ['Đũa thần', 'Magic wand'], diameter: ['Cỡ cọ', 'Brush size'], smoothing: ['Độ mượt', 'Smoothing'],
    ink: ['Màu cọ', 'Brush color'], round: ['Tròn', 'Round'], calligraphy: ['Thư pháp', 'Calligraphy'],
    taper: ['Vuốt nhọn', 'Tapered'], bristle: ['Lông cọ', 'Bristle'], scatter: ['Rải hạt', 'Scatter'], pattern: ['Họa tiết', 'Pattern'],
    criterion: ['Chọn theo', 'Match by'], tolerance: ['Sai lệch', 'Tolerance'],
    wandHint: ['Nhấp vào hình để chọn các hình tương tự. Giữ Shift để thêm, Alt để bớt.', 'Click a shape to select similar objects. Shift adds and Alt subtracts.'],
    maskHint: ['Chọn lớp bên dưới rồi quét lên vùng cần sửa. Giữ Alt để đổi giữa xóa và khôi phục.', 'Select a layer below and brush over the area. Hold Alt to switch between erasing and restoring.'],
    clearMask: ['Khôi phục toàn bộ', 'Restore all'], masked: ['Có vùng đã xóa', 'Masked'],
    sizeHint: ['Dùng [ và ] để đổi cỡ cọ', 'Use [ and ] to resize the brush'],
    pickLayer: ['Hãy chọn lớp cần sửa trong bảng Lớp.', 'Choose a layer in the Layers panel.'],
    file: ['Tệp', 'File'], edit: ['Sửa', 'Edit'], object: ['Đối tượng', 'Object'], view: ['Xem', 'View'],
    help: ['Trợ giúp', 'Help'], new: ['Tạo mới', 'New'], open: ['Mở tệp', 'Open'],
    import: ['Chèn vào tài liệu', 'Place in document'], export: ['Xuất', 'Export'], save: ['Lưu dự án', 'Save project'],
    sample: ['Mở tranh mẫu', 'Open example'], name: ['Tên tài liệu', 'Document name'],
    saved: ['Đã lưu cục bộ', 'Saved locally'], saving: ['Đang lưu…', 'Saving…'],
    failed: ['Chưa lưu được. Hãy lưu tệp .jun', 'Autosave failed. Save a .jun file'],
    untitled: ['Chưa đặt tên', 'Untitled'], undo: ['Hoàn tác', 'Undo'], redo: ['Làm lại', 'Redo'],
    cut: ['Cắt', 'Cut'], copy: ['Sao chép', 'Copy'], paste: ['Dán', 'Paste'], duplicate: ['Nhân đôi', 'Duplicate'],
    delete: ['Xóa', 'Delete'], selectAll: ['Chọn tất cả', 'Select all'], group: ['Nhóm', 'Group'],
    ungroup: ['Tách nhóm', 'Ungroup'], up: ['Đưa lên', 'Bring forward'], down: ['Đưa xuống', 'Send backward'],
    lock: ['Khóa', 'Lock'], unlock: ['Mở khóa', 'Unlock'], hide: ['Ẩn', 'Hide'], show: ['Hiện', 'Show'],
    fit: ['Vừa màn hình', 'Fit to screen'], grid: ['Lưới', 'Grid'], rulers: ['Thước', 'Rulers'],
    snapping: ['Bắt dính', 'Snapping'], hintSnap: ['Giữ Alt để kéo tự do', 'Hold Alt to move freely'],
    dark: ['Giao diện tối', 'Dark mode'], light: ['Giao diện sáng', 'Light mode'], panel: ['Bảng bên', 'Sidebar'],
    shortcuts: ['Phím tắt', 'Shortcuts'], select: ['Chọn', 'Select'], nodes: ['Chỉnh điểm neo', 'Direct selection'],
    pen: ['Bút', 'Pen'], pencil: ['Bút chì', 'Pencil'], rect: ['Hình chữ nhật', 'Rectangle'],
    ellipse: ['Hình elip', 'Ellipse'], line: ['Đường thẳng', 'Line'], star: ['Ngôi sao', 'Star'],
    polygon: ['Đa giác', 'Polygon'], text: ['Văn bản', 'Text'], hand: ['Di chuyển khung nhìn', 'Pan'],
    zoom: ['Thu phóng', 'Zoom'], pipette: ['Hút màu', 'Eyedropper'], path: ['Đường vẽ', 'Path'],
    image: ['Hình ảnh', 'Image'], fill: ['Màu tô', 'Fill'], stroke: ['Viền', 'Stroke'], swap: ['Đổi màu tô và viền', 'Swap fill and stroke'],
    none: ['Không màu', 'None'], opacity: ['Độ đục', 'Opacity'], style: ['Diện mạo', 'Appearance'],
    props: ['Thuộc tính', 'Properties'], layers: ['Lớp', 'Layers'], transform: ['Biến đổi', 'Transform'],
    board: ['Bảng vẽ', 'Artboard'], document: ['Tài liệu', 'Document'], width: ['Rộng', 'Width'],
    height: ['Cao', 'Height'], angle: ['Góc xoay', 'Rotation'], thickness: ['Độ dày', 'Weight'],
    empty: ['Chưa có đối tượng', 'No objects yet'], selected: ['đã chọn', 'selected'], objects: ['đối tượng', 'objects'],
    flipX: ['Lật ngang', 'Flip horizontal'], flipY: ['Lật dọc', 'Flip vertical'], align: ['Căn chỉnh', 'Align'],
    left: ['Trái', 'Left'], center: ['Giữa ngang', 'Horizontal center'], right: ['Phải', 'Right'],
    top: ['Trên', 'Top'], middle: ['Giữa dọc', 'Vertical center'], bottom: ['Dưới', 'Bottom'],
    font: ['Phông chữ', 'Font'], fontSize: ['Cỡ chữ', 'Font size'], cancel: ['Hủy', 'Cancel'],
    create: ['Tạo bảng vẽ', 'Create artboard'], drop: ['Thả để mở tab mới · Giữ Shift để chèn', 'Drop to open new tabs · Hold Shift to place'],
    invalid: ['Không đọc được tệp hoặc nội dung không hợp lệ.', 'Unable to read this file or its contents.'],
    ai: ['Hãy lưu lại AI với “Create PDF Compatible File” hoặc xuất SVG từ Illustrator.', 'Save AI with “Create PDF Compatible File” or export SVG from Illustrator.'],
    pngError: ['Không thể tạo PNG ở kích thước này. Hãy thử xuất SVG hoặc thu nhỏ bảng vẽ.', 'Unable to create a PNG at this size. Try exporting SVG or reducing the artboard size.'],
    format: ['Hỗ trợ AI, PDF, SVG, PNG, JPG, WebP và JUN.', 'Use AI, PDF, SVG, PNG, JPG, WebP or JUN.'],
    pdf: ['Nhập trang đầu tiên', 'Import first page'], vector: ['Chỉnh vector', 'Edit vectors'], raster: ['Mở dưới dạng ảnh', 'Open as image'],
    caution: ['Chế độ vector chỉ lấy đường vẽ. Chữ, ảnh, mặt nạ và hiệu ứng có thể bị thiếu. Chế độ ảnh giữ hình trang trong một lớp bitmap.', 'Vector mode extracts paths only. Text, images, masks and effects may be missing. Image mode keeps the page as one bitmap.'],
    pages: ['trang', 'pages'], paths: ['đường vẽ', 'paths'], loading: ['Đang xử lý…', 'Working…'],
    hintPen: ['Nhấp để thêm điểm · Enter để kết thúc · Esc để hủy', 'Click to add points · Enter to finish · Esc to cancel'],
    hintNodes: ['Chọn một đường vẽ để chỉnh điểm neo', 'Select a path to edit anchors'],
    hintPipette: ['Nhấp vào màu cần lấy · Esc để hủy', 'Click a color to sample · Esc to cancel'],
    hintGroup: ['Tách nhóm để sửa từng hình', 'Ungroup to edit individual shapes'],
    hintOpen: ['Thả tệp AI, PDF, SVG hoặc ảnh để mở', 'Drop AI, PDF, SVG or an image to open'],
    out: ['Đã xuất tệp', 'File exported'], error: ['Không thể lưu tệp. Kiểm tra tên và đuôi tệp.', 'Could not save. Check the file name and extension.'],
    recovered: ['Không thể khôi phục phiên trước.', 'Could not recover the previous session.'],
    reset: ['Đặt lại màu', 'Reset colors'], ratio: ['Giữ tỷ lệ', 'Lock proportions'],
    unit: ['Đơn vị', 'Units'], zoomIn: ['Phóng to', 'Zoom in'], zoomOut: ['Thu nhỏ', 'Zoom out'],
    rename: ['Đổi tên', 'Rename'], close: ['Đóng', 'Close'],
    tabs: ['Tài liệu đang mở', 'Open documents'], discard: ['Đóng không lưu', 'Discard changes'],
    saveClose: ['Lưu và đóng', 'Save and close'], unsaved: ['Có thay đổi chưa lưu', 'Unsaved changes'],
    warnClose: ['Đóng tab này sẽ xóa bản tự lưu. Bạn có muốn lưu thay đổi vào tệp .jun trước khi đóng?', 'Closing this tab removes its recovery copy. Save your changes to a .jun file first?'],
    aiHint: ['AI dùng dữ liệu PDF tương thích. Chỉ nhập trang đầu.', 'AI requires PDF compatibility. Only the first page is imported.'],
}
export type Key = keyof typeof messages
export const shortcuts = {
    brush: 'B', erase: 'E', restore: 'R', wand: 'W', regionBrush: 'Q',
    select: 'V', nodes: 'A', pen: 'P', pencil: 'N', rect: 'M', ellipse: 'L', line: '\\',
    polygon: 'Y', star: 'S', text: 'T', pipette: 'I', hand: 'H', zoom: 'Z',
}
export type Tool = keyof typeof shortcuts
export const isMaskTool = (tool: Tool) => ['wand', 'regionBrush', 'erase', 'restore'].includes(tool)
export type Axis = 'x' | 'y' | 'width' | 'height' | 'angle'
export type RegionMode = 'replace' | 'add' | 'subtract'
export type Row = { parentId?: string; name?: string; type: Key; visible: boolean; locked: boolean; index: number; active: boolean; color: string; masked: boolean }
export const units = { px: 1, mm: 96 / 25.4, cm: 96 / 2.54, in: 96, pt: 96 / 72 }
export const useUI = defineStore('editor', () => {
    const vi = ref(localStorage.getItem('jun-lang') !== 'en')
    function t(key: Key) { return messages[key][vi.value ? 0 : 1] }
    const board = ref<Board>({ name: '', width: 1, height: 1 })
    const tool = ref<Tool>('select')
    const brush = ref<BrushSettings>({ preset: 'round', color: '#2463eb', size: 24, smoothing: 40, opacity: 100 })
    const wand = ref<{ attr: Attribute; tolerance: number; mode: 'auto' | 'region' | 'byObject'; contiguous: boolean }>({
        attr: 'fill', tolerance: 0, mode: 'auto', contiguous: true,
    })
    const region = shallowRef<MaskRegion & { count: number }>()
    const regionMode = ref<RegionMode>('add')
    const selecting = ref(false)
    const space = ref(false)
    const layers = ref<Row[]>([])
    const activeLayer = ref('')
    const selected = ref(0)
    const type = ref<Key>('board')
    const byRegion = computed(() => wand.value.mode === 'region' || (wand.value.mode === 'auto' &&
        (type.value === 'image' || (type.value === 'group' && selected.value === 1) ||
            (!selected.value && layers.value.some(l => l.type === 'image' || l.type === 'group')))))
    const maxTolerance = computed(() => byRegion.value || ['fill', 'stroke'].includes(wand.value.attr) ? 255 : 100)
    watch(maxTolerance, max => { wand.value.tolerance = Math.min(max, wand.value.tolerance) })
    const status = ref<Key>('saving')
    const modal = ref<'new' | 'help' | 'pdf' | 'close' | null>(null)
    const tabs = ref<TabInfo[]>([])
    const activeId = ref('')
    const closing = ref<TabInfo | null>(null)
    const unit = ref<keyof typeof units>('px')
    const style = ref({ fill: '#2463eb', stroke: '', thickness: 1, opacity: 100, family: 'Arial', size: 48 })
    const box = ref({ x: 0, y: 0, width: 0, height: 0, angle: 0 })
    const viewport = ref({ x: 0, y: 0, zoom: 1 })
    const cursor = ref({ x: 0, y: 0 })
    // The old jun-theme value was written even without a user selection.
    const dark = ref(localStorage.getItem('jun-theme-choice') !== 'light')
    watch(dark, enabled => localStorage.setItem('jun-theme-choice', enabled ? 'dark' : 'light'))
    const panel = ref(innerWidth > 760)
    const grid = ref(false)
    const snapping = ref(localStorage.getItem('jun-snapping') !== 'off')
    const guides = ref<Guide[]>([])
    const rulers = ref(true)
    const ratio = ref(false)
    const busy = ref(true)
    const undo = ref(false)
    const redo = ref(false)
    const clipboard = ref(false)
    const panning = ref(false)
    return { vi, t, board, tool, brush, wand, region, regionMode, selecting, byRegion, maxTolerance, space, layers, activeLayer, selected, type, status, modal, tabs, activeId, closing, unit, style, box, viewport,
        cursor, dark, panel, grid, snapping, guides, rulers, ratio, busy, undo, redo, clipboard, panning }
})
export type UI = ReturnType<typeof useUI>
