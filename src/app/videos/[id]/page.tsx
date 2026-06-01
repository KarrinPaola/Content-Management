'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/Button';
import { Input, TextArea, Select } from '@/components/Input';

interface User {
  id: number;
  fullName: string;
  username: string;
}

interface Feedback {
  id: number;
  branch: string;
  comment: string;
  isResolved: boolean;
  createdAt: string;
  creator: { fullName: string };
  resolver: { fullName: string } | null;
  resolvedAt: string | null;
}

interface HistoryLog {
  id: number;
  actionType: string;
  details: string;
  createdAt: string;
  user: { fullName: string };
}

interface VideoDetail {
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
  creator: User;
  editor: User | null;
  designer: User | null;
  feedbacks: Feedback[];
  historyLogs: HistoryLog[];
}

const BRANCH_LABELS: Record<string, string> = {
  title: 'Tiêu đề (Title)',
  thumbnail: 'Ảnh thu nhỏ (Thumbnail)',
  video: 'Dựng phim (Video)',
};

const STATUS_LABELS: Record<string, string> = {
  info_pending: 'Chờ Editor nhận việc',
  in_progress: 'Đang sản xuất',
  feedback: 'Đang sửa lỗi (Feedback)',
  ready_to_publish: 'Sẵn sàng xuất bản',
  published: 'Đã xuất bản (Đã đăng)',
};

const STATUS_COLORS: Record<string, string> = {
  info_pending: 'bg-amber-50 text-amber-805 border-amber-200',
  in_progress: 'bg-blue-50 text-primary border-blue-200',
  feedback: 'bg-red-50 text-red-650 border-red-200',
  ready_to_publish: 'bg-green-50 text-green-700 border-green-200',
  published: 'bg-zinc-100 text-zinc-650 border-zinc-250',
};

