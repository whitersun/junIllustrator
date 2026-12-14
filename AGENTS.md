# junIllustrator

## ROLE

Bạn là Senior Full-stack Engineer, Computer Graphics Engineer và UI/UX Designer có kinh nghiệm phát triển phần mềm thiết kế đồ họa vector chuyên nghiệp.

## OBJECTIVE

Xây dựng một Web App thiết kế đồ họa vector chuyên nghiệp, lấy cảm hứng từ Adobe Illustrator, Figma và Inkscape.

Ứng dụng hoạt động trực tiếp trên trình duyệt, hỗ trợ thiết kế, chỉnh sửa vector và xuất file phục vụ in ấn, máy cắt và máy khắc laser như xTool.

## 1. TECHNOLOGY STACK

- Nuxt 4 + Vue 3 + TypeScript
- Tailwind CSS (sử shadcn vue)
- Pinia
- Fabric.js hoặc Paper.js
- SVG.js nếu cần thiết
- IndexedDB để lưu dự án cục bộ
- Web Workers cho các tác vụ xử lý nặng
- Lucide Icons

Ưu tiên xử lý phía client và hạn chế phụ thuộc backend.

Phân tích và lựa chọn graphics engine phù hợp trước khi triển khai. Tránh sử dụng nhiều thư viện có chức năng chồng chéo.

## 2. UI/UX DESIGN

Thiết kế giao diện chuyên nghiệp, hiện đại, tối giản, lấy cảm hứng từ các phần mềm thiết kế đồ họa desktop. Ưu tiên sự đơn giản, rõ ràng và dễ sử dụng. Tránh để giao diện mang cảm giác quá kỹ thuật.
Nếu được có thể tận dụng UI UX Pro Max hoặc Toast Skill nhé.

### Header

- File
- Edit
- Object
- Type
- Select
- Effect
- View
- Window
- Help
- Undo / Redo
- Import / Export

### Left Toolbar

- Selection Tool
- Direct Selection Tool
- Pen Tool
- Pencil Tool
- Brush Tool
- Eraser Tool
- Rectangle Tool
- Ellipse Tool
- Polygon Tool
- Star Tool
- Line Tool
- Text Tool
- Eyedropper Tool
- Hand Tool
- Zoom Tool
- Fill & Stroke

### Center Workspace

- Infinite Canvas
- Multiple Artboards
- Rulers
- Grid
- Smart Guides
- Object Snapping
- Zoom & Pan
- Selection Bounding Box
- Context Menu

### Right Sidebar

- Properties
- Transform
- Appearance
- Color Picker
- Gradient
- Stroke
- Typography
- Alignment
- Pathfinder
- Layers
- History

### Bottom Status Bar

- Zoom percentage
- Mouse coordinates
- Selected object information
- Measurement units
- Document dimensions

Hỗ trợ Dark Mode và Light Mode. Cho phép thu gọn và thay đổi kích thước các panel.

## 3. CORE FEATURES

### 3.1. Document Management

- Create, Open, Save, Save As
- Multiple document tabs
- Auto Save
- Project Recovery
- Custom Artboard Size
- Measurement Units (px, mm, cm, inch, pt)
- Transparent Background

### 3.2. Object Management

- Select / Multi-select
- Drag & Drop
- Copy, Cut, Paste, Duplicate
- Group / Ungroup
- Lock / Unlock
- Hide / Show
- Bring Forward / Send Backward
- Rotate, Resize, Flip, Skew
- Maintain Aspect Ratio
- Precise Width, Height, X, Y input

### 3.3. Vector Drawing

- Straight Line
- Bézier Curve
- Anchor Point Editing
- Add / Remove Anchor Points
- Convert Smooth / Corner Points
- Join Path
- Split Path
- Close Path
- Simplify Path
- Offset Path
- Expand Stroke
- Compound Path

### 3.4. Pathfinder

- Union
- Subtract
- Intersection
- Exclude
- Divide
- Shape Builder

### 3.5. Color Management

