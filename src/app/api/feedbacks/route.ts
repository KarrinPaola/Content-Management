import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const isAuthorized = user.roles.split(',').some(r => ['content_creator', 'content_manager'].includes(r));
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Không có quyền gửi yêu cầu sửa lỗi.' }, { status: 403 });
    }

    const { videoId, branch, comment } = await request.json();

    if (!videoId || !branch || !comment) {
      return NextResponse.json({ error: 'Vui lòng cung cấp đầy đủ thông tin.' }, { status: 400 });
    }

    const parsedVideoId = parseInt(videoId);

    // Tìm video và xác định nền tảng
    let video: any = null;
    let platform = '';

    video = await prisma.youtubeVideo.findUnique({
      where: { id: parsedVideoId },
    });
    if (video) {
      platform = 'youtube';
    } else {
      video = await prisma.tiktokVideo.findUnique({
        where: { id: parsedVideoId },
      });
      if (video) {
        platform = 'tiktok';
      }
    }

    if (!video) {
      return NextResponse.json({ error: 'Video không tồn tại.' }, { status: 404 });
    }

    if (platform === 'tiktok') {
      if (branch === 'thumbnail') {
        return NextResponse.json({ error: 'TikTok không hỗ trợ nhánh sửa lỗi Thumbnail.' }, { status: 400 });
      }

      // 1. Tạo TiktokFeedback
      const feedback = await prisma.tiktokFeedback.create({
        data: {
          videoId: video.id,
          branch,
          comment,
          createdById: user.id,
        },
      });

      // 2. Chuyển trạng thái video sang 'feedback'
      await prisma.tiktokVideo.update({
        where: { id: video.id },
        data: { status: 'feedback' },
      });

      // 3. Xác định người nhận thông báo
      let targetUserId: number | null = null;
      if (branch === 'video') {
        targetUserId = video.assignedEditorId;
      } else if (branch === 'title') {
        targetUserId = video.creatorId;
      }

      if (targetUserId) {
        await prisma.notification.create({
          data: {
            userId: targetUserId,
            tiktokVideoId: video.id,
            message: `[Yêu cầu sửa lỗi TikTok] ${user.fullName} yêu cầu sửa lỗi nhánh ${branch.toUpperCase()}: "${comment}"`,
          },
        });
      }

      // 4. Ghi log
      await prisma.tiktokHistoryLog.create({
        data: {
          videoId: video.id,
          userId: user.id,
          actionType: 'create_feedback',
          details: `${user.fullName} đã thêm feedback lỗi cho video TikTok nhánh ${branch.toUpperCase()}: "${comment}".`,
        },
      });

      return NextResponse.json({ success: true, feedback });
    } else {
      // YouTube
      const feedback = await prisma.youtubeFeedback.create({
        data: {
          videoId: video.id,
          branch,
          comment,
          createdById: user.id,
        },
      });

      await prisma.youtubeVideo.update({
        where: { id: video.id },
        data: { status: 'feedback' },
      });

      let targetUserId: number | null = null;
      if (branch === 'video') {
        targetUserId = video.assignedEditorId;
      } else if (branch === 'thumbnail') {
        targetUserId = video.designerId;
      } else if (branch === 'title') {
        targetUserId = video.creatorId;
      }

      if (targetUserId) {
        await prisma.notification.create({
          data: {
            userId: targetUserId,
            youtubeVideoId: video.id,
            message: `[Yêu cầu sửa lỗi YouTube] ${user.fullName} yêu cầu sửa lỗi nhánh ${branch.toUpperCase()}: "${comment}"`,
          },
        });
      }

      await prisma.youtubeHistoryLog.create({
        data: {
          videoId: video.id,
          userId: user.id,
          actionType: 'create_feedback',
          details: `${user.fullName} đã thêm feedback lỗi cho video YouTube nhánh ${branch.toUpperCase()}: "${comment}".`,
        },
      });

      return NextResponse.json({ success: true, feedback });
    }
  } catch (error) {
    console.error('API POST Feedback Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
