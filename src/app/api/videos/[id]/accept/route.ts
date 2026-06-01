import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.activeRole !== 'editor') {
      return NextResponse.json({ error: 'Chỉ Editor mới có quyền nhận dựng video.' }, { status: 403 });
    }

    const { id } = await params;
    const videoId = parseInt(id);

    if (isNaN(videoId)) {
      return NextResponse.json({ error: 'ID video không hợp lệ.' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    let platform = searchParams.get('platform');

    let video: any = null;

    if (platform === 'youtube') {
      video = await prisma.youtubeVideo.findUnique({
        where: { id: videoId },
      });
    } else if (platform === 'tiktok') {
      video = await prisma.tiktokVideo.findUnique({
        where: { id: videoId },
      });
    } else {
      // Auto-detect
      video = await prisma.youtubeVideo.findUnique({
        where: { id: videoId },
      });
      if (video) {
        platform = 'youtube';
      } else {
        video = await prisma.tiktokVideo.findUnique({
          where: { id: videoId },
        });
        if (video) {
          platform = 'tiktok';
        }
      }
    }

    if (!video) {
      return NextResponse.json({ error: 'Video không tồn tại.' }, { status: 404 });
    }

    if (video.assignedEditorId) {
      return NextResponse.json({ error: 'Video này đã có Editor nhận dựng.' }, { status: 400 });
    }

    if (platform === 'tiktok') {
      // Tiến hành nhận việc TikTok
      await prisma.tiktokVideo.update({
        where: { id: videoId },
        data: {
          assignedEditorId: user.id,
          status: 'in_progress',
        },
      });

      // Ghi log
      await prisma.tiktokHistoryLog.create({
        data: {
          videoId: video.id,
          userId: user.id,
          actionType: 'accept_video',
          details: `Editor ${user.fullName} (@${user.username}) đã nhận dự án dựng video TikTok này.`,
        },
      });

      // Tạo thông báo cho Creator
      await prisma.notification.create({
        data: {
          userId: video.creatorId,
          tiktokVideoId: video.id,
          message: `Editor ${user.fullName} đã nhận dựng video TikTok của bạn: "${video.titleText || 'Chưa đặt tên'}"`,
        },
      });
    } else {
      // YouTube
      await prisma.youtubeVideo.update({
        where: { id: videoId },
        data: {
          assignedEditorId: user.id,
          status: 'in_progress',
        },
      });

      // Ghi log
      await prisma.youtubeHistoryLog.create({
        data: {
          videoId: video.id,
          userId: user.id,
          actionType: 'accept_video',
          details: `Editor ${user.fullName} (@${user.username}) đã nhận dự án dựng video YouTube này.`,
        },
      });

      // Tạo thông báo cho Creator
      await prisma.notification.create({
        data: {
          userId: video.creatorId,
          youtubeVideoId: video.id,
          message: `Editor ${user.fullName} đã nhận dựng video YouTube của bạn: "${video.titleText || 'Chưa đặt tên'}"`,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('API Accept Video Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
