import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) {
      return NextResponse.json({ error: 'Không tìm thấy tệp tin.' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Đường dẫn lưu ảnh trong public/uploads
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    
    // Tạo thư mục nếu chưa tồn tại
    try {
      await mkdir(uploadDir, { recursive: true });
    } catch (e) {}

    // Đặt tên file độc nhất để tránh trùng ghi đè
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.]/g, '_');
    const uniqueFilename = `${Date.now()}_${cleanFileName}`;
    const filePath = join(uploadDir, uniqueFilename);
    
    await writeFile(filePath, buffer);
    const fileUrl = `/uploads/${uniqueFilename}`;

    return NextResponse.json({ success: true, url: fileUrl });
  } catch (error) {
    console.error('API Upload Error:', error);
    return NextResponse.json({ error: 'Lỗi server khi tải lên file.' }, { status: 500 });
  }
}
