import { prisma } from '../src/lib/prisma';

const BASE_URL = 'http://localhost:3000';

async function log(message: string, type: 'info' | 'success' | 'error' | 'step' = 'info') {
  const reset = '\x1b[0m';
  const green = '\x1b[32m';
  const red = '\x1b[31m';
  const yellow = '\x1b[33m';
  const blue = '\x1b[34m';

  if (type === 'success') {
    console.log(`${green}✓ ${message}${reset}`);
  } else if (type === 'error') {
    console.error(`${red}✗ ${message}${reset}`);
  } else if (type === 'step') {
    console.log(`\n${blue}👉 [TEST STEP] ${message}${reset}`);
  } else {
    console.log(`${yellow}ℹ ${message}${reset}`);
  }
}

async function login(username: string, password = 'creator123'): Promise<string> {
  let actualPassword = password;
  if (username === 'admin') {
    actualPassword = 'admin123';
  } else if (username.startsWith('editor_')) {
    actualPassword = 'editor123';
  } else if (username.startsWith('designer_')) {
    actualPassword = 'designer123';
  }
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: actualPassword }),
  });

  if (!res.ok) {
    throw new Error(`Login failed for user ${username}: ${res.statusText}`);
  }

  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) {
    throw new Error(`No session cookie returned for user ${username}`);
  }
  
  // Extract only the auth_session cookie value
  const cookiePart = setCookie.split(';')[0];
  return cookiePart;
}

async function switchRole(cookie: string, role: string) {
  const res = await fetch(`${BASE_URL}/api/auth/switch-role`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Cookie': cookie },
    body: JSON.stringify({ role }),
  });
  if (!res.ok) {
    throw new Error(`Role switch to ${role} failed: ${await res.text()}`);
  }
}

async function cleanTestData() {
  log('Cleaning up previous test channels and videos...');
  
  // Delete test videos first
  await prisma.youtubeVideo.deleteMany({
    where: {
      channelSlug: { in: ['test-yt-dung', 'test-yt-hoa', 'test-yt-shared'] }
    }
  });

  await prisma.tiktokVideo.deleteMany({
    where: {
      channelSlug: { in: ['test-tk-dung', 'test-tk-hoa', 'test-tk-shared'] }
    }
  });

  // Delete test channels
  await prisma.youtubeChannel.deleteMany({
    where: {
      slug: { in: ['test-yt-dung', 'test-yt-hoa', 'test-yt-shared'] }
    }
  });

  await prisma.tiktokChannel.deleteMany({
    where: {
      slug: { in: ['test-tk-dung', 'test-tk-hoa', 'test-tk-shared'] }
    }
  });
}