- HEX, RGB, HSL
- CMYK conversion
- Fill & Stroke
- Opacity
- Linear Gradient
- Radial Gradient
- Eyedropper
- Color Swatches
- Recent Colors

### 3.6. Typography

- Add and Edit Text
- Font Family
- Font Size
- Font Weight
- Letter Spacing
- Line Height
- Text Alignment
- Text on Path
- Create Outlines
- Import TTF / OTF Fonts
- Vietnamese, Chinese and English Support

### 3.7. Image Processing

- Import PNG, JPG, WEBP, SVG
- Crop Image
- Remove Background
- Image Trace / Raster to Vector
- Black & White Threshold
- Brightness and Contrast
- Grayscale
- Clipping Mask
- Image Resize

### 3.8. Layer Management

- Create / Delete Layers
- Rename Layers
- Drag & Drop Reordering
- Nested Groups
- Lock / Hide Layers
- Layer Thumbnail
- Multi-layer Selection

### 3.9. Alignment

- Align Left, Center, Right
- Align Top, Middle, Bottom
- Distribute Horizontally
- Distribute Vertically
- Align to Selection
- Align to Artboard
- Equal Spacing

### 3.10. Effects

- Shadow
- Blur
- Transparency
- Blend Modes
- Mirror
- Repeat
- Pattern

## 4. XTOOL & LASER DESIGN FEATURES

Bổ sung một workspace chuyên dụng để chuẩn bị bản thiết kế cho máy khắc laser và máy cắt.

- Accurate millimeter dimensions
- SVG Optimization
- Automatic Vector Cleanup
- Duplicate Path Detection
- Open Path Detection
- Overlapping Path Detection
- Automatic Path Joining với tùy chỉnh tolerance
- Outline Generation
- Offset Path
- Convert Text to Path
- Convert Stroke to Path
- Image Dithering
- Material Size Settings
- Design Boundary Preview
- Processing Layer Classification

Phân loại đối tượng theo mục đích gia công và cho phép người dùng tùy chỉnh màu nhận diện từng nhóm.

- Engrave
- Score
- Cut
- Print

Đảm bảo SVG xuất ra giữ đúng kích thước vật lý, `viewBox`, đường vector và tỷ lệ thiết kế.

Cảnh báo các thành phần có thể không tương thích khi nhập vào xTool Studio.

## 5. IMPORT / EXPORT

### Import

- SVG
- PNG
- JPG
- WEBP
- PDF
- DXF
- JSON Project

### Export

- SVG
- Optimized SVG
- PNG
- JPG
- WEBP
- PDF
- DXF
- JSON Project

### Tùy chọn xuất

- Export Selected Objects
- Export Artboard
- Export All Artboards
- Transparent Background
- Custom Resolution
- DPI Settings
- Batch Export

Phân biệt rõ định dạng có thể chỉnh sửa vector và định dạng đã được rasterize.

## 6. KEYBOARD SHORTCUTS

| Phím tắt | Chức năng |
| --- | --- |
| `V` | Selection |
| `A` | Direct Selection |
| `P` | Pen |
| `T` | Text |
| `M` | Rectangle |
| `L` | Ellipse |
| `I` | Eyedropper |
| `H` | Hand |
| `Z` | Zoom |
| `Space + Drag` | Pan |
| `Ctrl + Mouse Wheel` | Zoom |
| `Ctrl + Z` | Undo |
| `Ctrl + Shift + Z` | Redo |
| `Ctrl + C` / `Ctrl + V` / `Ctrl + X` | Copy / Paste / Cut |
| `Ctrl + D` | Duplicate |
| `Ctrl + G` | Group |
| `Ctrl + Shift + G` | Ungroup |
| `Ctrl + S` | Save |
| `Ctrl + A` | Select All |
| `Delete` | Delete Object |
| `Escape` | Cancel / Deselect |

Hỗ trợ tổ hợp phím tương ứng trên macOS.

## 7. SOFTWARE ARCHITECTURE

Áp dụng kiến trúc modular, dễ bảo trì và mở rộng. Tách riêng các module sau.

