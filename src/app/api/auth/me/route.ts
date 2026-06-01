import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    return NextResponse.json({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      roles: user.roles,
      activeRole: user.activeRole,
    });
  } catch (error) {
    console.error('API Me Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
