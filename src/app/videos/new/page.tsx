'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { Input, TextArea, Select } from '@/components/Input';

interface Editor {
  id: number;
  fullName: string;
  username: string;
}

export default function NewVideoPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [editors, setEditors] = useState<Editor[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [platform, setPlatform] = useState<'youtube' | 'tiktok'>('youtube');
  const [titleText, setTitleText] = useState('');
  const [briefThumbnail, setBriefThumbnail] = useState('');
  const [rawFileSource, setRawFileSource] = useState<'physical_card' | 'google_drive'>('physical_card');
  const [googleDriveLink, setGoogleDriveLink] = useState('');
  const [editorId, setEditorId] = useState('');
  const [isFreeDraft, setIsFreeDraft] = useState(false);
  const [youtubeChannels, setYoutubeChannels] = useState<{ id: number; name: string; slug: string; color: string }[]>([]);
  const [tiktokChannels, setTiktokChannels] = useState<{ id: number; name: string; slug: string; color: string }[]>([]);
  const [channelSlug, setChannelSlug] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        // Kiểm tra quyền và tải danh sách Editors
        const authRes = await fetch('/api/auth/me');
        if (!authRes.ok) {
          router.push('/login');
          return;
        }
        const me = await authRes.json();
        if (me.activeRole !== 'content_creator') {
          router.push('/');
          return;
        }

        // Tải danh sách Kênh YouTube và TikTok
        const channelsRes = await fetch('/api/admin/channels');
        if (channelsRes.ok) {
          const channelsData = await channelsRes.json();
          setYoutubeChannels(channelsData.youtube || []);
          setTiktokChannels(channelsData.tiktok || []);
          const defaultList = platform === 'youtube' ? (channelsData.youtube || []) : (channelsData.tiktok || []);
          if (defaultList.length > 0) {
            setChannelSlug(defaultList[0].slug);
          }
        }

        const editorsRes = await fetch('/api/editors');
        if (editorsRes.ok) {
          const data = await editorsRes.json();
          setEditors(data);
          if (data.length > 0) {
            setEditorId(data[0].id.toString());
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [router]);

  // Đồng bộ channelSlug khi đổi platform
  useEffect(() => {
    const activeList = platform === 'youtube' ? youtubeChannels : tiktokChannels;
    if (activeList.length > 0) {
      setChannelSlug(activeList[0].slug);
    } else {
      setChannelSlug('');
    }
  }, [platform, youtubeChannels, tiktokChannels]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (rawFileSource === 'google_drive' && !isFreeDraft && !googleDriveLink) {
      setError('Vui lòng điền liên kết Google Drive chứa file raw.');
      return;
    }

    if (!isFreeDraft && !editorId) {
      setError('Vui lòng chọn Editor được chỉ định.');
      return;
    }

    if (!channelSlug) {
      setError('Vui lòng chọn Kênh.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titleText: titleText.trim(),
          briefThumbnail: platform === 'youtube' ? briefThumbnail.trim() : null,
          rawFileSource,
          googleDriveLink: rawFileSource === 'google_drive' ? googleDriveLink.trim() : null,
          editorId: isFreeDraft ? null : editorId,
          isFreeDraft,
          channelSlug,
          platform,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        router.push('/');
        router.refresh();
      } else {
        setError(data.error || 'Khởi tạo thẻ video thất bại.');
      }
    } catch (err) {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-sm text-ink-muted-48">
        Đang chuẩn bị form khởi tạo...
      </div>
    );
  }

  const editorOptions = editors.map((ed) => ({
    value: ed.id.toString(),
    label: `${ed.fullName} (@${ed.username})`,
  }));

  return (
    <div className="max-w-xl mx-auto bg-canvas border border-divider-soft rounded-lg p-8 shadow-sm animate-in fade-in duration-300">
      {/* Back button link */}
      <button
        onClick={() => router.push('/')}
        className="text-xs text-primary hover:underline font-medium mb-6 inline-flex items-center gap-1 active-scale"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Quay lại dự án
      </button>

      <h1 className="text-xl font-semibold text-ink font-apple-display tracking-tight mb-2">
        Khởi tạo thẻ video mới
      </h1>
      <p className="text-xs text-ink-muted-48 font-apple-text mb-8">
        Tạo thẻ sau khi đã hoàn thành khâu quay A-roll thực tế.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Platform Selector */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-ink-muted-80 font-apple-display tracking-wide uppercase px-2">
            Nền tảng Video
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPlatform('youtube')}
              disabled={submitting}
              className={`py-3 px-4 rounded-md text-xs font-semibold border text-center transition-all cursor-pointer active-scale ${
                platform === 'youtube'
                  ? 'border-primary text-primary bg-primary/5'
                  : 'border-hairline text-ink bg-transparent hover:bg-surface-pearl'
              }`}
            >
              YouTube
            </button>
            <button
              type="button"
              onClick={() => setPlatform('tiktok')}
              disabled={submitting}
              className={`py-3 px-4 rounded-md text-xs font-semibold border text-center transition-all cursor-pointer active-scale ${
                platform === 'tiktok'
                  ? 'border-primary text-primary bg-primary/5'
                  : 'border-hairline text-ink bg-transparent hover:bg-surface-pearl'
              }`}
            >
              TikTok
            </button>
          </div>
        </div>

        {/* Channel Select */}
        <Select
          label={platform === 'youtube' ? 'Kênh YouTube (Xác định từ đầu)' : 'Kênh TikTok (Xác định từ đầu)'}
          options={(platform === 'youtube' ? youtubeChannels : tiktokChannels).map((c) => ({ value: c.slug, label: c.name }))}
          value={channelSlug}
          onChange={(e) => setChannelSlug(e.target.value)}
          disabled={submitting}
          error={(platform === 'youtube' ? youtubeChannels : tiktokChannels).length === 0 ? 'Chưa có kênh nào được cấu hình, vui lòng báo Admin tạo kênh.' : undefined}
        />

        {/* Video Title */}
        <Input
          type="text"
          label="Tiêu đề Video dự kiến (Nhánh 1)"
          placeholder="Nhập tiêu đề video hoặc để trống nhập sau..."
          value={titleText}
          onChange={(e) => setTitleText(e.target.value)}
          disabled={submitting}
        />

        {/* Brief Thumbnail (YouTube only) */}
        {platform === 'youtube' && (
          <TextArea
            label="Brief mô tả thiết kế Thumbnail (Nhánh 2)"
            placeholder="Ví dụ: Thiết kế thumbnail tông màu neon, chủ đề chính là AI Coding, hình ảnh nổi bật..."
            value={briefThumbnail}
            onChange={(e) => setBriefThumbnail(e.target.value)}
            disabled={submitting}
          />
        )}

        {/* Raw File Source */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-ink-muted-80 font-apple-display tracking-wide uppercase px-2">
            Nguồn lưu trữ File Raw
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setRawFileSource('physical_card');
                setIsFreeDraft(false); // Thẻ vật lý ko được để tự do
              }}
              disabled={submitting}
              className={`py-3 px-4 rounded-md text-xs font-medium border text-center transition-all active-scale ${
                rawFileSource === 'physical_card'
                  ? 'border-primary text-primary bg-primary/5'
                  : 'border-hairline text-ink bg-transparent hover:bg-surface-pearl'
              }`}
            >
              Option A: Thẻ nhớ vật lý
            </button>
            <button
              type="button"
              onClick={() => setRawFileSource('google_drive')}
              disabled={submitting}
              className={`py-3 px-4 rounded-md text-xs font-medium border text-center transition-all active-scale ${
                rawFileSource === 'google_drive'
                  ? 'border-primary text-primary bg-primary/5'
                  : 'border-hairline text-ink bg-transparent hover:bg-surface-pearl'
              }`}
            >
              Option B: Quay ngoài studio
            </button>
          </div>
        </div>

        {/* Option A specific: Physical Card Editor Assignment */}
        {rawFileSource === 'physical_card' && (
          <Select
            label="Editor nhận thẻ vật lý (Bắt buộc)"
            options={editorOptions}
            value={editorId}
            onChange={(e) => setEditorId(e.target.value)}
            disabled={submitting}
          />
        )}

        {/* Option B specific: Google Drive Raw link + Assignment/Free Draft */}
        {rawFileSource === 'google_drive' && (
          <div className="flex flex-col gap-4 bg-surface-pearl border border-divider-soft rounded-lg p-4">
            {/* Free Draft Checkbox */}
            <label className="flex items-center gap-2.5 text-xs text-ink font-apple-text cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isFreeDraft}
                onChange={(e) => setIsFreeDraft(e.target.checked)}
                disabled={submitting}
                className="w-4 h-4 rounded border-hairline accent-primary cursor-pointer"
              />
              Đây là bài quay tự do (Editor tự nhận việc)
            </label>

            {/* Google Drive Link */}
            <Input
              type="url"
              label="Đường dẫn Google Drive chứa raw file"
              placeholder="https://drive.google.com/drive/folders/..."
              value={googleDriveLink}
              onChange={(e) => setGoogleDriveLink(e.target.value)}
              disabled={submitting}
            />

            {/* Editor Dropdown (only if not free draft) */}
            {!isFreeDraft && (
              <Select
                label="Chỉ định Editor dựng video"
                options={editorOptions}
                value={editorId}
                onChange={(e) => setEditorId(e.target.value)}
                disabled={submitting}
              />
            )}
          </div>
        )}

        {error && (
          <div className="text-xs text-red-650 font-apple-text px-2 py-1.5 bg-red-50 border border-red-100 rounded-sm">
            {error}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          className="w-full mt-4"
          disabled={submitting}
        >
          {submitting ? 'Đang khởi tạo thẻ...' : 'Khởi tạo thẻ video'}
        </Button>
      </form>
    </div>
  );
}
