# MathLuma

Website học Toán tích hợp tiếng Anh dành cho học sinh lớp 5. Hai lộ trình Fractions và Speed, Distance and Time gồm sáu hoạt động Discover, Solve và Explain.

## Chạy trên máy

Cần Node.js 22 LTS trở lên. Trong thư mục dự án, chạy:

~~~sh
npm ci
npm run dev
~~~

Mở địa chỉ Vite in ra, thường là http://localhost:5173. Chọn **Dùng tài khoản demo**, sau đó chọn **Đăng nhập**. Tài khoản demo là chế độ dùng thử trong trình duyệt. Dùng các lệnh sau trước khi đóng gói:

~~~sh
python validate_mathluma_content.py
npm test
npm run build
npm run preview
~~~

Bản build tĩnh nằm ở dist. Hosting cần đưa các đường dẫn ứng dụng về index.html. Cấu hình Vercel đã dùng SPA rewrite.

## GitHub Pages

Trong Settings → Pages, chọn GitHub Actions làm nguồn xuất bản. Workflow Publish MathLuma to GitHub Pages chạy khi có thay đổi trên main, kiểm thử rồi xuất bản thư mục dist. Workflow lấy đường dẫn gốc từ cấu hình Pages và dùng định tuyến hash để trang đăng nhập, trang học và tiến trình vẫn mở được sau khi tải lại.

Trang MathLuma nằm tại https://namnguyen2107n.github.io/Math-Luma/. Để dùng tài khoản thật trên Pages, cấu hình VITE_SUPABASE_URL, VITE_SUPABASE_PUBLIC_KEY và tùy chọn VITE_REMOTE_PERSISTENCE trong Variables của repo rồi chạy lại workflow.

## Dữ liệu

- MathLuma_Content_Database_v1.0.0.json là nguồn nội dung duy nhất. src/content.ts xác thực kiểu và liên kết khi tải.
- Local Demo lưu phiên, tiến trình, đáp án chuẩn hóa và sự kiện vào bộ nhớ trình duyệt. Các thay đổi nội dung mới có namespace phiên bản riêng.
- Bài Explain giữ văn bản trong workspace để xem lại ở lần mở hiện tại. Bản ghi lâu dài chứa độ dài, ngôn ngữ đã chọn và mã tham chiếu.
- Audio dùng Speech Synthesis khi trình duyệt có hỗ trợ. Nghĩa và định nghĩa luôn có thể đọc trong popup.
- Điền URL và khóa public từ dự án Supabase vào tệp môi trường dựa trên .env.example để bật đăng nhập email/mật khẩu. Tạo và xác nhận tài khoản bên Supabase trước khi giao cho người học.
- Nếu cần đồng bộ tiến trình, áp dụng các migration trong supabase/migrations theo thứ tự rồi bật VITE_REMOTE_PERSISTENCE. Mỗi tài khoản có phiên lưu riêng và RLS kiểm tra quyền sở hữu. Máy chủ chỉ chấp nhận tài khoản đã đăng ký. Vite nhúng biến VITE_* vào bản build, vì vậy chỉ dùng khóa public.
- Bản nháp nội dung cần duyệt Toán, tiếng Anh và sư phạm trước khi đưa vào lớp học. Chế độ nghiên cứu với người học thật cần có quy trình đồng thuận và lưu giữ dữ liệu đã thống nhất.


## Mô hình 3D trên trang chủ

Three.js dựng hình phân số và xe bằng WebGL 2. Di chuột trên desktop, kéo ngang trên màn hình cảm ứng, hoặc dùng phím mũi tên. Phím Home đặt lại góc nhìn. Khi WebGL 2 không khả dụng, trang chủ dùng hình SVG. Chế độ giảm chuyển động tắt xoay tự động.
