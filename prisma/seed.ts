import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import crypto from 'crypto';

// Nạp biến môi trường nếu chạy độc lập
import 'dotenv/config';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('Starting seed...');

  // Xóa dữ liệu cũ nếu có
  await prisma.youtubeHistoryLog.deleteMany({});
  await prisma.tiktokHistoryLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.youtubeFeedback.deleteMany({});
  await prisma.tiktokFeedback.deleteMany({});
  await prisma.youtubeVideo.deleteMany({});
  await prisma.tiktokVideo.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.youtubeChannel.deleteMany({});
  await prisma.tiktokChannel.deleteMany({});

  // Seed các Kênh YouTube mặc định ban đầu
  console.log('Seeding YouTube channels...');
  await prisma.youtubeChannel.create({
    data: {
      name: 'Relab',
      slug: 'relab',
      color: '#0066cc',
    },
  });
  await prisma.youtubeChannel.create({
    data: {
      name: 'Tuấn Ngọc Đây!',
      slug: 'tuanngocday',
      color: '#e30613',
    },
  });

  // Seed các Kênh TikTok mặc định ban đầu
  console.log('Seeding TikTok channels...');
  await prisma.tiktokChannel.create({
    data: {
      name: 'Relab TikTok',
      slug: 'relab-tiktok',
      color: '#00f2fe',
    },
  });
  await prisma.tiktokChannel.create({
    data: {
      name: 'Tuấn Ngọc Đây! TikTok',
      slug: 'tuanngocday-tiktok',
      color: '#ff0050',
    },
  });
  await prisma.tiktokChannel.create({
    data: {
      name: 'TikTok Công Nghệ',
      slug: 'tiktok-cong-nghe',
      color: '#a18cd1',
    },
  });
  await prisma.tiktokChannel.create({
    data: {
      name: 'TikTok Giải Trí',
      slug: 'tiktok-giai-tri',
      color: '#fbc2eb',
    },
  });

  // 1. Tạo Tài khoản Admin / Content Manager (Đầy đủ tất cả các role)
  await prisma.user.create({
    data: {
      username: 'admin',
      password: hashPassword('admin123'),
      fullName: 'Quản Lý Chung (Admin)',
      roles: 'content_manager,content_creator,editor,designer',
      activeRole: 'content_manager',
    },
  });

  // 2. Tạo Tài khoản Designer duy nhất
  await prisma.user.create({
    data: {
      username: 'designer_huy',
      password: hashPassword('designer123'),
      fullName: 'Huy Designer',
      roles: 'designer',
      activeRole: 'designer',
    },
  });

  // 3. Tạo Tài khoản các Editors
  await prisma.user.create({
    data: {
      username: 'editor_an',
      password: hashPassword('editor123'),
      fullName: 'An Editor',
      roles: 'editor',
      activeRole: 'editor',
    },
  });

  await prisma.user.create({
    data: {
      username: 'editor_binh',
      password: hashPassword('editor123'),
      fullName: 'Bình Editor',
      roles: 'editor',
      activeRole: 'editor',
    },
  });

  // 4. Tạo Tài khoản Content Creators
  await prisma.user.create({
    data: {
      username: 'creator_dung',
      password: hashPassword('creator123'),
      fullName: 'Dũng Content',
      roles: 'content_creator',
      activeRole: 'content_creator',
    },
  });

  await prisma.user.create({
    data: {
      username: 'creator_hoa',
      password: hashPassword('creator123'),
      fullName: 'Hoa Content',
      roles: 'content_creator',
      activeRole: 'content_creator',
    },
  });

  // 5. Tạo Tài khoản đa vai trò (Multi-role) để kiểm thử
  await prisma.user.create({
    data: {
      username: 'test_multi',
      password: hashPassword('multi123'),
      fullName: 'Tuấn Đa Năng',
      roles: 'content_creator,editor',
      activeRole: 'content_creator',
    },
  });

  console.log('Seed completed successfully!');
  console.log('Created accounts:');
  console.log('- admin / admin123 (Manager + Creator)');
  console.log('- designer_huy / designer123 (Designer)');
  console.log('- editor_an / editor123 (Editor)');
  console.log('- editor_binh / editor123 (Editor)');
  console.log('- creator_dung / creator123 (Creator)');
  console.log('- creator_hoa / creator123 (Creator)');
  console.log('- test_multi / multi123 (Creator + Editor)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
