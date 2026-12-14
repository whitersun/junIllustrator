# Jun Illustrator

Ứng dụng chỉnh sửa vector cục bộ. Rust và Tauri 2 quản lý cửa sổ, hộp thoại tệp, lưu dự án và khôi phục phiên trên desktop. Nuxt 4, Vue 3, Pinia, Fabric.js và Tailwind CSS cung cấp giao diện và công cụ vẽ dùng chung cho desktop và web.

![Giao diện Jun Illustrator với tranh vector Bình minh Phú Sĩ](docs/editor.png)

## Chạy ứng dụng

Dùng Bun và Node.js 24 trở lên. Chạy `bun install` khi mới lấy mã nguồn. Trên Windows, bản desktop cần Rust stable, Microsoft C++ Build Tools và WebView2.

- `bun run dev` mở dev server tại [127.0.0.1:1420](http://127.0.0.1:1420/).
- `bun run tauri dev` chạy bản desktop và có biên dịch Rust. Lệnh tự khởi động dev server.

## Bắt đầu

Jun mặc định dùng giao diện tối. Bấm biểu tượng mặt trời hoặc mặt trăng ở góc dưới bên phải, hoặc mở menu **Xem** để đổi giao diện. Ứng dụng nhớ lựa chọn này trên thiết bị. Màu của bản vẽ và tệp xuất được giữ nguyên.

1. Chọn thuyền trong tranh mẫu. Kéo để di chuyển hoặc kéo tay nắm để thay đổi kích thước và xoay. Dùng **Ctrl + Shift + G** để sửa riêng từng chi tiết của nhóm.
2. Chọn **Tệp → Tạo mới** để bắt đầu với bảng vẽ trống. Chọn đơn vị trong bảng thuộc tính. Kích thước lưu theo px, quy ước 96 px mỗi inch.
3. Thả một hoặc nhiều tệp vào cửa sổ. Mỗi tệp mở trong một tab riêng. **Shift + thả** hoặc **Tệp → Chèn vào tài liệu** sẽ đặt các hình vào giữa bảng vẽ hiện tại và thu nhỏ nếu cần.
4. Dùng **Ctrl + S** để lưu một bản .jun có thể sửa tiếp. Chọn **Xuất** để lấy SVG hoặc PNG nền trong suốt. Hình nằm ngoài bảng vẽ có thể bị cắt khi hiển thị tệp xuất. Lớp ẩn chỉ được giữ trong .jun.

## Quản lý tab

Bấm tên tab ở hàng dưới thanh menu để chuyển tài liệu. Cuộn trên thanh tab hoặc bấm dấu mũi tên bên phải để tìm các tài liệu đang mở. Chấm xanh đánh dấu thay đổi chưa lưu ra tệp. Khi đóng tab đã chỉnh sửa, bạn có thể lưu bản .jun, hủy hoặc đóng không lưu.

Mỗi tab giữ vùng chọn, góc nhìn và lịch sử hoàn tác riêng trong phiên làm việc. Khi mở lại ứng dụng, Jun khôi phục nội dung các tab và tab đang xem. Lịch sử hoàn tác tối đa 50 thao tác mỗi tab và được đặt lại khi tải lại ứng dụng. Desktop lưu `tabs.json` và từng bản khôi phục .jun trong thư mục dữ liệu cục bộ. Trình duyệt dùng IndexedDB theo địa chỉ truy cập. Hai phiên độc lập.

## Bắt dính khi kéo

Kéo một hình, nhóm hoặc vùng chọn đến gần cạnh hay đường tâm của bảng vẽ hoặc hình khác. Trong phạm vi 6 px trên màn hình, hình tự căn theo từng trục và đường màu hồng cho biết mốc đang khớp. Lớp đã khóa vẫn làm mốc, lớp ẩn được bỏ qua.

Giữ **Alt** (Option trên macOS) để kéo tự do. Bật hoặc tắt bằng nút nam châm dưới cùng hoặc **Xem → Bắt dính**. Ứng dụng nhớ lựa chọn này sau khi mở lại.

## Cọ vẽ, xóa và khôi phục

Nhấn **B** và chọn một mẫu nét trong bảng **Thuộc tính**. Có sáu kiểu cọ gồm tròn, thư pháp, vuốt nhọn, lông cọ, rải hạt và họa tiết. Chỉnh màu, cỡ cọ, độ đục và độ mượt trước khi vẽ. Mỗi nét là một đường vector riêng. Dùng **V** để di chuyển hoặc **A** để chỉnh điểm neo.

Chọn một hoặc nhiều lớp trong bảng **Lớp**. Nhấn **E** và quét để ẩn vùng cần xóa. Nhấn **R** rồi quét lại vùng muốn hiện, hoặc bấm **Khôi phục toàn bộ** để bỏ mặt nạ của các lớp đang chọn. Nếu chưa chọn lớp, nhấp lên hình để bắt đầu. Với nhiều lớp chồng nhau, chọn tên lớp trước để sửa đúng lớp. Lớp ẩn và lớp khóa được bỏ qua.

Giữ **Alt** khi bắt đầu quét để đổi tạm giữa xóa và khôi phục. Nhấn **Esc** trong lúc kéo để hủy nét. Mỗi lần nhả chuột tạo một bước hoàn tác. Lưu **.jun** để giữ hình gốc và các nét mặt nạ cho lần sửa sau. PNG và SVG hiển thị kết quả, nhưng khi nhập lại SVG, Jun chưa đọc mặt nạ.

Nhấn **W** rồi nhấp lên hình để chọn các đối tượng tương tự. Trong **Thuộc tính**, chọn so sánh theo màu tô, màu viền, độ dày viền hoặc độ đục. Với màu đơn, ngưỡng sai lệch áp dụng riêng cho mỗi kênh RGB. Giữ **Shift** để thêm vào vùng chọn và **Alt** để bớt. Đũa thần chọn cả đối tượng. Để chọn theo màu bên trong một nhóm, hãy tách nhóm trước.

## Nhập AI và PDF

Trong Illustrator, bật [Create PDF Compatible File](https://helpx.adobe.com/illustrator/desktop/save-and-export/export-files-to-different-formats/save-artwork-in-illustrator-ai-format.html) khi lưu AI. Jun đọc trang PDF đầu tiên. Các đường vẽ cơ bản, đường Bézier, màu tô và viền có thể chỉnh riêng. Bấm **A** và chọn đường để kéo điểm neo. Nếu có nội dung phức tạp, ứng dụng cho chọn lấy các đường hỗ trợ hoặc giữ trang thành một ảnh.

Chưa đọc cấu trúc riêng của Illustrator, AI cũ dạng PostScript hoặc AI thiếu phần PDF. Chưa bảo toàn lớp gốc, chữ, ảnh nhúng, clipping mask, màu in và hiệu ứng trong chế độ vector PDF. Nếu cần giữ chữ dạng hình, có thể chuyển chữ thành outline trên bản sao trước khi xuất. Không ghi tệp AI.

Các định dạng nhập khác gồm SVG cơ bản, PNG, JPG, WebP và dự án Jun dạng JSON. Trình nhập SVG loại bỏ mã thực thi và tham chiếu ảnh ngoài. Nhóm SVG được tách thành các hình. Tài liệu có một bảng vẽ. Giới hạn tệp 64 MiB, mỗi chiều tối đa 32.000 px. PNG xuất tối đa 24 triệu điểm ảnh và 16.384 px mỗi chiều.

## Phím tắt

| Phím | Thao tác |
| --- | --- |
| V, A | Chọn, chỉnh điểm trên đường |
| M, L, Y, S | Chữ nhật, elip, đa giác, sao |
| P, N, T | Bút nối điểm, bút chì, chữ |
| B, E, R, W | Cọ vẽ, cọ xóa, cọ khôi phục, đũa thần |
| [ và ] | Giảm và tăng cỡ cọ |
| Enter, Esc | Kết thúc đường, hủy thao tác |
| H hoặc Space + kéo | Di chuyển góc nhìn |
| Cuộn chuột, Ctrl + 0 | Zoom tại con trỏ, vừa màn hình |
| Shift + chọn, Ctrl + A | Chọn nhiều, chọn tất cả |
| Ctrl + C / X / V / D | Sao chép, cắt, dán trong ứng dụng, nhân đôi |
| Ctrl + G / Ctrl + Shift + G | Nhóm, tách nhóm |
| Ctrl + Z / Ctrl + Shift + Z | Hoàn tác, làm lại |

Trên macOS dùng Cmd thay cho Ctrl. Một số tổ hợp phím do trình duyệt giữ lại, có thể dùng menu tương ứng.

## Kiểm tra

- `bun run typecheck` kiểm tra TypeScript và Vue không xuất mã.
- `bun run test` kiểm tra lịch sử, chuyển đổi tọa độ, màu và định dạng dự án.
- `bun run test:e2e` cần dev server đang chạy và Edge đã cài. Kiểm thử dùng hồ sơ trình duyệt tạm, SVG và luồng PDF tự tạo có đuôi .ai. Đặt biến môi trường `BROWSER=chrome` nếu dùng Google Chrome.
- `cargo fmt --manifest-path src-tauri/Cargo.toml --check` kiểm tra định dạng Rust.

Xem [kiến trúc](ARCHITECTURE.md) để biết cấu trúc ứng dụng và các giai đoạn tiếp theo.
