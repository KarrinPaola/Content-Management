import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete('auth_session');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('API Logout Error:', error);
    return NextResponse.json(
      { error: 'Đã xảy ra lỗi máy chủ trong quá trình đăng xuất.' },
      { status: 500 }
    );
  }
}
