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

async function login(username: string): Promise<string> {
  const password = username === 'admin' ? 'admin123' : 'creator123';
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    throw new Error(`Login failed for user ${username}: ${res.statusText}`);
  }

  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) {
    throw new Error(`No session cookie returned for user ${username}`);
  }
  
  return setCookie.split(';')[0];
}

async function cleanTestData() {
  log('Cleaning up previous quick-note test channels and videos...');
  
  await prisma.youtubeFeedback.deleteMany({
    where: {
      comment: { startsWith: '[qn-test]' }
    }
  });

  await prisma.youtubeVideo.deleteMany({
    where: {
      titleText: { startsWith: '[qn-test]' }
    }
  });

  await prisma.youtubeChannel.deleteMany({
    where: {
      slug: 'qn-test-channel'
    }
  });
}

async function main() {
  try {
    log('--- STARTING QUICK-NOTE FEATURE INTEGRATION TESTS ---', 'step');
    await cleanTestData();

    // 1. Log in
    log('Authenticating creator...', 'step');
    const creatorCookie = await login('creator_dung');
    const dungUser = await prisma.user.findUnique({ where: { username: 'creator_dung' } });
    if (!dungUser) throw new Error('Creator user creator_dung not found in database');
    log('Creator successfully authenticated.', 'success');

    // 2. Create test channel and video with YouTube unlisted link
    log('Creating test YouTube channel and video...', 'step');
    
    const channel = await prisma.youtubeChannel.create({
      data: {
        name: 'Quick Note Test Channel',
        slug: 'qn-test-channel',
        color: '#ff3366',
        creatorId: dungUser.id
      }
    });
    log(`Created YouTube channel: ${channel.slug}`, 'success');

    const video = await prisma.youtubeVideo.create({
      data: {
        titleText: '[qn-test] Quick Note Video',
        monthCycle: '2026-06',
        channelSlug: 'qn-test-channel',
        creatorId: dungUser.id,
        assignedEditorId: 3, // editor_an (ID 3)
        rawFileSource: 'google_drive',
        googleDriveLink: 'https://drive.google.com/test-qn',
        videoYoutubeLink: 'https://youtu.be/dQw4w9WgXcQ',
        videoStatus: 'in_progress',
        status: 'in_progress'
      }
    });
    log(`Created YouTube video ID: #${video.id} with link: ${video.videoYoutubeLink}`, 'success');

    // 3. Post a feedback simulating the Space Quick Note feature
    log('Posting a quick-note feedback with timestamp prefix...', 'step');
    
    // Simulate sending [01:24] Cắt cảnh bị giật
    const resFeedback = await fetch(`${BASE_URL}/api/feedbacks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': creatorCookie },
      body: JSON.stringify({
        videoId: video.id,
        branch: 'video',
        comment: '[qn-test] [01:24] Cắt cảnh bị giật',
      })
    });

    if (!resFeedback.ok) {
      throw new Error(`Failed to create feedback: ${await resFeedback.text()}`);
    }
    const feedbackData = await resFeedback.json();
    const createdFeedback = feedbackData.feedback;
    log(`Feedback created with ID #${createdFeedback.id} and comment: "${createdFeedback.comment}"`, 'success');

    // 4. Fetch video details to verify feedback integration
    log('Retrieving video details to verify feedback comment contains the timestamp...', 'step');
    
    const resVideoDetails = await fetch(`${BASE_URL}/api/videos/${video.id}?platform=youtube`, {
      headers: { 'Cookie': creatorCookie }
    });
    if (!resVideoDetails.ok) {
      throw new Error(`Failed to retrieve video details: ${await resVideoDetails.text()}`);
    }
    
    const videoDetails = await resVideoDetails.json();
    const testFeedback = videoDetails.feedbacks.find((f: any) => f.id === createdFeedback.id);
    if (!testFeedback) {
      throw new Error('Feedback not found in video details feedbacks array');
    }
    
    log(`Feedback retrieved: "${testFeedback.comment}"`, 'info');
    if (!testFeedback.comment.startsWith('[qn-test] [01:24]')) {
      throw new Error(`Feedback comment should start with the captured timestamp, got "${testFeedback.comment}"`);
    }
    log('Feedback timestamp prefix verified successfully.', 'success');

    log('\n--- ALL QUICK-NOTE TESTS PASSED SUCCESSFULLY! ---', 'success');
  } catch (err) {
    log(`QUICK-NOTE TEST RUN FAILED: ${(err as Error).message}`, 'error');
    process.exit(1);
  } finally {
    await cleanTestData();
    await prisma.$disconnect();
  }
}

main();
