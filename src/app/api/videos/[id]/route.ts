import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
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
        include: {
          creator: { select: { id: true, fullName: true, username: true } },
          editor: { select: { id: true, fullName: true, username: true } },
          designer: { select: { id: true, fullName: true, username: true } },
          feedbacks: {
            include: {
              creator: { select: { fullName: true } },
              resolver: { select: { fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
          },
          historyLogs: {
            include: {
              user: { select: { fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    } else if (platform === 'tiktok') {
      video = await prisma.tiktokVideo.findUnique({
        where: { id: videoId },
        include: {
          creator: { select: { id: true, fullName: true, username: true } },
          editor: { select: { id: true, fullName: true, username: true } },
          feedbacks: {
            include: {
              creator: { select: { fullName: true } },
              resolver: { select: { fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
          },
          historyLogs: {
            include: {
              user: { select: { fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    } else {
      // Auto-detect
      video = await prisma.youtubeVideo.findUnique({
        where: { id: videoId },
        include: {
          creator: { select: { id: true, fullName: true, username: true } },
          editor: { select: { id: true, fullName: true, username: true } },
          designer: { select: { id: true, fullName: true, username: true } },
          feedbacks: {
            include: {
              creator: { select: { fullName: true } },
              resolver: { select: { fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
          },
          historyLogs: {
            include: {
              user: { select: { fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
      if (video) {
        platform = 'youtube';
      } else {
        video = await prisma.tiktokVideo.findUnique({
          where: { id: videoId },
          include: {
            creator: { select: { id: true, fullName: true, username: true } },
            editor: { select: { id: true, fullName: true, username: true } },
            feedbacks: {
              include: {
                creator: { select: { fullName: true } },
                resolver: { select: { fullName: true } },
              },
              orderBy: { createdAt: 'desc' },
            },
            historyLogs: {
              include: {
                user: { select: { fullName: true } },
              },
              orderBy: { createdAt: 'desc' },
            },
          },
        });
        if (video) {
          platform = 'tiktok';
        }
      }
    }

    if (!video) {
      return NextResponse.json({ error: 'Video không tồn tại.' }, { status: 404 });
    }

    const activeRole = user.activeRole;

    // Phân quyền truy cập
    if (platform === 'tiktok') {
      if (activeRole === 'designer') {
        return NextResponse.json({ error: 'Designer không có quyền truy cập video TikTok.' }, { status: 403 });
      }
      if (activeRole === 'content_creator') {
        const channel = await prisma.tiktokChannel.findUnique({
          where: { slug: video.channelSlug }
        });
        if (channel && channel.creatorId !== null && channel.creatorId !== user.id) {
          return NextResponse.json({ error: 'Bạn không có quyền truy cập kênh này.' }, { status: 403 });
        }
      }
      if (activeRole === 'editor' && video.assignedEditorId !== user.id && video.assignedEditorId !== null) {
        return NextResponse.json({ error: 'Bạn không có quyền truy cập video này.' }, { status: 403 });
      }
    } else {
      if (activeRole === 'content_creator') {
        const channel = await prisma.youtubeChannel.findUnique({
          where: { slug: video.channelSlug }
        });
        if (channel && channel.creatorId !== null && channel.creatorId !== user.id) {
          return NextResponse.json({ error: 'Bạn không có quyền truy cập kênh này.' }, { status: 403 });
        }
      }
      if (activeRole === 'editor' && video.assignedEditorId !== user.id && video.assignedEditorId !== null) {
        return NextResponse.json({ error: 'Bạn không có quyền truy cập video này.' }, { status: 403 });
      }
      if (activeRole === 'designer' && video.designerId !== user.id && video.designerId !== null) {
        return NextResponse.json({ error: 'Bạn không có quyền truy cập video này.' }, { status: 403 });
      }
    }

    // Bảo mật: Ẩn logs đối với Editor / Designer
    if (activeRole !== 'content_creator' && activeRole !== 'content_manager') {
      (video as any).historyLogs = [];
    }

    // Bảo mật: Ẩn thông tin nhánh khác
    if (platform === 'tiktok') {
      if (activeRole === 'editor') {
        video.feedbacks = video.feedbacks.filter((f: any) => f.branch === 'video');
        video.titleStatus = 'todo';
      }
    } else {
      if (activeRole === 'editor') {
        video.feedbacks = video.feedbacks.filter((f: any) => f.branch === 'video');
        video.briefThumbnail = null;
        video.thumbnailUrl = null;
        video.thumbnailStatus = 'todo';
        video.titleStatus = 'todo';
      } else if (activeRole === 'designer') {
        video.feedbacks = video.feedbacks.filter((f: any) => f.branch === 'thumbnail');
        video.videoYoutubeLink = null;
        video.videoStatus = 'todo';
        video.titleStatus = 'todo';
      }
    }

    // Đính kèm platform để client nhận biết
    (video as any).platform = platform;

    return NextResponse.json(video);
  } catch (error) {
    console.error('API GET Video Detail Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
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
        include: { feedbacks: true },
      });
    } else if (platform === 'tiktok') {
      video = await prisma.tiktokVideo.findUnique({
        where: { id: videoId },
        include: { feedbacks: true },
      });
    } else {
      // Auto-detect
      video = await prisma.youtubeVideo.findUnique({
        where: { id: videoId },
        include: { feedbacks: true },
      });
      if (video) {
        platform = 'youtube';
      } else {
        video = await prisma.tiktokVideo.findUnique({
          where: { id: videoId },
          include: { feedbacks: true },
        });
        if (video) {
          platform = 'tiktok';
        }
      }
    }

    if (!video) {
      return NextResponse.json({ error: 'Video không tồn tại.' }, { status: 404 });
    }

    const body = await request.json();
    const {
      titleText,
      titleStatus,
      briefThumbnail,
      thumbnailUrl,
      thumbnailStatus,
      videoYoutubeLink,
      videoStatus,
      publishAction,
    } = body;

    if (video.status === 'published' && publishAction !== 'publish') {
      return NextResponse.json({ error: 'Không thể chỉnh sửa dự án đã xuất bản.' }, { status: 400 });
    }

    const activeRole = user.activeRole;

    // Phân quyền chỉnh sửa theo vai trò hoạt động
    if (platform === 'tiktok') {
      if (activeRole === 'designer') {
        return NextResponse.json({ error: 'Designer không có quyền chỉnh sửa dự án TikTok.' }, { status: 403 });
      }
      if (activeRole === 'editor') {
        if (titleText !== undefined || titleStatus !== undefined || publishAction !== undefined) {
          return NextResponse.json({ error: 'Editor chỉ được phép chỉnh sửa nhánh Video dựng.' }, { status: 403 });
        }
      } else if (activeRole === 'content_creator') {
        const channel = await prisma.tiktokChannel.findUnique({
          where: { slug: video.channelSlug }
        });
        if (channel && channel.creatorId !== null && channel.creatorId !== user.id) {
          return NextResponse.json({ error: 'Bạn không có quyền chỉnh sửa dự án thuộc kênh này.' }, { status: 403 });
        }
        if (videoYoutubeLink !== undefined || videoStatus !== undefined || publishAction !== undefined) {
          return NextResponse.json({ error: 'Content Creator chỉ được phép chỉnh sửa nhánh Tiêu đề.' }, { status: 403 });
        }
      }
    } else {
      if (activeRole === 'editor') {
        if (titleText !== undefined || titleStatus !== undefined || briefThumbnail !== undefined || thumbnailUrl !== undefined || thumbnailStatus !== undefined || publishAction !== undefined) {
          return NextResponse.json({ error: 'Editor chỉ được phép chỉnh sửa nhánh Video dựng.' }, { status: 403 });
        }
      } else if (activeRole === 'designer') {
        if (titleText !== undefined || titleStatus !== undefined || briefThumbnail !== undefined || videoYoutubeLink !== undefined || videoStatus !== undefined || publishAction !== undefined) {
          return NextResponse.json({ error: 'Designer chỉ được phép chỉnh sửa nhánh Thumbnail.' }, { status: 403 });
        }
      } else if (activeRole === 'content_creator') {
        const channel = await prisma.youtubeChannel.findUnique({
          where: { slug: video.channelSlug }
        });
        if (channel && channel.creatorId !== null && channel.creatorId !== user.id) {
          return NextResponse.json({ error: 'Bạn không có quyền chỉnh sửa dự án thuộc kênh này.' }, { status: 403 });
        }
        if (thumbnailUrl !== undefined || thumbnailStatus !== undefined || videoYoutubeLink !== undefined || videoStatus !== undefined || publishAction !== undefined) {
          return NextResponse.json({ error: 'Content Creator chỉ được phép chỉnh sửa nhánh Tiêu đề và Brief Thumbnail.' }, { status: 403 });
        }
      }
    }

    const updateData: any = {};
    const logDetails: string[] = [];

    // Nhánh 1: Title
    if (titleText !== undefined) {
      updateData.titleText = titleText || null;
      logDetails.push(`cập nhật Tiêu đề thành "${titleText || 'Trống'}"`);
    }
    if (titleStatus !== undefined) {
      updateData.titleStatus = titleStatus;
      updateData.titleCompletedAt = titleStatus === 'done' ? new Date() : null;
      logDetails.push(`đánh dấu nhánh Tiêu đề là ${titleStatus === 'done' ? '[Done]' : '[Chưa xong]'}`);
    }

    // Nhánh 2: Thumbnail (Chỉ áp dụng cho YouTube)
    if (platform === 'youtube') {
      if (briefThumbnail !== undefined) {
        if (video.briefThumbnail) {
          return NextResponse.json({ error: 'Brief thumbnail đã được thiết lập và không thể thay đổi.' }, { status: 400 });
        }
        updateData.briefThumbnail = briefThumbnail || null;
        logDetails.push(`cập nhật Brief Thumbnail`);
      }
      if (thumbnailUrl !== undefined) {
        updateData.thumbnailUrl = thumbnailUrl || null;
        logDetails.push(`tải lên ảnh Thumbnail`);
      }
      if (thumbnailStatus !== undefined) {
        updateData.thumbnailStatus = thumbnailStatus;
        updateData.thumbnailCompletedAt = thumbnailStatus === 'done' ? new Date() : null;
        logDetails.push(`đánh dấu nhánh Thumbnail là ${thumbnailStatus === 'done' ? '[Done]' : '[Chưa xong]'}`);
      }
    }

    // Nhánh 3: Video
    if (videoYoutubeLink !== undefined) {
      updateData.videoYoutubeLink = videoYoutubeLink || null;
      logDetails.push(`đính kèm link bản dựng nháp: ${videoYoutubeLink || 'Trống'}`);
    }
    if (videoStatus !== undefined) {
      updateData.videoStatus = videoStatus;
      updateData.videoCompletedAt = videoStatus === 'done' ? new Date() : null;
      logDetails.push(`đánh dấu nhánh Video dựng là ${videoStatus === 'done' ? '[Done]' : '[Chưa xong]'}`);
    }

    let newStatus = video.status;

    if (publishAction === 'publish') {
      if (user.activeRole !== 'content_manager') {
        return NextResponse.json({ error: 'Chỉ Content Manager mới được duyệt xuất bản.' }, { status: 403 });
      }
      const hasUnresolved = video.feedbacks.some((f: any) => !f.isResolved);
      
      if (platform === 'tiktok') {
        const allDone = (titleStatus !== undefined ? titleStatus : video.titleStatus) === 'done' && 
                        (videoStatus !== undefined ? videoStatus : video.videoStatus) === 'done';
        if (!allDone || hasUnresolved) {
          return NextResponse.json({ error: 'Chưa đủ điều kiện xuất bản (Tiêu đề và Video dựng phải Done và hết lỗi).' }, { status: 400 });
        }
      } else {
        const allDone = (titleStatus !== undefined ? titleStatus : video.titleStatus) === 'done' && 
                        (thumbnailStatus !== undefined ? thumbnailStatus : video.thumbnailStatus) === 'done' && 
                        (videoStatus !== undefined ? videoStatus : video.videoStatus) === 'done';
        if (!allDone || hasUnresolved) {
          return NextResponse.json({ error: 'Chưa đủ điều kiện xuất bản (3 nhánh phải Done và hết lỗi).' }, { status: 400 });
        }
      }

      updateData.status = 'published';
      updateData.managerId = user.id;
      updateData.publishedAt = new Date();
      newStatus = 'published';
      logDetails.push(`đã phê duyệt xuất bản (Trạng thái: Đã xuất bản)`);
    }

    // Tự động tính toán lại trạng thái nếu không phải hành động xuất bản và video chưa xuất bản
    if (publishAction !== 'publish' && video.status !== 'published') {
      const currentTitleStatus = titleStatus !== undefined ? titleStatus : video.titleStatus;
      const currentVideoStatus = videoStatus !== undefined ? videoStatus : video.videoStatus;
      const hasUnresolved = video.feedbacks.some((f: any) => !f.isResolved);

      if (platform === 'tiktok') {
        const allDone = currentTitleStatus === 'done' && currentVideoStatus === 'done';
        if (hasUnresolved) {
          newStatus = 'feedback';
        } else if (allDone) {
          newStatus = 'ready_to_publish';
        } else {
          newStatus = video.assignedEditorId ? 'in_progress' : 'info_pending';
        }
      } else {
        const currentThumbnailStatus = thumbnailStatus !== undefined ? thumbnailStatus : video.thumbnailStatus;
        const allDone = currentTitleStatus === 'done' && currentThumbnailStatus === 'done' && currentVideoStatus === 'done';
        if (hasUnresolved) {
          newStatus = 'feedback';
        } else if (allDone) {
          newStatus = 'ready_to_publish';
        } else {
          newStatus = video.assignedEditorId ? 'in_progress' : 'info_pending';
        }
      }
      updateData.status = newStatus;
    }

    let updated: any = null;

    if (platform === 'tiktok') {
      updated = await prisma.tiktokVideo.update({
        where: { id: videoId },
        data: updateData,
      });

      if (logDetails.length > 0) {
        await prisma.tiktokHistoryLog.create({
          data: {
            videoId,
            userId: user.id,
            actionType: publishAction === 'publish' ? 'publish_video' : 'update_video',
            details: `${user.fullName} (@${user.username}) ${logDetails.join(', ')} trên TikTok.`,
          },
        });
      }
    } else {
      updated = await prisma.youtubeVideo.update({
        where: { id: videoId },
        data: updateData,
      });

      if (logDetails.length > 0) {
        await prisma.youtubeHistoryLog.create({
          data: {
            videoId,
            userId: user.id,
            actionType: publishAction === 'publish' ? 'publish_video' : 'update_video',
            details: `${user.fullName} (@${user.username}) ${logDetails.join(', ')} trên YouTube.`,
          },
        });
      }
    }

    return NextResponse.json({ success: true, video: updated });
  } catch (error) {
    console.error('API PATCH Video Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
