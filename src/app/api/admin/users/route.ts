import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.activeRole !== 'content_manager') {
      return NextResponse.json({ error: 'Không có quyền truy cập.' }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        username: true,
        fullName: true,
        roles: true,
        activeRole: true,
        createdAt: true,
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('API Admin GET Users Error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.activeRole !== 'content_manager') {
      return NextResponse.json({ error: 'Không có quyền truy cập.' }, { status: 403 });
    }

    const { username, password, fullName, roles } = await request.json();

    if (!username || !password || !fullName || !roles) {
      return NextResponse.json({ error: 'Vui lòng điền đầy đủ thông tin.' }, { status: 400 });
    }

    // Kiểm tra tên đăng nhập đã tồn tại chưa
    const existing = await prisma.user.findUnique({
      where: { username },
    });
    if (existing) {
      return NextResponse.json({ error: 'Tên đăng nhập đã tồn tại.' }, { status: 400 });
    }

    const rolesArr = roles.split(',').map((r: string) => r.trim()).filter(Boolean);
    if (rolesArr.length === 0) {
      return NextResponse.json({ error: 'Vui lòng chọn ít nhất một vai trò.' }, { status: 400 });
    }

    const newUser = await prisma.user.create({
      data: {
        username,
        password: hashPassword(password),
        fullName,
        roles: rolesArr.join(','),
        activeRole: rolesArr[0],
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        username: newUser.username,
        fullName: newUser.fullName,
        roles: newUser.roles,
        activeRole: newUser.activeRole,
      },
    });
  } catch (error) {
    console.error('API Admin POST Create User Error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ.' }, { status: 500 });
  }
}
