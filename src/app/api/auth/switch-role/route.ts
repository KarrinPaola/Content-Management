import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Bạn cần đăng nhập để thực hiện hành động này.' },
        { status: 401 }
      );
    }

    const { role } = await request.json();
    if (!role) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp vai trò cần chuyển đổi.' },
        { status: 400 }
      );
    }

    const userRoles = user.roles.split(',');
    if (!userRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Bạn không có quyền chuyển đổi sang vai trò này.' },
        { status: 403 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { activeRole: role },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        fullName: updatedUser.fullName,
        roles: updatedUser.roles,
        activeRole: updatedUser.activeRole,
      },
    });
  } catch (error) {
    console.error('API Switch Role Error:', error);
    return NextResponse.json(
      { error: 'Đã xảy ra lỗi máy chủ khi chuyển đổi vai trò.' },
      { status: 500 }
    );
  }
}
