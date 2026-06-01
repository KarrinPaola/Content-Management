'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/Button';

interface Video {
  id: number;
  monthCycle: string;
  channelSlug: string;
  titleText: string | null;
  titleStatus: string;
  briefThumbnail: string | null;
  thumbnailUrl: string | null;
  thumbnailStatus: string;
  videoYoutubeLink: string | null;
  videoStatus: string;
  rawFileSource: string;
  googleDriveLink: string | null;
  physicalCardEditorId: number | null;
  assignedEditorId: number | null;
  designerId: number | null;
  creatorId: number;
  managerId: number | null;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  creator: { fullName: string; username: string };
  editor: { fullName: string; username: string } | null;
  designer: { fullName: string; username: string } | null;
  feedbacks: { id: number; isResolved: boolean }[];
}

const STATUS_LABELS: Record<string, string> = {
  info_pending: 'Chờ Editor nhận việc',
  in_progress: 'Đang sản xuất',
  feedback: 'Yêu cầu sửa lỗi',
  ready_to_publish: 'Sẵn sàng xuất bản',
  published: 'Đã xuất bản',
};

const STATUS_COLORS: Record<string, string> = {
  info_pending: 'bg-amber-50 text-amber-800 border-amber-250',
  in_progress: 'bg-blue-50 text-primary border-blue-200',
  feedback: 'bg-red-50 text-red-650 border-red-200',
  ready_to_publish: 'bg-green-50 text-green-700 border-green-200',
  published: 'bg-zinc-100 text-zinc-650 border-zinc-250',
};

const ROLE_SORT_OPTIONS: Record<string, { value: string; label: string }[]> = {
  content_manager: [
    { value: 'newest', label: 'Mới nhất' },
    { value: 'ready', label: 'Sẵn sàng đăng trước' },
    { value: 'errors', label: 'Nhiều lỗi nhất' },
    { value: 'published_date', label: 'Ngày xuất bản' },
  ],
  content_creator: [
    { value: 'newest', label: 'Mới nhất' },
    { value: 'needs_title', label: 'Chưa có tiêu đề' },
    { value: 'needs_brief', label: 'Chưa có brief' },
    { value: 'needs_review', label: 'Cần duyệt/sửa lỗi' },
  ],
  editor: [
    { value: 'newest', label: 'Mới nhất' },
    { value: 'unassigned', label: 'Chờ nhận việc' },
    { value: 'errors', label: 'Cần sửa lỗi video' },
    { value: 'in_progress', label: 'Đang dựng' },
  ],
  designer: [
    { value: 'newest', label: 'Mới nhất' },
    { value: 'errors', label: 'Cần sửa thumbnail' },
    { value: 'needs_design', label: 'Chưa thiết kế' },
    { value: 'done', label: 'Đã thiết kế' },
  ],
};

