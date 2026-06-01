import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const editors = await prisma.user.findMany({
      where: {
        roles: {
          contains: 'editor',
        },
      },
      select: {
        id: true,
        fullName: true,
        username: true,
      },
    });

    return NextResponse.json(editors);
  } catch (error) {
    console.error('API GET Editors Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
