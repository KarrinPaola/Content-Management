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
    const platform = searchParams.get('platform');
    const activeRole = user.activeRole;

    // Build filter clause for creators
    let whereClause: any = {};
    if (activeRole === 'content_creator') {
      whereClause = {
        OR: [
          { creatorId: null },
          { creatorId: user.id }
        ]
      };
    }

    const includeRelation = {
      creator: { select: { id: true, fullName: true, username: true } }
    };

    if (platform === 'youtube') {
      const channels = await prisma.youtubeChannel.findMany({
        where: whereClause,
        orderBy: { name: 'asc' },
        include: includeRelation,
      });
      return NextResponse.json(channels);
    } else if (platform === 'tiktok') {
      const channels = await prisma.tiktokChannel.findMany({
        where: whereClause,
        orderBy: { name: 'asc' },
        include: includeRelation,
      });
      return NextResponse.json(channels);
    }

    // Default: return both grouped
    const youtube = await prisma.youtubeChannel.findMany({
      where: whereClause,
      orderBy: { name: 'asc' },
      include: includeRelation,
    });
    const tiktok = await prisma.tiktokChannel.findMany({
      where: whereClause,
      orderBy: { name: 'asc' },
      include: includeRelation,
    });

    return NextResponse.json({ youtube, tiktok });
  } catch (error) {
    console.error('API GET Channels Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.activeRole !== 'content_manager') {
      return NextResponse.json({ error: 'Chỉ Admin mới có quyền tạo kênh.' }, { status: 403 });
    }

    const { name, slug, color, platform = 'youtube', creatorId } = await request.json();

    if (!name || !slug || !color) {
      return NextResponse.json({ error: 'Vui lòng cung cấp đầy đủ thông tin tên, slug và mã màu.' }, { status: 400 });
    }

    const trimmedSlug = slug.toLowerCase().trim().replace(/\s+/g, '-');
    const parsedCreatorId = creatorId ? parseInt(creatorId) : null;

    if (platform === 'tiktok') {
      const existing = await prisma.tiktokChannel.findFirst({
        where: {
          OR: [
            { name: name.trim() },
            { slug: trimmedSlug }
          ]
        }
      });

      if (existing) {
        return NextResponse.json({ error: 'Tên kênh hoặc Slug đã tồn tại trên TikTok.' }, { status: 400 });
      }

      const channel = await prisma.tiktokChannel.create({
        data: {
          name: name.trim(),
          slug: trimmedSlug,
          color: color.trim(),
          creatorId: parsedCreatorId,
        },
      });

      return NextResponse.json({ success: true, channel });
    } else {
      const existing = await prisma.youtubeChannel.findFirst({
        where: {
          OR: [
            { name: name.trim() },
            { slug: trimmedSlug }
          ]
        }
      });

      if (existing) {
        return NextResponse.json({ error: 'Tên kênh hoặc Slug đã tồn tại trên YouTube.' }, { status: 400 });
      }

      const channel = await prisma.youtubeChannel.create({
        data: {
          name: name.trim(),
          slug: trimmedSlug,
          color: color.trim(),
          creatorId: parsedCreatorId,
        },
      });

      return NextResponse.json({ success: true, channel });
    }
  } catch (error) {
    console.error('API POST Channels Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
