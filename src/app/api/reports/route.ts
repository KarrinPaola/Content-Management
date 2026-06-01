import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    if (user.activeRole !== 'content_manager') {
      return NextResponse.json({ error: 'Không có quyền truy cập báo cáo tính công.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const monthCycle = searchParams.get('monthCycle');

    if (!monthCycle) {
      return NextResponse.json({ error: 'Vui lòng cung cấp chu kỳ tháng.' }, { status: 400 });
    }

    // 1. Lấy tất cả nhân sự
    const users = await prisma.user.findMany({
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        username: true,
        fullName: true,
        roles: true,
      },
    });

    // 2. Lấy tất cả các video được XUẤT BẢN trong tháng được chọn
    const [year, month] = monthCycle.split('-').map(Number);
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    const youtubeVideos = await prisma.youtubeVideo.findMany({
      where: {
        status: 'published',
        publishedAt: {
          gte: startDate,
          lt: endDate,
        },
      },
    });

    const tiktokVideos = await prisma.tiktokVideo.findMany({
      where: {
        status: 'published',
        publishedAt: {
          gte: startDate,
          lt: endDate,
        },
      },
    });

    // 3. Tính công hoàn thành cho từng người dùng (Gộp cả Youtube & Tiktok)
    const reports = users.map((u) => {
      // Nhánh 1 (Title): tính cho Content Creator tạo video và nhánh đó Done
      const ytTitles = youtubeVideos.filter(
        (v) => v.creatorId === u.id && v.titleStatus === 'done'
      ).length;
      const ttTitles = tiktokVideos.filter(
        (v) => v.creatorId === u.id && v.titleStatus === 'done'
      ).length;
      const titlesCount = ytTitles + ttTitles;

      // Nhánh 2 (Thumbnail): tính cho Designer và nhánh đó Done (Chỉ có ở YouTube)
      const thumbnailsCount = youtubeVideos.filter(
        (v) => v.designerId === u.id && v.thumbnailStatus === 'done'
      ).length;

      // Nhánh 3 (Video): tính cho Editor dựng phim và nhánh đó Done
      const ytVideos = youtubeVideos.filter(
        (v) => v.assignedEditorId === u.id && v.videoStatus === 'done'
      ).length;
      const ttVideos = tiktokVideos.filter(
        (v) => v.assignedEditorId === u.id && v.videoStatus === 'done'
      ).length;
      const videosCount = ytVideos + ttVideos;

      // Nhánh 4 (Publish): tính cho Manager duyệt xuất bản video và video đã xuất bản
      const ytPublished = youtubeVideos.filter(
        (v) => v.managerId === u.id && v.status === 'published'
      ).length;
      const ttPublished = tiktokVideos.filter(
        (v) => v.managerId === u.id && v.status === 'published'
      ).length;
      const publishedCount = ytPublished + ttPublished;

      return {
        userId: u.id,
        fullName: u.fullName,
        username: u.username,
        roles: u.roles,
        titlesCount,
        thumbnailsCount,
        videosCount,
        publishedCount,
        totalPoints: titlesCount + thumbnailsCount + videosCount + publishedCount,
      };
    });

    return NextResponse.json(reports);
  } catch (error) {
    console.error('API GET Reports Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