export default function DashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthsList, setMonthsList] = useState<string[]>([]);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);

  // Bộ lọc Kênh & Sắp xếp
  const [youtubeChannels, setYoutubeChannels] = useState<{ id: number; name: string; slug: string; color: string }[]>([]);
  const [tiktokChannels, setTiktokChannels] = useState<{ id: number; name: string; slug: string; color: string }[]>([]);
  const [platform, setPlatform] = useState<'youtube' | 'tiktok'>('youtube');
  const [selectedChannel, setSelectedChannel] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Khởi tạo danh sách tháng lọc (6 tháng trước đến 1 tháng sau)
  useEffect(() => {
    const list: string[] = [];
    const now = new Date();
    
    // Đặt mặc định là tháng hiện tại
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    const currentStr = `${currentYear}-${currentMonth}`;
    setSelectedMonth(currentStr);

    for (let i = -6; i <= 1; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      list.push(`${year}-${month}`);
    }
    // Sắp xếp giảm dần (mới nhất lên đầu)
    setMonthsList(list.reverse());
  }, []);

  // Tải danh sách Kênh YouTube & TikTok khi khởi tạo
  useEffect(() => {
    const loadChannels = async () => {
      try {
        const res = await fetch('/api/admin/channels');
        if (res.ok) {
          const data = await res.json();
          setYoutubeChannels(data.youtube || []);
          setTiktokChannels(data.tiktok || []);
        }
      } catch (err) {
        console.error('Error fetching channels:', err);
      }
    };
    loadChannels();
  }, []);

  // Reset channel filter when switching platforms
  useEffect(() => {
    setSelectedChannel('all');
  }, [platform]);

  // Tải thông tin user hiện tại và danh sách video
  useEffect(() => {
    if (!selectedMonth) return;

    const loadData = async () => {
      setLoading(true);
      try {
        const meRes = await fetch('/api/auth/me');
        if (!meRes.ok) {
          router.push('/login');
          return;
        }
        const meData = await meRes.json();
        setCurrentUser(meData);

        // Reset sortBy khi đổi vai trò (nếu sorting option hiện tại không thuộc vai trò mới)
        const allowedSorts = ROLE_SORT_OPTIONS[meData.activeRole] || [];
        if (!allowedSorts.some(opt => opt.value === sortBy)) {
          setSortBy('newest');
        }

        const videosRes = await fetch(`/api/videos?monthCycle=${selectedMonth}&platform=${platform}`);
        if (videosRes.ok) {
          const vData = await videosRes.json();
          setVideos(vData);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [selectedMonth, platform, router]);

  // Editor Nhận Việc tự do
  const handleAcceptVideo = async (e: React.MouseEvent, videoId: number) => {
    e.preventDefault(); // Tránh kích hoạt click vào thẻ điều hướng chi tiết
    e.stopPropagation();

    if (!confirm('Bạn xác nhận sẽ nhận dự án dựng video này chứ?')) {
      return;
    }

    setAcceptingId(videoId);
    try {
      const res = await fetch(`/api/videos/${videoId}/accept`, {
        method: 'POST',
      });
      if (res.ok) {
        // Tải lại danh sách
        const videosRes = await fetch(`/api/videos?monthCycle=${selectedMonth}&platform=${platform}`);
        if (videosRes.ok) {
          setVideos(await videosRes.json());
        }
      } else {
        const data = await res.json();
        alert(data.error || 'Lỗi khi nhận việc.');
      }
    } catch (err) {
      alert('Lỗi kết nối.');
    } finally {
      setAcceptingId(null);
    }
  };

  const getVideoStatusForRole = (v: Video) => {
    const role = currentUser?.activeRole;
    if (v.status === 'published') return 'published';
    
    if (role === 'editor') {
      if (!v.assignedEditorId) return 'info_pending';
      const hasUnresolved = v.feedbacks.some((f: any) => !f.isResolved);
      if (hasUnresolved) return 'feedback';
      if (v.videoStatus === 'done') return 'ready_to_publish';
      return 'in_progress';
    }
    
    if (role === 'designer') {
      const hasUnresolved = v.feedbacks.some((f: any) => !f.isResolved);
      if (hasUnresolved) return 'feedback';
      if (v.thumbnailStatus === 'done') return 'ready_to_publish';
      return 'in_progress';
    }
    
    return v.status;
  };

  const getStatusLabel = (status: string, role: string) => {
    if (status === 'published') return 'Đã xuất bản';
    if (status === 'info_pending') return 'Chờ Editor nhận việc';
    
    if (role === 'editor') {
      if (status === 'in_progress') return 'Đang dựng phim';
      if (status === 'feedback') return 'Lỗi dựng phim cần sửa';
      if (status === 'ready_to_publish') return 'Đã dựng xong';
    }
    if (role === 'designer') {
      if (status === 'in_progress') return 'Đang thiết kế';
      if (status === 'feedback') return 'Lỗi Thumbnail cần sửa';
      if (status === 'ready_to_publish') return 'Đã thiết kế xong';
    }
    
    return STATUS_LABELS[status] || status;
  };

  const getChannelInfo = (slug: string) => {
    const activeChannels = platform === 'youtube' ? youtubeChannels : tiktokChannels;
    const ch = activeChannels.find(c => c.slug === slug);
    return ch || { name: slug.toUpperCase(), color: '#0066cc' };
  };

  // Lọc và Sắp xếp Video ở Client side
  const getFilteredAndSortedVideos = () => {
    let result = [...videos];

    // 1. Lọc theo Kênh
    if (selectedChannel !== 'all') {
      result = result.filter(v => v.channelSlug === selectedChannel);
    }

    const role = currentUser?.activeRole || 'content_creator';

    // 2. Sắp xếp tùy biến theo vai trò
    result.sort((a, b) => {
      const aRoleStatus = getVideoStatusForRole(a);
      const bRoleStatus = getVideoStatusForRole(b);

      if (role === 'content_manager') {
        if (sortBy === 'ready') {
          const aReady = aRoleStatus === 'ready_to_publish' ? 1 : 0;
          const bReady = bRoleStatus === 'ready_to_publish' ? 1 : 0;
          if (bReady !== aReady) return bReady - aReady;
        } else if (sortBy === 'errors') {
          const aErrors = a.feedbacks.filter(f => !f.isResolved).length;
          const bErrors = b.feedbacks.filter(f => !f.isResolved).length;
          if (bErrors !== aErrors) return bErrors - aErrors;
        } else if (sortBy === 'published_date') {
          const aPub = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
          const bPub = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
          if (bPub !== aPub) return bPub - aPub;
        }
      } else if (role === 'content_creator') {
        if (sortBy === 'needs_title') {
          const aNeeds = a.titleStatus !== 'done' ? 1 : 0;
          const bNeeds = b.titleStatus !== 'done' ? 1 : 0;
          if (bNeeds !== aNeeds) return bNeeds - aNeeds;
        } else if (sortBy === 'needs_brief') {
          const aNeeds = !a.briefThumbnail ? 1 : 0;
          const bNeeds = !b.briefThumbnail ? 1 : 0;
          if (bNeeds !== aNeeds) return bNeeds - aNeeds;
        } else if (sortBy === 'needs_review') {
          const aReview = (a.status === 'ready_to_publish' || a.status === 'feedback') ? 1 : 0;
          const bReview = (b.status === 'ready_to_publish' || b.status === 'feedback') ? 1 : 0;
          if (bReview !== aReview) return bReview - aReview;
        }
      } else if (role === 'editor') {
        if (sortBy === 'unassigned') {
          const aUn = !a.assignedEditorId ? 1 : 0;
          const bUn = !b.assignedEditorId ? 1 : 0;
          if (bUn !== aUn) return bUn - aUn;
        } else if (sortBy === 'errors') {
          const aErrors = a.feedbacks.filter(f => !f.isResolved).length;
          const bErrors = b.feedbacks.filter(f => !f.isResolved).length;
          if (bErrors !== aErrors) return bErrors - aErrors;
        } else if (sortBy === 'in_progress') {
          const aIn = aRoleStatus === 'in_progress' ? 1 : 0;
          const bIn = bRoleStatus === 'in_progress' ? 1 : 0;
          if (bIn !== aIn) return bIn - aIn;
        }
      } else if (role === 'designer') {
        if (sortBy === 'errors') {
          const aErrors = a.feedbacks.filter(f => !f.isResolved).length;
          const bErrors = b.feedbacks.filter(f => !f.isResolved).length;
          if (bErrors !== aErrors) return bErrors - aErrors;
        } else if (sortBy === 'needs_design') {
          const aNeeds = a.thumbnailStatus !== 'done' ? 1 : 0;
          const bNeeds = b.thumbnailStatus !== 'done' ? 1 : 0;
          if (bNeeds !== aNeeds) return bNeeds - aNeeds;
        } else if (sortBy === 'done') {
          const aDone = a.thumbnailStatus === 'done' ? 1 : 0;
          const bDone = b.thumbnailStatus === 'done' ? 1 : 0;
          if (bDone !== aDone) return bDone - aDone;
        }
      }

      // Mặc định: Mới nhất lên đầu
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return result;
  };

  if (loading && videos.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-sm text-ink-muted-48">
        Đang tải dữ liệu quy trình...
      </div>
    );
  }

  // Phân tích thống kê nhanh theo vai trò của người dùng hiện tại
  const computedVideos = videos.map(v => ({
    ...v,
    roleStatus: getVideoStatusForRole(v),
  }));

  const stats = {
    total: computedVideos.length,
    inProgress: computedVideos.filter(v => v.roleStatus === 'in_progress').length,
    feedback: computedVideos.filter(v => v.roleStatus === 'feedback').length,
    ready: computedVideos.filter(v => v.roleStatus === 'ready_to_publish').length,
    published: computedVideos.filter(v => v.roleStatus === 'published').length,
  };

  const displayVideos = getFilteredAndSortedVideos();

  const activeChannels = platform === 'youtube' ? youtubeChannels : tiktokChannels;

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      {/* Platform Switcher Tabs */}
      {currentUser?.activeRole !== 'designer' && (
        <div className="flex bg-surface-pearl border border-divider-soft p-1 rounded-pill w-fit select-none">
          <button
            onClick={() => setPlatform('youtube')}
            className={`px-5 py-2 rounded-pill text-xs font-semibold font-apple-display transition-all cursor-pointer ${
              platform === 'youtube'
                ? 'bg-canvas text-ink shadow-sm'
                : 'text-ink-muted-48 hover:text-ink'
            }`}
          >
            YouTube Video
          </button>
          <button
            onClick={() => setPlatform('tiktok')}
            className={`px-5 py-2 rounded-pill text-xs font-semibold font-apple-display transition-all cursor-pointer ${
              platform === 'tiktok'
                ? 'bg-canvas text-ink shadow-sm'
                : 'text-ink-muted-48 hover:text-ink'
            }`}
          >
            TikTok Video
          </button>
        </div>
      )}

      {/* Dashboard Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-divider-soft pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-ink font-apple-display tracking-tight animate-in slide-in-from-left duration-200">
            {platform === 'youtube' ? 'Dự án Video YouTube' : 'Dự án Video TikTok'}
          </h1>
          <p className="text-xs text-ink-muted-48 font-apple-text mt-1">
            {platform === 'youtube'
              ? 'Theo dõi quy trình 3 nhánh song song: Tiêu đề, Thumbnail và Video.'
              : 'Theo dõi quy trình 2 nhánh tinh gọn: Tiêu đề và Video.'}
          </p>
        </div>

        {/* Filters Panel */}
        <div className="flex flex-wrap items-center gap-4 self-start sm:self-center">
          {/* Channel Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted-80 font-semibold font-apple-display uppercase tracking-wider">
              Kênh:
            </span>
            <div className="relative">
              <select
                value={selectedChannel}
                onChange={(e) => setSelectedChannel(e.target.value)}
                className="bg-canvas border border-divider-soft rounded-pill px-4 py-1.5 pr-8 text-xs font-semibold text-ink outline-none cursor-pointer appearance-none hover:bg-surface-pearl focus:ring-1 focus:ring-primary transition-all"
              >
                <option value="all">Tất cả kênh</option>
                {activeChannels.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-ink-muted-48">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Month Selector Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted-80 font-semibold font-apple-display uppercase tracking-wider">
              Chu kỳ:
            </span>
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-canvas border border-divider-soft rounded-pill px-4 py-1.5 pr-8 text-xs font-semibold text-ink outline-none cursor-pointer appearance-none hover:bg-surface-pearl focus:ring-1 focus:ring-primary transition-all"
              >
                {monthsList.map((m) => {
                  const [year, month] = m.split('-');
                  return (
                    <option key={m} value={m}>
                      Tháng {month}/{year}
                    </option>
                  );
                })}
              </select>
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-ink-muted-48">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Tổng dự án', count: stats.total, color: 'text-ink' },
          { label: 'Đang sản xuất', count: stats.inProgress, color: 'text-primary' },
          { label: 'Chờ sửa lỗi', count: stats.feedback, color: 'text-red-650' },
          { label: 'Sẵn sàng đăng', count: stats.ready, color: 'text-green-700' },
          { label: 'Đã xuất bản', count: stats.published, color: 'text-ink-muted-48' },
        ].map((item, idx) => (
          <div key={idx} className="bg-canvas border border-divider-soft rounded-lg p-4 flex flex-col justify-between shadow-sm select-none">
            <span className="text-[10px] font-semibold text-ink-muted-48 uppercase tracking-wider font-apple-display">
              {item.label}
            </span>
            <span className={`text-2xl font-semibold mt-1 font-apple-display ${item.color}`}>
              {item.count}
            </span>
          </div>
        ))}
      </div>

      {/* Sorting bar customized by Role */}
      {currentUser && ROLE_SORT_OPTIONS[currentUser.activeRole] && (
        <div className="flex flex-wrap items-center gap-3 bg-surface-pearl border border-divider-soft p-2 rounded-lg">
          <span className="text-xs text-ink-muted-80 font-semibold font-apple-display uppercase tracking-wide px-2 select-none">
            Sắp xếp theo:
          </span>
          <div className="flex flex-wrap gap-1">
            {ROLE_SORT_OPTIONS[currentUser.activeRole]
              .filter((opt) => {
                if (platform === 'tiktok') {
                  return opt.value !== 'needs_brief' && opt.value !== 'needs_design';
                }
                return true;
              })
              .map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setSortBy(opt.value)}
                  className={`px-4 py-1.5 rounded-pill text-xs font-semibold font-apple-display transition-all cursor-pointer active-scale ${
                    sortBy === opt.value
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-ink-muted-80 hover:text-ink hover:bg-canvas/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Video Cards Grid */}
      {displayVideos.length === 0 ? (
        <div className="bg-canvas border border-divider-soft border-dashed rounded-lg p-16 flex flex-col items-center justify-center text-center">
          <div className="text-4xl mb-3 select-none text-ink-muted-48">🎬</div>
          <h3 className="text-sm font-semibold text-ink font-apple-display">
            Không tìm thấy dự án nào
          </h3>
          <p className="text-xs text-ink-muted-48 font-apple-text max-w-xs mt-1 leading-relaxed">
            Chưa có video nào khớp với bộ lọc trong chu kỳ {selectedMonth.replace('-', '/')}.
          </p>
          {currentUser?.activeRole === 'content_creator' && (
            <Link
              href="/videos/new"
              className="bg-primary text-white rounded-pill px-5 py-2 text-xs font-semibold hover:bg-primary-focus active-scale transition-all mt-4 inline-block animate-pulse"
            >
              Tạo dự án đầu tiên
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayVideos.map((v) => {
            const totalFeedbacks = v.feedbacks.length;
            const unresolvedFeedbacks = v.feedbacks.filter(f => !f.isResolved).length;
            const roleStatus = getVideoStatusForRole(v);
            const channelInfo = getChannelInfo(v.channelSlug);

            return (
              <Link
                key={v.id}
                href={`/videos/${v.id}?platform=${platform}`}
                className="bg-canvas border border-divider-soft rounded-lg overflow-hidden flex flex-col justify-between hover:border-zinc-350 active-scale shadow-sm transition-all"
              >
                {/* Image or Video preview background if thumbnail exists */}
                {platform === 'tiktok' ? (
                  <div className="relative h-40 bg-gradient-to-tr from-zinc-900 via-stone-850 to-neutral-800 overflow-hidden flex flex-col items-center justify-center border-b border-divider-soft select-none text-center p-4">
                    <div className="text-3xl mb-1.5 animate-pulse">🎵</div>
                    <span className="text-xs font-semibold text-white tracking-wider uppercase drop-shadow-sm font-apple-display">
                      TikTok Video Project
                    </span>
                    <span className="text-[10px] text-zinc-400 mt-0.5">
                      Quy trình tối giản (Title & Video)
                    </span>
                  </div>
                ) : v.thumbnailUrl ? (
                  <div className="relative h-40 bg-zinc-950 overflow-hidden flex items-center justify-center border-b border-divider-soft">
                    <img
                      src={v.thumbnailUrl}
                      alt={v.titleText || 'Thumbnail'}
                      className="w-full h-full object-contain opacity-95"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                    <span className="absolute bottom-3 left-3 text-[10px] font-semibold text-white bg-black/60 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Đã có Thumbnail
                    </span>
                  </div>
                ) : (
                  <div className="h-40 bg-surface-pearl border-b border-divider-soft flex flex-col items-center justify-center text-ink-muted-48 select-none text-xs gap-1.5">
                    <span className="text-xl">🖼️</span>
                    <span>Chưa có ảnh preview thumbnail</span>
                  </div>
                )}

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col gap-4">
                  {/* Status & Name */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider border ${STATUS_COLORS[roleStatus]}`}
                      >
                        {getStatusLabel(roleStatus, currentUser?.activeRole)}
                      </span>
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[9px] font-semibold text-white uppercase tracking-wider transition-colors duration-200"
                        style={{ backgroundColor: channelInfo.color }}
                      >
                        {channelInfo.name}
                      </span>
                    </div>
                    <span className="text-[10px] text-ink-muted-48 font-mono">
                      ID: #{v.id}
                    </span>
                  </div>

                  {/* Title */}
                  <div>
                    <h3 className="text-sm font-semibold text-ink font-apple-display line-clamp-2 leading-snug">
                      {v.titleText || 'Chưa đặt tiêu đề'}
                    </h3>
                    <p className="text-[10px] text-ink-muted-48 mt-1">
                      Bởi {v.creator.fullName} • Nguồn: Option {v.rawFileSource === 'physical_card' ? 'A (Thẻ)' : 'B (Drive)'}
                    </p>
                  </div>

                  {/* Branches Indicator */}
                  <div className="flex flex-col gap-2 bg-surface-pearl border border-divider-soft rounded-md p-3">
                    {(currentUser?.activeRole === 'content_creator' || currentUser?.activeRole === 'content_manager') && (
                      <div className="flex items-center justify-between text-[11px] font-apple-text">
                        <span className="text-ink-muted-80">Nhánh 1: Title</span>
                        <span className={v.titleStatus === 'done' ? 'text-green-600 font-semibold' : 'text-zinc-400'}>
                          {v.titleStatus === 'done' ? '✓ Xong' : 'Chưa xong'}
                        </span>
                      </div>
                    )}

                    {platform === 'youtube' && (currentUser?.activeRole === 'content_creator' || currentUser?.activeRole === 'content_manager' || currentUser?.activeRole === 'designer') && (
                      <div className="flex items-center justify-between text-[11px] font-apple-text">
                        <span className="text-ink-muted-80">Nhánh 2: Thumbnail</span>
                        <span className={v.thumbnailStatus === 'done' ? 'text-green-600 font-semibold' : 'text-zinc-400'}>
                          {v.thumbnailStatus === 'done' ? '✓ Xong' : 'Chưa xong'}
                        </span>
                      </div>
                    )}

                    {(currentUser?.activeRole === 'content_creator' || currentUser?.activeRole === 'content_manager' || currentUser?.activeRole === 'editor') && (
                      <div className="flex items-center justify-between text-[11px] font-apple-text">
                        <span className="text-ink-muted-80">
                          {platform === 'youtube' ? 'Nhánh 3: Video' : 'Nhánh 2: Video'}
                        </span>
                        <span className={v.videoStatus === 'done' ? 'text-green-600 font-semibold' : 'text-zinc-400'}>
                          {v.videoStatus === 'done' ? '✓ Xong' : 'Chưa xong'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Feedback Count info */}
                  {totalFeedbacks > 0 && (
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                      {unresolvedFeedbacks > 0 ? (
                        <span className="text-red-650 bg-red-50 border border-red-100 px-2 py-0.5 rounded">
                          {unresolvedFeedbacks} lỗi chưa sửa
                        </span>
                      ) : (
                        <span className="text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded">
                          ✓ Đã sửa hết lỗi
                        </span>
                      )}
                      <span className="text-ink-muted-48">
                        ({totalFeedbacks} feedback {currentUser?.activeRole === 'content_creator' || currentUser?.activeRole === 'content_manager' ? 'tổng' : 'nhánh của bạn'})
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Footer Staff assignment & Accept Button */}
                <div className="px-5 py-4 border-t border-divider-soft bg-surface-pearl flex items-center justify-between">
                  <div className="flex flex-col text-[10px] text-ink-muted-80">
                    <span>Editor: <strong className="text-ink font-medium">{v.editor?.fullName || 'Chưa nhận'}</strong></span>
                    {platform === 'youtube' && (
                      <span>Designer: <strong className="text-ink font-medium">{v.designer?.fullName || 'Chưa rõ'}</strong></span>
                    )}
                  </div>

                  {/* Accept task button for Editors if free draft and unassigned */}
                  {!v.assignedEditorId && currentUser?.activeRole === 'editor' && (
                    <button
                      onClick={(e) => handleAcceptVideo(e, v.id)}
                      disabled={acceptingId === v.id}
                      className="bg-primary text-white text-[10px] font-semibold px-3 py-1.5 rounded-pill hover:bg-primary-focus active-scale transition-all"
                    >
                      {acceptingId === v.id ? 'Đang nhận...' : 'Nhận việc'}
                    </button>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