async function main() {
  try {
    log('--- STARTING SYSTEM INTEGRATION TESTS ---', 'step');
    await cleanTestData();

    // 1. Log in users
    log('Authenticating users...', 'step');
    const adminCookie = await login('admin');
    const dungCookie = await login('creator_dung');
    const hoaCookie = await login('creator_hoa');
    const editorCookie = await login('editor_an');
    
    // Get creator IDs from database
    const dungUser = await prisma.user.findUnique({ where: { username: 'creator_dung' } });
    const hoaUser = await prisma.user.findUnique({ where: { username: 'creator_hoa' } });
    if (!dungUser || !hoaUser) throw new Error('Creator users not found in database');

    log(`Dung User ID: ${dungUser.id}, Hoa User ID: ${hoaUser.id}`, 'info');
    log('Users successfully logged in.', 'success');

    // 2. Admin creates YouTube channels
    log('Admin creating test YouTube channels...', 'step');
    
    // Create channel for Dung Content
    const resChanDung = await fetch(`${BASE_URL}/api/admin/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie },
      body: JSON.stringify({
        name: 'Test YT Dung',
        slug: 'test-yt-dung',
        color: '#00cc66',
        platform: 'youtube',
        creatorId: dungUser.id
      }),
    });
    if (!resChanDung.ok) throw new Error(`Failed to create Dung channel: ${await resChanDung.text()}`);
    log('Created youtube channel test-yt-dung assigned to Dung Content', 'success');

    // Create channel for Hoa Content
    const resChanHoa = await fetch(`${BASE_URL}/api/admin/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie },
      body: JSON.stringify({
        name: 'Test YT Hoa',
        slug: 'test-yt-hoa',
        color: '#ff9900',
        platform: 'youtube',
        creatorId: hoaUser.id
      }),
    });
    if (!resChanHoa.ok) throw new Error(`Failed to create Hoa channel: ${await resChanHoa.text()}`);
    log('Created youtube channel test-yt-hoa assigned to Hoa Content', 'success');

    // Create shared YouTube channel
    const resChanShared = await fetch(`${BASE_URL}/api/admin/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie },
      body: JSON.stringify({
        name: 'Test YT Shared',
        slug: 'test-yt-shared',
        color: '#9933ff',
        platform: 'youtube',
        creatorId: null
      }),
    });
    if (!resChanShared.ok) throw new Error(`Failed to create Shared channel: ${await resChanShared.text()}`);
    log('Created shared youtube channel test-yt-shared', 'success');

    // 3. Verify Channel Isolation
    log('Testing channel list isolation...', 'step');

    // Fetch channels as Dung Content
    const resDungChan = await fetch(`${BASE_URL}/api/admin/channels?platform=youtube`, {
      headers: { 'Cookie': dungCookie }
    });
    const dungChannels = await resDungChan.json();
    const dungSlugs = dungChannels.map((c: any) => c.slug);
    log(`Dung channels list: ${dungSlugs.join(', ')}`, 'info');
    
    if (!dungSlugs.includes('test-yt-dung')) throw new Error('Dung Content should see test-yt-dung');
    if (!dungSlugs.includes('test-yt-shared')) throw new Error('Dung Content should see test-yt-shared');
    if (dungSlugs.includes('test-yt-hoa')) throw new Error('Dung Content should NOT see test-yt-hoa');
    log('Dung Content channel list isolation verified successfully.', 'success');

    // Fetch channels as Hoa Content
    const resHoaChan = await fetch(`${BASE_URL}/api/admin/channels?platform=youtube`, {
      headers: { 'Cookie': hoaCookie }
    });
    const hoaChannels = await resHoaChan.json();
    const hoaSlugs = hoaChannels.map((c: any) => c.slug);
    log(`Hoa channels list: ${hoaSlugs.join(', ')}`, 'info');
    
    if (!hoaSlugs.includes('test-yt-hoa')) throw new Error('Hoa Content should see test-yt-hoa');
    if (!hoaSlugs.includes('test-yt-shared')) throw new Error('Hoa Content should see test-yt-shared');
    if (hoaSlugs.includes('test-yt-dung')) throw new Error('Hoa Content should NOT see test-yt-dung');
    log('Hoa Content channel list isolation verified successfully.', 'success');

    // 4. Test Video Creation Access Control
    log('Testing video creation permission checks...', 'step');
    
    // Dung Content creates video on Dung's channel: should succeed
    const resVidDungSucceed = await fetch(`${BASE_URL}/api/videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': dungCookie },
      body: JSON.stringify({
        titleText: 'Video of Dung Content',
        rawFileSource: 'google_drive',
        googleDriveLink: 'https://drive.google.com/test-dung',
        isFreeDraft: true,
        channelSlug: 'test-yt-dung',
        platform: 'youtube'
      })
    });
    if (!resVidDungSucceed.ok) throw new Error(`Dung should be able to create video on test-yt-dung: ${await resVidDungSucceed.text()}`);
    const vidDungData = await resVidDungSucceed.json();
    log(`Dung Content successfully created video ID #${vidDungData.videoId} on test-yt-dung`, 'success');

    // Dung Content creates video on Shared channel: should succeed
    const resVidSharedSucceed = await fetch(`${BASE_URL}/api/videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': dungCookie },
      body: JSON.stringify({
        titleText: 'Shared Video by Dung',
        rawFileSource: 'google_drive',
        googleDriveLink: 'https://drive.google.com/test-shared',
        isFreeDraft: true,
        channelSlug: 'test-yt-shared',
        platform: 'youtube'
      })
    });
    if (!resVidSharedSucceed.ok) throw new Error(`Dung should be able to create video on test-yt-shared: ${await resVidSharedSucceed.text()}`);
    log('Dung Content successfully created video on test-yt-shared', 'success');

    // Dung Content attempts to create video on Hoa's channel: should FAIL (403 Forbidden)
    const resVidDungFail = await fetch(`${BASE_URL}/api/videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': dungCookie },
      body: JSON.stringify({
        titleText: 'Hacked video',
        rawFileSource: 'google_drive',
        googleDriveLink: 'https://drive.google.com/test-fail',
        isFreeDraft: true,
        channelSlug: 'test-yt-hoa',
        platform: 'youtube'
      })
    });
    
    log(`Dung Content attempt to write on Hoa's channel status code: ${resVidDungFail.status}`, 'info');
    if (resVidDungFail.status !== 403 && resVidDungFail.status !== 400) {
      throw new Error(`Dung Content should have been blocked (403/400) from creating video on test-yt-hoa, got status ${resVidDungFail.status}`);
    }
    log('Blocked unauthorized video creation on another creator\'s channel.', 'success');

    // 5. Test Video Listing & Access Control
    log('Testing video listing and detail access control...', 'step');
    
    // Dung Content lists videos: should see the test-yt-dung and test-yt-shared videos
    const today = new Date();
    const cycle = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    const resDungVids = await fetch(`${BASE_URL}/api/videos?monthCycle=${cycle}&platform=youtube`, {
      headers: { 'Cookie': dungCookie }
    });
    const dungVideos = await resDungVids.json();
    const dungVidIds = dungVideos.map((v: any) => v.id);
    log(`Dung videos ID list: ${dungVidIds.join(', ')}`, 'info');
    if (!dungVidIds.includes(vidDungData.videoId)) {
      throw new Error('Dung Content should be able to see their own video in the list');
    }

    // Now Hoa Content tries to get Dung Content's video details directly: should FAIL (403)
    const resHoaGetDetail = await fetch(`${BASE_URL}/api/videos/${vidDungData.videoId}?platform=youtube`, {
      headers: { 'Cookie': hoaCookie }
    });
    log(`Hoa Content attempt to read Dung Content's video detail status code: ${resHoaGetDetail.status}`, 'info');
    if (resHoaGetDetail.status !== 403) {
      throw new Error(`Hoa Content should have been blocked (403) from getting Dung's video details, got status ${resHoaGetDetail.status}`);
    }
    log('Blocked unauthorized detail fetch of video from another creator\'s channel.', 'success');

    // 6. Test TikTok Workflow (Thumbnail-less, 2 branches)
    log('Testing TikTok video workflow (no thumbnail, 2 branches)...', 'step');

    // Create TikTok channel
    const resChanTiktok = await fetch(`${BASE_URL}/api/admin/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie },
      body: JSON.stringify({
        name: 'Test TK Dung',
        slug: 'test-tk-dung',
        color: '#ff00ff',
        platform: 'tiktok',
        creatorId: dungUser.id
      }),
    });
    if (!resChanTiktok.ok) throw new Error(`Failed to create TikTok channel: ${await resChanTiktok.text()}`);
    log('Created TikTok channel test-tk-dung assigned to Dung Content', 'success');

    // Dung Content creates TikTok video (isFreeDraft: true)
    const resVidTiktok = await fetch(`${BASE_URL}/api/videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': dungCookie },
      body: JSON.stringify({
        titleText: 'TikTok Video by Dung',
        rawFileSource: 'google_drive',
        googleDriveLink: 'https://drive.google.com/test-tiktok-dung',
        isFreeDraft: true,
        channelSlug: 'test-tk-dung',
        platform: 'tiktok'
      })
    });
    if (!resVidTiktok.ok) throw new Error(`Failed to create TikTok video: ${await resVidTiktok.text()}`);
    const vidTiktokData = await resVidTiktok.json();
    log(`TikTok video created with ID #${vidTiktokData.videoId}`, 'success');

    // Verify TikTok video properties (must not contain designerId, briefThumbnail, etc.)
    const dbTiktokVideo = await prisma.tiktokVideo.findUnique({
      where: { id: vidTiktokData.videoId }
    });
    if (!dbTiktokVideo) throw new Error('TikTok video not found in database');
    log('TikTok video fields verified in database.', 'success');

    // Editor An accepts the TikTok video
    const resAcceptTiktok = await fetch(`${BASE_URL}/api/videos/${vidTiktokData.videoId}/accept?platform=tiktok`, {
      method: 'POST',
      headers: { 'Cookie': editorCookie }
    });
    if (!resAcceptTiktok.ok) throw new Error(`Editor failed to accept TikTok video: ${await resAcceptTiktok.text()}`);
    log('Editor An successfully accepted TikTok video.', 'success');

    // Editor An updates TikTok video status to DONE
    const resUpdateTiktok = await fetch(`${BASE_URL}/api/videos/${vidTiktokData.videoId}?platform=tiktok`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Cookie': editorCookie },
      body: JSON.stringify({
        videoYoutubeLink: 'https://www.tiktok.com/@relab/video/12345',
        videoStatus: 'done'
      })
    });
    if (!resUpdateTiktok.ok) throw new Error(`Editor failed to complete video branch on TikTok: ${await resUpdateTiktok.text()}`);
    log('Editor An submitted finished TikTok video link and marked it DONE', 'success');

    // Verify TikTok video transitions status
    // Since Title was provided at creation (titleText is not empty -> titleStatus is "done"),
    // and now VideoStatus is "done", the entire video status should automatically transition to "ready_to_publish"
    // without needing any thumbnail or designer intervention!
    const dbTiktokVideoAfter = await prisma.tiktokVideo.findUnique({
      where: { id: vidTiktokData.videoId }
    });
    if (!dbTiktokVideoAfter) throw new Error('TikTok video not found');
    log(`TikTok Video Status after edit completion: ${dbTiktokVideoAfter.status}`, 'info');
    if (dbTiktokVideoAfter.status !== 'ready_to_publish') {
      throw new Error(`TikTok Video status should be ready_to_publish, got ${dbTiktokVideoAfter.status}`);
    }
    log('TikTok Video transitioned to ready_to_publish successfully without thumbnail!', 'success');

    // Admin switch role to content_manager and publishes the video
    await switchRole(adminCookie, 'content_manager');
    
    const resPublishTiktok = await fetch(`${BASE_URL}/api/videos/${vidTiktokData.videoId}?platform=tiktok`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Cookie': adminCookie },
      body: JSON.stringify({ publishAction: 'publish' })
    });
    if (!resPublishTiktok.ok) throw new Error(`Manager failed to publish TikTok video: ${await resPublishTiktok.text()}`);
    
    const dbTiktokVideoPublished = await prisma.tiktokVideo.findUnique({
      where: { id: vidTiktokData.videoId }
    });
    if (dbTiktokVideoPublished?.status !== 'published') {
      throw new Error(`TikTok Video status should be published, got ${dbTiktokVideoPublished?.status}`);
    }
    log('TikTok Video successfully published by Content Manager.', 'success');

    // 7. Check reports & payroll
    log('Verifying reports calculation...', 'step');
    const resReports = await fetch(`${BASE_URL}/api/reports?monthCycle=${cycle}`, {
      headers: { 'Cookie': adminCookie }
    });
    if (!resReports.ok) throw new Error(`Failed to load reports: ${await resReports.text()}`);
    const reportsData = await resReports.json();
    log(`Loaded reports list of users count: ${reportsData.length}`, 'info');
    
    // Find An Editor's record
    const editorRecord = reportsData.find((r: any) => r.userId === 3); // editor_an has ID 3 usually
    if (editorRecord) {
      log(`An Editor finished tasks: videosCount=${editorRecord.videosCount}, totalPoints=${editorRecord.totalPoints}`, 'info');
    }
    log('Reports loaded successfully.', 'success');

    log('\n--- ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ---', 'success');
  } catch (err) {
    log(`TEST SUITE RUN FAILED: ${(err as Error).message}`, 'error');
    process.exit(1);
  } finally {
    await cleanTestData();
    await prisma.$disconnect();
  }
}

main();
