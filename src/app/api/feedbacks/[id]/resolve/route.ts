import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { id } = await params;
    const feedbackId = parseInt(id);

    if (isNaN(feedbackId)) {
      return NextResponse.json({ error: 'ID feedback không hợp lệ.' }, { status: 400 });
    }

    const { resolved } = await request.json(); // boolean

    // Tìm feedback và xác định nền tảng
    let feedback: any = null;
    let platform = '';

    feedback = await prisma.youtubeFeedback.findUnique({
      where: { id: feedbackId },
      include: { video: true },
    });
    if (feedback) {
      platform = 'youtube';
    } else {
      feedback = await prisma.tiktokFeedback.findUnique({
        where: { id: feedbackId },
        include: { video: true },
      });
      if (feedback) {
        platform = 'tiktok';
      }
    }

    if (!feedback) {
      return NextResponse.json({ error: 'Feedback không tồn tại.' }, { status: 404 });
    }

    const activeRole = user.activeRole;

    // Phân quyền tương tác giải quyết lỗi
    if (activeRole === 'editor') {
      if (feedback.branch !== 'video' || feedback.video.assignedEditorId !== user.id) {
        return NextResponse.json({ error: 'Bạn chỉ có quyền hoàn thành sửa lỗi thuộc nhánh dựng phim được giao.' }, { status: 403 });
      }
    } else if (activeRole === 'designer') {
      if (platform === 'tiktok') {
        return NextResponse.json({ error: 'Designer không có quyền xử lý lỗi trên TikTok.' }, { status: 403 });
      }
      if (feedback.branch !== 'thumbnail' || feedback.video.designerId !== user.id) {
        return NextResponse.json({ error: 'Bạn chỉ có quyền hoàn thành sửa lỗi thuộc nhánh thiết kế Thumbnail được giao.' }, { status: 403 });
      }
    } else if (activeRole === 'content_creator') {
      if (feedback.video.creatorId !== user.id) {
        return NextResponse.json({ error: 'Bạn không có quyền thay đổi trạng thái phản hồi của video này.' }, { status: 403 });
      }
    } else if (activeRole !== 'content_manager') {
      return NextResponse.json({ error: 'Vai trò của bạn không được phép thay đổi phản hồi này.' }, { status: 403 });
    }

    let updatedFeedback: any = null;

    if (platform === 'tiktok') {
      // 1. Cập nhật TiktokFeedback
      updatedFeedback = await prisma.tiktokFeedback.update({
        where: { id: feedbackId },
        data: {
          isResolved: resolved,
          resolvedById: resolved ? user.id : null,
          resolvedAt: resolved ? new Date() : null,
        },
      });

      // 2. Tính toán lại trạng thái video TikTok
      const video = await prisma.tiktokVideo.findUnique({
        where: { id: feedback.videoId },
        include: { feedbacks: true },
      });

      if (video && video.status !== 'published') {
        const hasUnresolved = video.feedbacks.some((f: any) => !f.isResolved);
        const allDone = video.titleStatus === 'done' && video.videoStatus === 'done';

        let newStatus = video.status;
        if (hasUnresolved) {
          newStatus = 'feedback';
        } else if (allDone) {
          newStatus = 'ready_to_publish';
        } else {
          newStatus = 'in_progress';
        }

        await prisma.tiktokVideo.update({
          where: { id: video.id },
          data: { status: newStatus },
        });
      }

      // 3. Ghi log lịch sử
      await prisma.tiktokHistoryLog.create({
        data: {
          videoId: feedback.videoId,
          userId: user.id,
          actionType: resolved ? 'resolve_feedback' : 'unresolve_feedback',
          details: `${user.fullName} đã ${resolved ? 'đánh dấu đã sửa xong' : 'đánh dấu chưa sửa'} lỗi TikTok nhánh ${feedback.branch.toUpperCase()}: "${feedback.comment}".`,
        },
      });

      // 4. Gửi thông báo
      if (resolved && video) {
        const notifyUsers = [video.creatorId];
        const managers = await prisma.user.findMany({
          where: { roles: { contains: 'content_manager' } },
          select: { id: true },
        });
        managers.forEach(m => notifyUsers.push(m.id));
        const uniqueNotifyUsers = Array.from(new Set(notifyUsers)).filter(uid => uid !== user.id);

        for (const targetUserId of uniqueNotifyUsers) {
          await prisma.notification.create({
            data: {
              userId: targetUserId,
              tiktokVideoId: video.id,
              message: `[Đã sửa lỗi TikTok] ${user.fullName} báo đã sửa xong lỗi nhánh ${feedback.branch.toUpperCase()}: "${feedback.comment}". Vui lòng kiểm tra lại.`,
            },
          });
        }
      }
    } else {
      // YouTube
      updatedFeedback = await prisma.youtubeFeedback.update({
        where: { id: feedbackId },
        data: {
          isResolved: resolved,
          resolvedById: resolved ? user.id : null,
          resolvedAt: resolved ? new Date() : null,
        },
      });

      const video = await prisma.youtubeVideo.findUnique({
        where: { id: feedback.videoId },
        include: { feedbacks: true },
      });

      if (video && video.status !== 'published') {
        const hasUnresolved = video.feedbacks.some((f: any) => !f.isResolved);
        const allDone = video.titleStatus === 'done' && video.thumbnailStatus === 'done' && video.videoStatus === 'done';

        let newStatus = video.status;
        if (hasUnresolved) {
          newStatus = 'feedback';
        } else if (allDone) {
          newStatus = 'ready_to_publish';
        } else {
          newStatus = 'in_progress';
        }

        await prisma.youtubeVideo.update({
          where: { id: video.id },
          data: { status: newStatus },
        });
      }

      await prisma.youtubeHistoryLog.create({
        data: {
          videoId: feedback.videoId,
          userId: user.id,
          actionType: resolved ? 'resolve_feedback' : 'unresolve_feedback',
          details: `${user.fullName} đã ${resolved ? 'đánh dấu đã sửa xong' : 'đánh dấu chưa sửa'} lỗi YouTube nhánh ${feedback.branch.toUpperCase()}: "${feedback.comment}".`,
        },
      });

      if (resolved && video) {
        const notifyUsers = [video.creatorId];
        const managers = await prisma.user.findMany({
          where: { roles: { contains: 'content_manager' } },
          select: { id: true },
        });
        managers.forEach(m => notifyUsers.push(m.id));
        const uniqueNotifyUsers = Array.from(new Set(notifyUsers)).filter(uid => uid !== user.id);

        for (const targetUserId of uniqueNotifyUsers) {
          await prisma.notification.create({
            data: {
              userId: targetUserId,
              youtubeVideoId: video.id,
              message: `[Đã sửa lỗi YouTube] ${user.fullName} báo đã sửa xong lỗi nhánh ${feedback.branch.toUpperCase()}: "${feedback.comment}". Vui lòng kiểm tra lại.`,
            },
          });
        }
      }
    }

    return NextResponse.json({ success: true, feedback: updatedFeedback });
  } catch (error) {
    console.error('API Resolve Feedback Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