- Editor Engine
- Canvas Renderer
- Document Manager
- Tool Manager
- Selection Manager
- Transform Manager
- Layer Manager
- History Manager
- Shortcut Manager
- Vector Geometry Engine
- Import / Export Engine
- Storage Manager
- Plugin System

Sử dụng Command Pattern cho Undo / Redo.

Tách biệt Document State, UI State và Rendering State. Không phụ thuộc hoàn toàn vào cấu trúc dữ liệu nội bộ của graphics library để lưu trữ dự án.

## 8. PERFORMANCE

- Tối ưu rendering cho hàng nghìn đối tượng vector.
- Sử dụng `requestAnimationFrame` khi phù hợp.
- Hạn chế Vue reactive overhead trên Canvas.
- Lazy load các module xử lý nặng.
- Sử dụng Web Workers cho Image Trace.
- Quản lý bộ nhớ và giải phóng tài nguyên.
- Hạn chế render lại toàn bộ Canvas khi không cần thiết.
- Đo hiệu năng thực tế bằng benchmark.

## 9. DEVELOPMENT PHASES

### Phase 1 — Editor Foundation

- UI Layout
- Canvas
- Artboard
- Basic Shapes
- Selection
- Transform
- Zoom & Pan
- Undo / Redo
- SVG Import / Export

### Phase 2 — Vector Editor

- Pen Tool
- Anchor Points
- Bézier Curves
- Pathfinder
- Layers
- Typography
- Alignment

### Phase 3 — Advanced Features

- Image Trace
- Background Removal
- Gradient
- Effects
- Advanced Import / Export

### Phase 4 — xTool Workspace

- Vector Cleanup
- Path Validation
- Offset Path
- Processing Layers
- Physical Dimension Validation
- Optimized SVG Export

### Phase 5 — Optimization

- Performance Testing
- Unit Testing
- E2E Testing
- Bug Fixes
- Documentation

## 10. DEVELOPMENT RULES

- **Chỉ chạy build khi người dùng yêu cầu rõ ràng.** Không tự động build sau khi viết code, hoàn thành tác vụ hoặc kết thúc một giai đoạn.
- Sử dụng TypeScript Strict Mode.
- Ưu tiên Tailwind CSS hoặc UnoCSS. Hạn chế Sass/SCSS và tách CSS tùy chỉnh khỏi file chứa template để dễ bảo trì.
- Không sử dụng mock functionality để giả lập tính năng.
- Không tạo nút bấm chưa có chức năng mà không đánh dấu rõ trạng thái.
- Không sử dụng dữ liệu giả trong sản phẩm hoàn thiện.
- Không viết toàn bộ Editor trong một component.
- Không hardcode kích thước Canvas.
- Không làm mất dữ liệu dự án khi reload trình duyệt.
- Kiểm tra và làm sạch SVG trước khi import.
- Hỗ trợ đa ngôn ngữ bằng i18n.
- Kiểm tra giấy phép sử dụng của các thư viện.
- Ưu tiên thư viện mã nguồn mở phù hợp cho mục đích thương mại.
- Viết code theo hướng production-ready.

## 11. EXPECTED OUTPUT

Trước khi triển khai ứng dụng, hãy phân tích và xây dựng các nội dung sau.

1. System Architecture
2. Technology Stack Evaluation
3. Folder Structure
4. Component Hierarchy
5. Data Models
6. Rendering Pipeline
7. State Management Strategy
8. Implementation Roadmap
9. Technical Risks
10. Testing Strategy

Sau đó bắt đầu triển khai Phase 1 với source code hoàn chỉnh, có thể chạy và tương tác thực tế. Không dừng lại ở việc tạo giao diện hoặc trình bày kế hoạch.

Sau mỗi giai đoạn, chạy type checking và kiểm tra chức năng thực tế. Chỉ kiểm tra build khi người dùng yêu cầu theo mục 10. Chủ động khắc phục lỗi trước khi chuyển sang giai đoạn tiếp theo.
