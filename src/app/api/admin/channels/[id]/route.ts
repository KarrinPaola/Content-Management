import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.activeRole !== 'content_manager') {
      return NextResponse.json({ error: 'Chỉ Admin mới có quyền xóa kênh.' }, { status: 403 });
    }

    const { id } = await params;
    const channelId = parseInt(id);

    if (isNaN(channelId)) {
      return NextResponse.json({ error: 'ID kênh không hợp lệ.' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const platform = searchParams.get('platform') || 'youtube';

    if (platform === 'tiktok') {
      const channel = await prisma.tiktokChannel.findUnique({
        where: { id: channelId },
      });

      if (!channel) {
        return NextResponse.json({ error: 'Kênh không tồn tại.' }, { status: 404 });
      }

      const videosUsingChannel = await prisma.tiktokVideo.findFirst({
        where: { channelSlug: channel.slug },
      });

      if (videosUsingChannel) {
        return NextResponse.json({ error: 'Không thể xóa kênh này vì đang có video thuộc về kênh.' }, { status: 400 });
      }

      await prisma.tiktokChannel.delete({
        where: { id: channelId },
      });

      return NextResponse.json({ success: true });
    } else {
      const channel = await prisma.youtubeChannel.findUnique({
        where: { id: channelId },
      });

      if (!channel) {
        return NextResponse.json({ error: 'Kênh không tồn tại.' }, { status: 404 });
      }

      const videosUsingChannel = await prisma.youtubeVideo.findFirst({
        where: { channelSlug: channel.slug },
      });

      if (videosUsingChannel) {
        return NextResponse.json({ error: 'Không thể xóa kênh này vì đang có video thuộc về kênh.' }, { status: 400 });
      }

      await prisma.youtubeChannel.delete({
        where: { id: channelId },
      });

      return NextResponse.json({ success: true });
    }
  } catch (error) {
    console.error('API DELETE Channel Error:', error);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
