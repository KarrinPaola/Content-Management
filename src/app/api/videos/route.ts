import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const monthCycle = searchParams.get('monthCycle');
    const channelSlug = searchParams.get('channelSlug');
    const platform = searchParams.get('platform') || 'youtube';

    if (!monthCycle) {
      return NextResponse.json({ error: 'Vui lòng cung cấp chu kỳ tháng.' }, { status: 400 });
    }

    const activeRole = user.activeRole;

    // Nếu Designer muốn xem video TikTok thì trả về rỗng vì TikTok không có Thumbnail
    if (activeRole === 'designer' && platform === 'tiktok') {
      return NextResponse.json([]);
    }

    const whereClause: any = { monthCycle };

    if (activeRole === 'content_creator') {
      const allowedChannels = platform === 'tiktok'
        ? await prisma.tiktokChannel.findMany({
            where: { OR: [{ creatorId: null }, { creatorId: user.id }] },
            select: { slug: true }
          })
        : await prisma.youtubeChannel.findMany({
            where: { OR: [{ creatorId: null }, { creatorId: user.id }] },
            select: { slug: true }
          });
      const allowedSlugs = allowedChannels.map(c => c.slug);
      
      if (channelSlug) {
        if (allowedSlugs.includes(channelSlug)) {
          whereClause.channelSlug = channelSlug;
        } else {
          return NextResponse.json([]);
        }
      } else {
        whereClause.channelSlug = { in: allowedSlugs };
      }
    } else {
      if (channelSlug) {
        whereClause.channelSlug = channelSlug;
      }
    }

    if (activeRole === 'editor') {
      whereClause.OR = [
        { assignedEditorId: user.id },
        { assignedEditorId: null }
      ];
    } else if (activeRole === 'designer') {
      whereClause.OR = [
        { designerId: user.id },
        { designerId: null }
      ];
    }

    const feedbackWhere = activeRole === 'editor'
      ? { branch: 'video' }
      : activeRole === 'designer'
        ? { branch: 'thumbnail' }
        : undefined;

    if (platform === 'tiktok') {
      const videos = await prisma.tiktokVideo.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        include: {
          creator: { select: { id: true, fullName: true, username: true } },
          editor: { select: { id: true, fullName: true, username: true } },
          feedbacks: feedbackWhere
            ? { where: feedbackWhere, select: { id: true, isResolved: true } }
            : { select: { id: true, isResolved: true } },
        },
      });
      return NextResponse.json(videos);
    } else {
      const videos = await prisma.youtubeVideo.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        include: {
          creator: { select: { id: true, fullName: true, username: true } },
          editor: { select: { id: true, fullName: true, username: true } },
          designer: { select: { id: true, fullName: true, username: true } },
          feedbacks: feedbackWhere
            ? { where: feedbackWhere, select: { id: true, isResolved: true } }
            : { select: { id: true, isResolved: true } },
        },
      });
      return NextResponse.json(videos);
    }
  } catch (error) {
    console.error('API GET Videos Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.activeRole !== 'content_creator') {
      return NextResponse.json({ error: 'Chỉ Content Creator mới có quyền tạo thẻ video.' }, { status: 403 });
    }

    const {
      titleText,
      rawFileSource,
      googleDriveLink,
      editorId,
      isFreeDraft,
      briefThumbnail,
      channelSlug,
      platform = 'youtube',
    } = await request.json();

    const now = new Date();
    const monthCycle = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    if (!rawFileSource) {
      return NextResponse.json({ error: 'Vui lòng cung cấp nguồn file raw.' }, { status: 400 });
    }

    if (!channelSlug) {
      return NextResponse.json({ error: 'Vui lòng chọn Kênh.' }, { status: 400 });
    }

    let assignedEditorId: number | null = null;
    let physicalCardEditorId: number | null = null;
    let status = 'info_pending'; // Chờ nhận việc nếu tự do, in_progress nếu chỉ định

    if (!isFreeDraft) {
      if (!editorId) {
        return NextResponse.json({ error: 'Vui lòng chọn Editor được phân công.' }, { status: 400 });
      }
      
      const targetEditorId = parseInt(editorId);
      assignedEditorId = targetEditorId;

      if (rawFileSource === 'physical_card') {
        physicalCardEditorId = targetEditorId;
      }
      status = 'in_progress';
    } else {
      if (rawFileSource === 'physical_card') {
        return NextResponse.json({ error: 'Quay bằng thẻ nhớ vật lý bắt buộc phải chỉ định Editor giữ thẻ.' }, { status: 400 });
      }
    }

    if (platform === 'tiktok') {
      // 1. Kiểm tra kênh TikTok có tồn tại không
      const channelExists = await prisma.tiktokChannel.findUnique({
        where: { slug: channelSlug },
      });

      if (!channelExists) {
        return NextResponse.json({ error: 'Kênh TikTok được chọn không hợp lệ.' }, { status: 400 });
      }

      if (channelExists.creatorId !== null && channelExists.creatorId !== user.id) {
        return NextResponse.json({ error: 'Bạn không có quyền tạo video trên kênh TikTok này.' }, { status: 403 });
      }

      // 2. Tạo video TikTok
      const video = await prisma.tiktokVideo.create({
        data: {
          monthCycle,
          channelSlug,
          titleText: titleText || null,
          titleStatus: titleText ? 'done' : 'todo',
          titleCompletedAt: titleText ? new Date() : null,
          rawFileSource,
          googleDriveLink: rawFileSource === 'google_drive' ? googleDriveLink : null,
          physicalCardEditorId,
          assignedEditorId,
          creatorId: user.id,
          status,
        },
      });

      // 3. Ghi log lịch sử
      await prisma.tiktokHistoryLog.create({
        data: {
          videoId: video.id,
          userId: user.id,
          actionType: 'create_video',
          details: `Tạo thẻ video TikTok mới cho kênh "${channelExists.name}": "${titleText || 'Chưa đặt tên'}". Trạng thái ban đầu: ${status === 'in_progress' ? 'Đang sản xuất' : 'Chờ nhận việc'}.`,
        },
      });

      // 4. Nếu có Editor được phân công trực tiếp, tạo thông báo
      if (assignedEditorId) {
        await prisma.notification.create({
          data: {
            userId: assignedEditorId,
            tiktokVideoId: video.id,
            message: `Bạn được chỉ định dựng video TikTok mới cho kênh "${channelExists.name}": "${titleText || 'Chưa đặt tên'}" (Tháng ${monthCycle})`,
          },
        });
      }

      return NextResponse.json({ success: true, videoId: video.id });
    } else {
      // YouTube
      const channelExists = await prisma.youtubeChannel.findUnique({
        where: { slug: channelSlug },
      });

      if (!channelExists) {
        return NextResponse.json({ error: 'Kênh YouTube được chọn không hợp lệ.' }, { status: 400 });
      }

      if (channelExists.creatorId !== null && channelExists.creatorId !== user.id) {
        return NextResponse.json({ error: 'Bạn không có quyền tạo video trên kênh YouTube này.' }, { status: 403 });
      }

      // Tìm Designer
      const designer = await prisma.user.findFirst({
        where: {
          roles: {
            contains: 'designer',
          },
        },
      });

      if (!designer) {
        return NextResponse.json({ error: 'Hệ thống chưa cấu hình tài khoản Designer nào.' }, { status: 500 });
      }

      // Tạo video YouTube
      const video = await prisma.youtubeVideo.create({
        data: {
          monthCycle,
          channelSlug,
          titleText: titleText || null,
          titleStatus: titleText ? 'done' : 'todo',
          titleCompletedAt: titleText ? new Date() : null,
          briefThumbnail: briefThumbnail || null,
          rawFileSource,
          googleDriveLink: rawFileSource === 'google_drive' ? googleDriveLink : null,
          physicalCardEditorId,
          assignedEditorId,
          designerId: designer.id,
          creatorId: user.id,
          status,
        },
      });

      // Ghi log lịch sử
      await prisma.youtubeHistoryLog.create({
        data: {
          videoId: video.id,
          userId: user.id,
          actionType: 'create_video',
          details: `Tạo thẻ video mới cho kênh "${channelExists.name}": "${titleText || 'Chưa đặt tên'}". Trạng thái ban đầu: ${status === 'in_progress' ? 'Đang sản xuất' : 'Chờ nhận việc'}.`,
        },
      });

      // Tạo thông báo
      if (assignedEditorId) {
        await prisma.notification.create({
          data: {
            userId: assignedEditorId,
            youtubeVideoId: video.id,
            message: `Bạn được chỉ định dựng video mới cho kênh "${channelExists.name}": "${titleText || 'Chưa đặt tên'}" (Tháng ${monthCycle})`,
          },
        });
      }

      return NextResponse.json({ success: true, videoId: video.id });
    }
  } catch (error) {
    console.error('API POST Create Video Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
