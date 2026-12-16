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
4. Dùng **Ctrl + S** để lưu một bản .jun có thể sửa tiếp. Chọn **Xuất** để lấy SVG hoặc PNG theo màu nền đã chọn. Hình nằm ngoài bảng vẽ có thể bị cắt khi hiển thị tệp xuất. Lớp ẩn chỉ được giữ trong .jun.

## Lớp và màu nền

Nhấn **+** trong bảng **Lớp** để tạo lớp trống. Nếu tài liệu đã có hình và chưa chia lớp, Jun đưa các hình cũ vào **Lớp 1** và chọn **Lớp 2** để vẽ tiếp. Nhấp tên lớp để chọn nơi vẽ, nhấp đúp để đổi tên. Chọn tên lớp rồi dùng mũi tên để đổi thứ tự hoặc thùng rác để xóa cả lớp. Khi một hình đang được chọn, các nút này chỉ tác động đến hình đó.

Chọn **Màu nền** khi tạo bảng vẽ hoặc nhấn **V** rồi **Esc** để chỉnh nền trong **Thuộc tính → Bảng vẽ**. Nhấp ô màu, nhập mã HEX hoặc chọn ô caro để xuất nền trong suốt. Bảng vẽ mới mặc định có nền trắng. Tài liệu cũ chưa đặt màu nền vẫn hiển thị nền trắng và xuất nền trong suốt.

## Thanh công cụ nhanh

Khi cửa sổ đủ rộng, phần giữa thanh trên hiển thị các thao tác theo công cụ hiện tại. Chọn một hình để chỉnh **W**, **H** và khóa tỷ lệ. Mặc định hai chiều độc lập. Kéo một góc để thay đổi cả hai chiều hoặc kéo cạnh để đổi một chiều. Khi khóa tỷ lệ, kéo cạnh, kéo góc và nhập kích thước đều giữ tỷ lệ hiện tại. Khi đang mở khóa, giữ **Shift** trong lúc kéo góc để tạm giữ tỷ lệ.

Sau khi vẽ một hình hoặc kết thúc đường bút, công cụ vẫn hoạt động để vẽ tiếp. Bấm mũi tên hoặc nhấn **V** để quay về chế độ chọn. **Esc** hủy nét đang vẽ hoặc bỏ chọn.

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

## Chọn vùng để tạo mặt nạ

1. Chọn lớp cần sửa. Dùng **W** để nhấp lần lượt vào các vùng màu hoặc **Q** để tô nhiều vùng rời nhau. Mặc định **Thêm** giữ các vùng đã chọn trên cùng một lớp, kể cả khi đổi giữa hai công cụ. Đường viền nét đứt đánh dấu từng vùng.
2. Trong **Thuộc tính**, dùng **Bớt** để loại một phần khỏi vùng chọn hoặc **Chọn mới** để thay toàn bộ vùng chọn ở lần nhấp hoặc nét cọ tiếp theo. Giữ **Shift** để tạm thêm, **Alt** (Option trên macOS) để tạm bớt.
3. Bấm **Xóa vùng** hoặc **Delete** để ẩn tất cả các vùng đã chọn trong một bước. Bấm **Khôi phục vùng** để hiện lại. Có thể chuyển sang **E** hoặc **R** để quét từng phần trong đường viền. Đũa thần lấy màu từ nội dung gốc của lớp nên có thể chọn lại phần đã ẩn.
4. Nhấn **Esc** hoặc **Ctrl + D** để bỏ đường viền. Vùng đã xóa vẫn nằm trong mặt nạ của lớp. Chuyển sang lớp khác cũng kết thúc vùng chọn hiện tại.

Ở chế độ **Tự động**, đũa thần chọn vùng màu trên ảnh hoặc nhóm và chọn các hình vector tương tự trên các lớp đơn. Đổi sang **Vùng màu** để chọn bên trong một lớp vector. Bật **Vùng liền kề** để chỉ chọn phần màu nối liền điểm nhấp. Khi tắt, các mảng cùng màu trên lớp cũng được chọn. Tăng **Sai lệch** để lấy thêm các sắc độ gần nhau. Với lớp lớn, Jun lấy mẫu tối đa khoảng 4 triệu điểm, tối đa 4.096 điểm mỗi chiều, nên viền chọn có thể mất chi tiết nhỏ. Hình gốc giữ nguyên độ phân giải.

Ở chế độ **Theo đối tượng**, có thể so sánh màu tô, màu viền, độ dày viền hoặc độ đục. Khi chọn cả đối tượng, phím **Delete** sẽ xóa đối tượng đó.

## Nhập AI và PDF

Trong Illustrator, bật [Create PDF Compatible File](https://helpx.adobe.com/illustrator/desktop/save-and-export/export-files-to-different-formats/save-artwork-in-illustrator-ai-format.html) khi lưu AI. Jun đọc trang PDF đầu tiên. Các đường vẽ cơ bản, đường Bézier, màu tô và viền có thể chỉnh riêng. Bấm **A** và chọn đường để kéo điểm neo. Nếu có nội dung phức tạp, ứng dụng cho chọn lấy các đường hỗ trợ hoặc giữ trang thành một ảnh.

Chưa đọc cấu trúc riêng của Illustrator, AI cũ dạng PostScript hoặc AI thiếu phần PDF. Chưa bảo toàn lớp gốc, chữ, ảnh nhúng, clipping mask, màu in và hiệu ứng trong chế độ vector PDF. Nếu cần giữ chữ dạng hình, có thể chuyển chữ thành outline trên bản sao trước khi xuất. Không ghi tệp AI.

Các định dạng nhập khác gồm SVG cơ bản, PNG, JPG, WebP và dự án Jun dạng JSON. Trình nhập SVG loại bỏ mã thực thi và tham chiếu ảnh ngoài. Nhóm SVG được tách thành các hình. Tài liệu có một bảng vẽ. Khả năng mở tệp lớn và xuất PNG phụ thuộc vào bộ nhớ thiết bị và kích thước canvas mà trình duyệt hoặc WebView hỗ trợ.

## Phím tắt

| Phím | Thao tác |
| --- | --- |
| V, A | Chọn, chỉnh điểm trên đường |
| M, L, Y, S | Chữ nhật, elip, đa giác, sao |
| P, N, T | Bút nối điểm, bút chì, chữ |
| B, E, R, W, Q | Cọ vẽ, cọ xóa, cọ khôi phục, đũa thần, cọ chọn vùng |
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