export default function VideoDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const platform = (searchParams.get('platform') as 'youtube' | 'tiktok') || 'youtube';
  const videoId = params.id as string;

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [video, setVideo] = useState<VideoDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [channels, setChannels] = useState<{ id: number; name: string; slug: string; color: string }[]>([]);

  // Nhánh 1: Title State
  const [editingTitle, setEditingTitle] = useState('');
  
  // Nhánh 2: Thumbnail State
  const [editingBrief, setEditingBrief] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Nhánh 3: Video State
  const [editingYoutubeLink, setEditingYoutubeLink] = useState('');

  // Feedback State
  const [feedbackBranch, setFeedbackBranch] = useState<'title' | 'thumbnail' | 'video'>('title');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Load Video Detail & User details
  const loadVideo = async () => {
    try {
      const meRes = await fetch('/api/auth/me');
      if (!meRes.ok) {
        router.push('/login');
        return;
      }
      const meData = await meRes.json();
      setCurrentUser(meData);

      const videoRes = await fetch(`/api/videos/${videoId}?platform=${platform}`);
      if (videoRes.ok) {
        const vData = await videoRes.json();
        setVideo(vData);
        setEditingTitle(vData.titleText || '');
        setEditingBrief(vData.briefThumbnail || '');
        setEditingYoutubeLink(vData.videoYoutubeLink || '');
      } else {
        router.push('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadChannels = async () => {
      try {
        const res = await fetch(`/api/admin/channels?platform=${platform}`);
        if (res.ok) {
          setChannels(await res.json());
        }
      } catch (err) {
        console.error('Error fetching channels in detail view:', err);
      }
    };
    loadChannels();
    loadVideo();
  }, [videoId, platform]);

  const getChannelInfo = (slug: string) => {
    const ch = channels.find(c => c.slug === slug);
    return ch || { name: slug.toUpperCase(), color: '#0066cc' };
  };

  // Nhận việc nhanh cho Editor
  const handleAcceptVideo = async () => {
    if (!confirm('Bạn xác nhận sẽ nhận dựng video này chứ?')) return;
    try {
      const res = await fetch(`/api/videos/${videoId}/accept?platform=${platform}`, { method: 'POST' });
      if (res.ok) {
        loadVideo();
        router.refresh();
      }
    } catch (err) {
      alert('Lỗi kết nối.');
    }
  };

  // Cập nhật Nhánh 1 (Title)
  const handleSaveTitle = async (status: 'todo' | 'done') => {
    try {
      const res = await fetch(`/api/videos/${videoId}?platform=${platform}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titleText: editingTitle.trim(),
          titleStatus: status,
        }),
      });
      if (res.ok) {
        loadVideo();
      }
    } catch (err) {
      alert('Lỗi kết nối.');
    }
  };

  // Cập nhật Brief Thumbnail
  const handleSaveBrief = async () => {
    try {
      const res = await fetch(`/api/videos/${videoId}?platform=${platform}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefThumbnail: editingBrief.trim(),
        }),
      });
      if (res.ok) {
        loadVideo();
        alert('Cập nhật brief thiết kế thành công!');
      }
    } catch (err) {
      alert('Lỗi kết nối.');
    }
  };

  // Tải lên ảnh Thumbnail (Nhánh 2)
  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploadingImage(true);
    try {
      // 1. Upload ảnh lên server
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        alert(uploadData.error || 'Lỗi khi upload ảnh.');
        return;
      }

      // 2. Lưu URL vào video và chuyển nhánh Thumbnail sang done
      const res = await fetch(`/api/videos/${videoId}?platform=${platform}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thumbnailUrl: uploadData.url,
          thumbnailStatus: 'done',
        }),
      });

      if (res.ok) {
        loadVideo();
      }
    } catch (err) {
      alert('Lỗi khi tải ảnh lên.');
    } finally {
      setUploadingImage(false);
    }
  };

  // Cập nhật Nhánh 3 (Video Link)
  const handleSaveVideoLink = async (status: 'todo' | 'done') => {
    if (status === 'done' && !editingYoutubeLink.trim()) {
      alert('Vui lòng điền link YouTube Unlisted bản dựng nháp.');
      return;
    }
    try {
      const res = await fetch(`/api/videos/${videoId}?platform=${platform}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoYoutubeLink: editingYoutubeLink.trim(),
          videoStatus: status,
        }),
      });
      if (res.ok) {
        loadVideo();
      }
    } catch (err) {
      alert('Lỗi kết nối.');
    }
  };

  // Thêm Feedback lỗi
  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackComment.trim()) return;

    setSubmittingFeedback(true);
    try {
      const res = await fetch('/api/feedbacks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId: video?.id,
          branch: feedbackBranch,
          comment: feedbackComment.trim(),
        }),
      });

      if (res.ok) {
        setFeedbackComment('');
        loadVideo();
      } else {
        const data = await res.json();
        alert(data.error || 'Lỗi khi gửi phản hồi.');
      }
    } catch (err) {
      alert('Lỗi kết nối.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // Tích giải quyết / chưa giải quyết feedback lỗi
  const handleToggleResolveFeedback = async (feedbackId: number, isCurrentlyResolved: boolean) => {
    try {
      const res = await fetch(`/api/feedbacks/${feedbackId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved: !isCurrentlyResolved }),
      });
      if (res.ok) {
        loadVideo();
      }
    } catch (err) {
      alert('Lỗi kết nối.');
    }
  };

  // Phê duyệt xuất bản (Publish)
  const handlePublishVideo = async () => {
    if (!confirm('Bạn xác nhận xuất bản video này chứ? Sau khi xuất bản sẽ chuyển sang trạng thái cuối.')) return;
    try {
      const res = await fetch(`/api/videos/${videoId}?platform=${platform}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publishAction: 'publish' }),
      });
      if (res.ok) {
        loadVideo();
        alert('Chúc mừng! Video đã được xuất bản chính thức.');
      } else {
        const data = await res.json();
        alert(data.error || 'Duyệt xuất bản thất bại.');
      }
    } catch (err) {
      alert('Lỗi kết nối.');
    }
  };

  if (loading || !video) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-sm text-ink-muted-48">
        Đang tải chi tiết dự án video...
      </div>
    );
  }

  // Phân quyền tương tác
  const activeRole = currentUser?.activeRole;
  const isCreator = activeRole === 'content_creator' && currentUser?.id === video.creatorId;
  const isEditor = activeRole === 'editor' && currentUser?.id === video.assignedEditorId;
  const isDesigner = activeRole === 'designer';
  const isManager = activeRole === 'content_manager';

  const getVideoStatusForRole = (v: any) => {
    if (v.status === 'published') return 'published';
    
    if (activeRole === 'editor') {
      if (!v.assignedEditorId) return 'info_pending';
      const hasUnresolved = v.feedbacks.some((f: any) => !f.isResolved);
      if (hasUnresolved) return 'feedback';
      if (v.videoStatus === 'done') return 'ready_to_publish';
      return 'in_progress';
    }
    
    if (activeRole === 'designer') {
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

  // Điều kiện để CM đăng video: các nhánh Done và tất cả feedback đều Resolved
  const hasUnresolvedFeedbacks = video.feedbacks.some(f => !f.isResolved);
  const allBranchesDone = platform === 'tiktok'
    ? video.titleStatus === 'done' && video.videoStatus === 'done'
    : video.titleStatus === 'done' && video.thumbnailStatus === 'done' && video.videoStatus === 'done';
  const canPublish = allBranchesDone && !hasUnresolvedFeedbacks && video.status === 'ready_to_publish';

  const roleStatus = getVideoStatusForRole(video);

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      {/* Title & Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-divider-soft pb-5">
        <div>
          <button
            onClick={() => router.push('/')}
            className="text-xs text-primary hover:underline font-medium mb-3 inline-flex items-center gap-1 active-scale"
          >
            ← Quay lại Dashboard
          </button>
          <h1 className="text-xl font-semibold text-ink font-apple-display tracking-tight leading-tight flex items-center gap-2 flex-wrap">
            <span>{video.titleText || 'Dự án chưa đặt tên chính thức'}</span>
            <span
              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold text-white uppercase tracking-wider transition-colors duration-200"
              style={{ backgroundColor: getChannelInfo(video.channelSlug).color }}
            >
              {getChannelInfo(video.channelSlug).name}
            </span>
          </h1>
          <div className="flex items-center gap-3 text-xs text-ink-muted-48 mt-1 font-apple-text">
            <span>Tạo bởi: <strong>{video.creator.fullName}</strong></span>
            <span>•</span>
            <span>Tháng: <strong>{video.monthCycle.replace('-', '/')}</strong></span>
            <span>•</span>
            <span>Nguồn file: <strong>Option {video.rawFileSource === 'physical_card' ? 'A (Thẻ vật lý)' : 'B (Google Drive)'}</strong></span>
          </div>
        </div>

        {/* Status Badge & CM Publish button */}
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border ${STATUS_COLORS[roleStatus]}`}>
            {getStatusLabel(roleStatus, activeRole)}
          </span>

          {isManager && video.status !== 'published' && (
            <Button
              onClick={handlePublishVideo}
              disabled={!canPublish}
              variant="primary"
              className={!canPublish ? 'opacity-40 cursor-not-allowed' : ''}
            >
              Upload Video
            </Button>
          )}
        </div>
      </div>

      {/* Editor Assignment details for Option B (Free projects) */}
      {!video.assignedEditorId && (
        <div className="bg-amber-50 border border-amber-250 rounded-lg p-5 flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
          <div className="text-xs text-amber-805 leading-relaxed font-apple-text">
            <h4 className="font-semibold text-sm mb-1 font-apple-display">Dự án chưa có Editor nhận việc!</h4>
            Dự án này được tạo ở chế độ tự do. Các Editor khác có thể click nhận việc để kích hoạt 3 nhánh song song sản xuất.
          </div>
          {activeRole === 'editor' && (
            <Button variant="primary" onClick={handleAcceptVideo}>
              Nhận việc ngay
            </Button>
          )}
        </div>
      )}

      {/* Main 3 Branches Row */}
      {video.assignedEditorId && (
        <div className={`grid grid-cols-1 gap-6 ${
          (activeRole === 'content_creator' || activeRole === 'content_manager')
            ? (platform === 'tiktok' ? 'lg:grid-cols-2' : 'lg:grid-cols-3')
            : 'lg:grid-cols-1'
        }`}>
          
          {/* Nhánh 1: Title (Do Content Creator làm) */}
          {(activeRole === 'content_creator' || activeRole === 'content_manager') && (
            <div className="bg-canvas border border-divider-soft rounded-lg p-5 flex flex-col justify-between shadow-sm min-h-[280px]">
            <div>
              <div className="flex items-center justify-between border-b border-divider-soft pb-3 mb-4">
                <h3 className="text-sm font-semibold text-ink font-apple-display">
                  1. Nhánh Tiêu đề (Title)
                </h3>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${video.titleStatus === 'done' ? 'bg-green-100 text-green-800' : 'bg-zinc-100 text-zinc-500'}`}>
                  {video.titleStatus === 'done' ? 'DONE' : 'TODO'}
                </span>
              </div>

              {/* Title input field */}
              {isCreator && video.status !== 'published' ? (
                <div className="flex flex-col gap-3">
                  <Input
                    placeholder="Nhập tiêu đề video..."
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button variant="pearl" onClick={() => handleSaveTitle('todo')}>
                      Lưu nháp
                    </Button>
                    <Button variant="primary" className="py-1 px-4 text-xs" onClick={() => handleSaveTitle('done')}>
                      Hoàn thành
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4 font-apple-text text-sm">
                  <div className="bg-surface-pearl border border-divider-soft rounded p-3 italic text-ink min-h-[60px]">
                    {video.titleText || '(Chưa điền tiêu đề)'}
                  </div>
                  <p className="text-[10px] text-ink-muted-48">
                    * Chỉ người tạo ({video.creator.fullName}) mới có quyền chỉnh sửa tiêu đề.
                  </p>
                </div>
              )}
            </div>
            
            <div className="text-[10px] text-ink-muted-48 mt-4 pt-3 border-t border-divider-soft">
              Phụ trách: <strong>{video.creator.fullName}</strong>
            </div>
          </div>
          )}

          {/* Nhánh 2: Thumbnail (Do Designer Huy làm) */}
          {platform === 'youtube' && (activeRole === 'content_creator' || activeRole === 'content_manager' || activeRole === 'designer') && (
            <div className="bg-canvas border border-divider-soft rounded-lg p-5 flex flex-col justify-between shadow-sm min-h-[280px]">
            <div>
              <div className="flex items-center justify-between border-b border-divider-soft pb-3 mb-4">
                <h3 className="text-sm font-semibold text-ink font-apple-display">
                  2. Nhánh Thumbnail
                </h3>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${video.thumbnailStatus === 'done' ? 'bg-green-100 text-green-800' : 'bg-zinc-100 text-zinc-500'}`}>
                  {video.thumbnailStatus === 'done' ? 'DONE' : 'TODO'}
                </span>
              </div>

              {/* Brief (Creator edit) */}
              <div className="flex flex-col gap-3">
                {isCreator && !video.briefThumbnail && video.status !== 'published' ? (
                  <div className="flex flex-col gap-2">
                    <TextArea
                      label="Brief mô tả ảnh"
                      placeholder="Mô tả brief Thumbnail..."
                      value={editingBrief}
                      onChange={(e) => setEditingBrief(e.target.value)}
                    />
                    <Button variant="pearl" className="self-start" onClick={handleSaveBrief}>
                      Lưu Brief
                    </Button>
                  </div>
                ) : (
                  <div className="text-xs text-ink-muted-80 font-apple-text flex flex-col gap-1.5">
                    <span className="font-semibold text-[10px] uppercase tracking-wider">Brief Thumbnail:</span>
                    <div className="bg-surface-pearl border border-divider-soft rounded p-2.5 min-h-[50px] whitespace-pre-line text-ink">
                      {video.briefThumbnail || '(Không có brief mô tả)'}
                    </div>
                  </div>
                )}

                {/* Upload Section (Designer Huy) */}
                <div className="mt-3">
                  {isDesigner && video.status !== 'published' ? (
                    <div className="flex flex-col gap-3 bg-surface-pearl border border-divider-soft rounded p-3">
                      <span className="text-[10px] font-semibold text-ink-muted-80 uppercase">Tải lên thiết kế (Ảnh):</span>
                      {video.thumbnailUrl && (
                        <div className="apple-shadow rounded overflow-hidden">
                          <img
                            src={video.thumbnailUrl}
                            alt="Current Thumbnail"
                            className="max-w-full h-auto rounded block mx-auto"
                          />
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleThumbnailUpload}
                        className="hidden"
                      />
                      <Button
                        variant="primary"
                        className="w-full py-2 text-xs"
                        disabled={uploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {uploadingImage ? 'Đang tải lên...' : video.thumbnailUrl ? 'Thay đổi ảnh Thumbnail' : 'Chọn ảnh Thumbnail'}
                      </Button>
                    </div>
                  ) : (
                    video.thumbnailUrl && (
                      <div className="mt-2 apple-shadow rounded overflow-hidden">
                        <img
                          src={video.thumbnailUrl}
                          alt="Thumbnail preview"
                          className="max-w-full h-auto rounded block mx-auto"
                        />
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="text-[10px] text-ink-muted-48 mt-4 pt-3 border-t border-divider-soft">
              Phụ trách: <strong>{video.designer?.fullName || 'Huy Designer'}</strong>
            </div>
          </div>
          )}

          {/* Nhánh Dựng Video (Do Editor làm) */}
          {(activeRole === 'content_creator' || activeRole === 'content_manager' || activeRole === 'editor') && (
            <div className="bg-canvas border border-divider-soft rounded-lg p-5 flex flex-col justify-between shadow-sm min-h-[280px]">
            <div>
              <div className="flex items-center justify-between border-b border-divider-soft pb-3 mb-4">
                <h3 className="text-sm font-semibold text-ink font-apple-display">
                  {platform === 'youtube' ? '3. Nhánh Dựng Video' : '2. Nhánh Dựng Video'}
                </h3>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${video.videoStatus === 'done' ? 'bg-green-100 text-green-800' : 'bg-zinc-100 text-zinc-500'}`}>
                  {video.videoStatus === 'done' ? 'DONE' : 'TODO'}
                </span>
              </div>

              {/* Video URL Upload input (Editor only) */}
              {isEditor && video.status !== 'published' ? (
                <div className="flex flex-col gap-3">
                  <Input
                    label="Link YouTube Unlisted nháp"
                    placeholder="https://youtu.be/..."
                    value={editingYoutubeLink}
                    onChange={(e) => setEditingYoutubeLink(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button variant="pearl" onClick={() => handleSaveVideoLink('todo')}>
                      Lưu nháp
                    </Button>
                    <Button variant="primary" className="py-1 px-4 text-xs" onClick={() => handleSaveVideoLink('done')}>
                      Hoàn thành
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4 text-sm font-apple-text">
                  {video.videoYoutubeLink ? (
                    <div className="flex flex-col gap-2">
                      <a
                        href={video.videoYoutubeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary font-medium hover:underline text-xs flex items-center gap-1 bg-primary/5 border border-primary/10 rounded px-3 py-2 w-fit active-scale"
                      >
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M23.498 6.163a3.003 3.003 0 00-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.516 0-9.387.507a3.003 3.003 0 00-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 002.11 2.11c1.871.507 9.387.507 9.387.507s7.517 0 9.387-.507a3.003 3.003 0 002.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                        </svg>
                        Mở bản dựng nháp YouTube
                      </a>
                      
                      {/* Embed Player */}
                      {video.videoYoutubeLink.includes('youtu') && (
                        <div className="mt-2 rounded overflow-hidden border border-divider-soft aspect-video bg-black">
                          <iframe
                            className="w-full h-full"
                            src={`https://www.youtube.com/embed/${
                              video.videoYoutubeLink.split('/').pop()?.split('?')[0].split('&')[0] || ''
                            }`}
                            title="YouTube unlisted player"
                            allowFullScreen
                          ></iframe>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-surface-pearl border border-divider-soft rounded p-3 text-xs italic text-ink-muted-48">
                      Chưa đính kèm liên kết YouTube
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="text-[10px] text-ink-muted-48 mt-4 pt-3 border-t border-divider-soft">
              Phụ trách: <strong>{video.editor?.fullName || 'Chưa phân công'}</strong>
            </div>
          </div>
          )}
        </div>
      )}

      {/* Row: Feedback & History Log */}
      {video.assignedEditorId && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Section: Feedback & Sửa lỗi (7 cols cho Manager/Creator, 12 cols cho Editor/Designer) */}
          <div className={`${
            (activeRole === 'content_creator' || activeRole === 'content_manager') ? 'lg:col-span-7' : 'lg:col-span-12'
          } bg-canvas border border-divider-soft rounded-lg p-6 shadow-sm flex flex-col gap-6`}>
            <div className="border-b border-divider-soft pb-3 flex items-center justify-between">
              <h2 className="text-md font-semibold text-ink font-apple-display">
                {activeRole === 'editor'
                  ? 'Danh sách lỗi dựng phim (Feedback)'
                  : activeRole === 'designer'
                    ? 'Danh sách lỗi Thumbnail (Feedback)'
                    : 'Danh sách phản hồi lỗi (Feedback)'}
              </h2>
              <span className="text-[10px] bg-red-50 text-red-650 px-2 py-0.5 rounded font-bold border border-red-100">
                {video.feedbacks.filter(f => !f.isResolved).length} lỗi chưa sửa
              </span>
            </div>

            {/* Form tạo Feedback (Chỉ Creator / Manager) */}
            {(isCreator || isManager) && video.status !== 'published' && (
              <form onSubmit={handleAddFeedback} className="flex flex-col gap-4 bg-surface-pearl border border-divider-soft rounded-lg p-4">
                <span className="text-[10px] font-semibold text-ink-muted-80 uppercase tracking-wide">
                  Gửi yêu cầu sửa lỗi mới
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-3">
                  <span className="text-xs text-ink font-medium">Nhánh xảy ra lỗi:</span>
                  <div className="sm:col-span-2">
                    <Select
                      options={platform === 'youtube' ? [
                        { value: 'title', label: 'Nhánh 1: Tiêu đề (Title)' },
                        { value: 'thumbnail', label: 'Nhánh 2: Thumbnail' },
                        { value: 'video', label: 'Nhánh 3: Dựng Video' },
                      ] : [
                        { value: 'title', label: 'Nhánh 1: Tiêu đề (Title)' },
                        { value: 'video', label: 'Nhánh 2: Dựng Video' },
                      ]}
                      value={feedbackBranch}
                      onChange={(e) => setFeedbackBranch(e.target.value as any)}
                      disabled={submittingFeedback}
                    />
                  </div>
                </div>

                <TextArea
                  placeholder="Nhập chi tiết bình luận lỗi cần sửa..."
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  disabled={submittingFeedback}
                  className="min-h-[70px]"
                />

                <Button
                  type="submit"
                  variant="primary"
                  className="self-end py-1.5 px-5 text-xs font-semibold"
                  disabled={submittingFeedback || !feedbackComment.trim()}
                >
                  {submittingFeedback ? 'Đang gửi...' : 'Gửi yêu cầu'}
                </Button>
              </form>
            )}

            {/* List Feedbacks */}
            <div className="flex flex-col gap-3 overflow-y-auto max-h-[400px]">
              {video.feedbacks.length === 0 ? (
                <div className="text-center py-10 text-xs text-ink-muted-48 italic select-none">
                  Chưa có phản hồi lỗi nào được ghi nhận.
                </div>
              ) : (
                video.feedbacks.map((f) => {
                  // Chỉ hiển thị checkbox cho đúng người chịu trách nhiệm, hoặc cho phép tích tự do theo spec.
                  // Spec: "Editor/Designer sửa xong thì tích "V" để đánh dấu hoàn thành."
                  // Nên ta cho phép Editor sửa video được tích nhánh video, Designer tích nhánh thumbnail, Content tích nhánh title.
                  // Hoặc cho phép tích tự do. Ta cho tích tự do nhưng phân biệt quyền cho đúng nghiệp vụ.
                  const isRoleResponsible = 
                    (f.branch === 'video' && isEditor) ||
                    (f.branch === 'thumbnail' && isDesigner) ||
                    (f.branch === 'title' && isCreator) ||
                    isManager; // Manager được tích tất cả

                  return (
                    <div
                      key={f.id}
                      className={`flex gap-4 items-start p-4 border rounded-md transition-all ${
                        f.isResolved
                          ? 'bg-zinc-50 border-zinc-150 text-ink-muted-48'
                          : 'bg-red-50/20 border-red-100 text-ink'
                      }`}
                    >
                      {/* Checkbox "V" */}
                      <input
                        type="checkbox"
                        checked={f.isResolved}
                        onChange={() => handleToggleResolveFeedback(f.id, f.isResolved)}
                        disabled={!isRoleResponsible || video.status === 'published'}
                        className="w-4 h-4 rounded-sm border-hairline mt-0.5 accent-green-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      />

                      {/* Content */}
                      <div className="flex-1 flex flex-col gap-1.5 text-xs font-apple-text">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold bg-red-100 text-red-800 px-2 py-0.5 rounded text-[9px] uppercase tracking-wider">
                            Lỗi: {f.branch.toUpperCase()}
                          </span>
                          <span className="text-[10px] text-ink-muted-48">
                            bởi {f.creator.fullName} • {new Date(f.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <p className={`text-[12px] leading-relaxed whitespace-pre-wrap ${f.isResolved ? 'line-through text-zinc-400' : ''}`}>
                          {f.comment}
                        </p>

                        {/* Resolver Info */}
                        {f.isResolved && f.resolver && (
                          <div className="text-[9px] text-green-700 font-semibold mt-1">
                            ✓ Đã sửa bởi {f.resolver.fullName} lúc {f.resolvedAt ? new Date(f.resolvedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Section: Lịch sử Hành động (5 cols) - Chỉ hiển thị cho Manager/Creator */}
          {(activeRole === 'content_creator' || activeRole === 'content_manager') && (
            <div className="lg:col-span-5 bg-canvas border border-divider-soft rounded-lg p-6 shadow-sm flex flex-col gap-4">
            <h2 className="text-md font-semibold text-ink font-apple-display border-b border-divider-soft pb-3">
              Lịch sử chỉnh sửa
            </h2>

            <div className="overflow-y-auto max-h-[480px] flex flex-col gap-4 pr-1 font-apple-text text-xs">
              {video.historyLogs.length === 0 ? (
                <div className="text-center py-10 text-xs text-ink-muted-48 italic select-none">
                  Chưa có hoạt động nào được ghi nhận.
                </div>
              ) : (
                video.historyLogs.map((log, idx) => (
                  <div key={log.id} className="relative flex gap-3 pb-4">
                    {/* Timeline line connecting points */}
                    {idx !== video.historyLogs.length - 1 && (
                      <span className="absolute left-[5px] top-4 -bottom-4 w-[1px] bg-divider-soft"></span>
                    )}
                    
                    {/* Circle dot marker */}
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 mt-1 flex-shrink-0 z-10"></span>
                    
                    <div className="flex-1 flex flex-col gap-0.5">
                      <span className="text-[10px] text-ink-muted-48">
                        {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(log.createdAt).toLocaleDateString()}
                      </span>
                      <p className="text-ink leading-relaxed font-normal">
                        {log.details}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
}
