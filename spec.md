# ĐẶC TẢ HỆ THỐNG: QUẢN LÝ QUY TRÌNH SẢN XUẤT VIDEO YOUTUBE

## 1. Công nghệ đề xuất
- Frontend: React (Next.js) + Tailwind CSS (để dễ hiển thị giao diện 2 tầng trực quan).
- Database: SQLite (đơn giản, dễ lưu trữ cấu trúc trạng thái của video).

## 2. Luồng Nghiệp Vụ (Workflow)
Một video (dự án) sẽ trải qua các bước sau:
1. [Khởi tạo] Content Creator tạo thẻ video mới -> Tiến hành khâu "Quay A-roll".
2. [Khai báo thông tin] Sau khi quay xong A-roll, Content chọn:
   - Option A: "Thẻ nhớ vật lý" -> Chọn Editor đang giữ thẻ (từ danh sách Editor).
   - Option B: "Quay ngoài studio" -> Điền link Google Drive chứa file raw và chọn Editor.
3. [Kích hoạt 3 nhánh song song]:
   - Nhánh 1 (Title - do Content làm): Điền tiêu đề -> [Done].
   - Nhánh 2 (Thumbnail - do Designer duy nhất làm): Content viết Brief -> Designer thiết kế -> Upload ảnh trực tiếp lên web -> [Done].
   - Nhánh 3 (Video - do Editor làm): Editor nhận việc -> Tiến hành dựng -> Đính kèm link YouTube Unlisted của bản dựng nháp -> [Done].
4. [Duyệt & Sửa lỗi - Feedback Mistake]:
   - Chỉ cần 1 trong 3 nhánh trên chuyển sang trạng thái [Done], Content hoặc Content Manager có quyền tạo Feedback dưới dạng bình luận lỗi.
   - Mỗi bình luận feedback có một ô checkbox tích "V". Editor/Designer sửa xong thì tích "V" để đánh dấu hoàn thành.
5. [Hoàn thiện]: Khi cả 3 nhánh đều [Done] và tất cả bình luận lỗi đều đã được tích sửa xong -> Mở khóa nút "Upload Video" cho Content Manager -> Trạng thái cuối: "Đã xuất bản".  

