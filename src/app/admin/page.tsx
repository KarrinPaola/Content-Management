'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { Input, Select } from '@/components/Input';

interface User {
  id: number;
  username: string;
  fullName: string;
  roles: string;
  activeRole: string;
  createdAt: string;
}

const ROLE_LABELS: Record<string, string> = {
  content_creator: 'Content Creator',
  editor: 'Editor',
  designer: 'Designer',
  content_manager: 'Content Manager',
};

const ROLE_BADGES: Record<string, string> = {
  content_creator: 'bg-blue-50 text-primary border border-blue-100',
  editor: 'bg-zinc-100 text-zinc-800 border border-zinc-200',
  designer: 'bg-amber-50 text-amber-800 border border-amber-200',
  content_manager: 'bg-stone-900 text-stone-100 border border-stone-850',
};

export default function AdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'channels'>('users');

  // User Form State
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const [youtubeChannels, setYoutubeChannels] = useState<{ id: number; name: string; slug: string; color: string; creator?: { fullName: string } | null }[]>([]);
  const [tiktokChannels, setTiktokChannels] = useState<{ id: number; name: string; slug: string; color: string; creator?: { fullName: string } | null }[]>([]);
  const [newChannelPlatform, setNewChannelPlatform] = useState<'youtube' | 'tiktok'>('youtube');
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelSlug, setNewChannelSlug] = useState('');
  const [newChannelColor, setNewChannelColor] = useState('#0066cc');
  const [newChannelCreatorId, setNewChannelCreatorId] = useState('');
  const [channelFormError, setChannelFormError] = useState('');
  const [channelFormSuccess, setChannelFormSuccess] = useState('');
  const [channelFormLoading, setChannelFormLoading] = useState(false);

  useEffect(() => {
    // 1. Kiểm tra xác thực người dùng
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        const userRes = await fetch('/api/admin/users');
        if (userRes.status === 401) {
          router.push('/login');
          return;
        }
        if (userRes.status === 403) {
          router.push('/');
          return;
        }

        const data = await userRes.json();
        setUsers(data);

        // Load channels
        const channelsRes = await fetch('/api/admin/channels');
        if (channelsRes.ok) {
          const channelsData = await channelsRes.json();
          setYoutubeChannels(channelsData.youtube || []);
          setTiktokChannels(channelsData.tiktok || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, [router]);

  const handleRoleCheckboxChange = (role: string) => {
    if (selectedRoles.includes(role)) {
      setSelectedRoles(prev => prev.filter(r => r !== role));
    } else {
      setSelectedRoles(prev => [...prev, role]);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!fullName || !username || !password) {
      setFormError('Vui lòng điền đầy đủ Họ tên, Tên đăng nhập và Mật khẩu.');
      return;
    }

    if (selectedRoles.length === 0) {
      setFormError('Vui lòng chọn ít nhất một vai trò.');
      return;
    }

    setFormLoading(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          username: username.toLowerCase().trim(),
          password,
          roles: selectedRoles.join(','),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setFormSuccess('Cấp phát tài khoản thành công!');
        setFullName('');
        setUsername('');
        setPassword('');
        setSelectedRoles([]);
        // Refresh danh sách
        const refreshRes = await fetch('/api/admin/users');
        if (refreshRes.ok) {
          setUsers(await refreshRes.json());
        }
      } else {
        setFormError(data.error || 'Cấp phát tài khoản thất bại.');
      }
    } catch (err) {
      setFormError('Lỗi kết nối server.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa tài khoản này? Thao tác này không thể hoàn tác.')) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(prev => prev.filter(u => u.id !== id));
      } else {
        alert(data.error || 'Không thể xóa người dùng.');
      }
    } catch (err) {
      console.error(err);
      alert('Lỗi kết nối khi xóa.');
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setChannelFormError('');
    setChannelFormSuccess('');

    if (!newChannelName || !newChannelSlug || !newChannelColor) {
      setChannelFormError('Vui lòng điền đầy đủ tên kênh, slug và mã màu.');
      return;
    }

    setChannelFormLoading(true);
    try {
      const res = await fetch('/api/admin/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newChannelName.trim(),
          slug: newChannelSlug.trim(),
          color: newChannelColor.trim(),
          platform: newChannelPlatform,
          creatorId: newChannelCreatorId || null,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setChannelFormSuccess('Tạo kênh mới thành công!');
        setNewChannelName('');
        setNewChannelSlug('');
        setNewChannelColor('#0066cc');
        setNewChannelCreatorId('');
        
        // Refresh channel list
        const refreshRes = await fetch('/api/admin/channels');
        if (refreshRes.ok) {
          const freshData = await refreshRes.json();
          setYoutubeChannels(freshData.youtube || []);
          setTiktokChannels(freshData.tiktok || []);
        }
      } else {
        setChannelFormError(data.error || 'Tạo kênh thất bại.');
      }
    } catch (err) {
      setChannelFormError('Lỗi kết nối server.');
    } finally {
      setChannelFormLoading(false);
    }
  };

  const handleDeleteChannel = async (id: number, platform: 'youtube' | 'tiktok') => {
    if (!confirm('Bạn có chắc chắn muốn xóa kênh này? Thao tác này không thể hoàn tác.')) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/channels/${id}?platform=${platform}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        if (platform === 'youtube') {
          setYoutubeChannels(prev => prev.filter(c => c.id !== id));
        } else {
          setTiktokChannels(prev => prev.filter(c => c.id !== id));
        }
      } else {
        alert(data.error || 'Không thể xóa kênh.');
      }
    } catch (err) {
      console.error(err);
      alert('Lỗi kết nối khi xóa kênh.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-sm text-ink-muted-48">
        Đang tải dữ liệu cấu hình...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8 animate-in fade-in duration-300">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-semibold text-ink font-apple-display tracking-tight">
          Quản trị Hệ thống
        </h1>
        <p className="text-sm text-ink-muted-48 font-apple-text mt-1">
          Thiết lập tài khoản nhân sự và danh sách kênh YouTube phân vai.
        </p>
      </div>

      {/* Tab bar (Apple style pills) */}
      <div className="flex bg-surface-pearl border border-divider-soft p-1 rounded-pill w-fit">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-5 py-2 rounded-pill text-xs font-semibold font-apple-display transition-all cursor-pointer ${
            activeTab === 'users'
              ? 'bg-canvas text-ink shadow-sm'
              : 'text-ink-muted-48 hover:text-ink'
          }`}
        >
          Quản lý Nhân sự
        </button>
        <button
          onClick={() => setActiveTab('channels')}
          className={`px-5 py-2 rounded-pill text-xs font-semibold font-apple-display transition-all cursor-pointer ${
            activeTab === 'channels'
              ? 'bg-canvas text-ink shadow-sm'
              : 'text-ink-muted-48 hover:text-ink'
          }`}
        >
          Quản lý Kênh YouTube
        </button>
      </div>

      {activeTab === 'users' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form (4 cols) */}
          <div className="lg:col-span-4 bg-canvas border border-divider-soft rounded-lg p-6 shadow-sm h-fit">
            <h2 className="text-md font-semibold text-ink font-apple-display mb-4">
              Cấp tài khoản mới
            </h2>

            <form onSubmit={handleCreateUser} className="flex flex-col gap-4">
              <Input
                label="Họ và Tên"
                placeholder="Nhập họ tên nhân viên..."
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={formLoading}
              />

              <Input
                label="Tên đăng nhập"
                placeholder="Ví dụ: editor_an..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={formLoading}
              />

              <Input
                type="password"
                label="Mật khẩu ban đầu"
                placeholder="Nhập mật khẩu..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={formLoading}
              />

              {/* Roles Selection */}
              <div className="flex flex-col gap-1.5 mt-1">
                <label className="text-xs font-semibold text-ink-muted-80 font-apple-display tracking-wide uppercase px-2">
                  Vai trò của nhân viên
                </label>
                <div className="flex flex-col gap-2 bg-surface-pearl border border-divider-soft rounded-md p-3">
                  {Object.keys(ROLE_LABELS).map((roleKey) => (
                    <label key={roleKey} className="flex items-center gap-2.5 text-xs text-ink font-apple-text cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={selectedRoles.includes(roleKey)}
                        onChange={() => handleRoleCheckboxChange(roleKey)}
                        disabled={formLoading}
                        className="w-3.5 h-3.5 rounded-sm border-hairline accent-primary cursor-pointer"
                      />
                      {ROLE_LABELS[roleKey]}
                    </label>
                  ))}
                </div>
              </div>

              {formError && (
                <div className="text-xs text-red-650 font-apple-text px-2 py-1.5 bg-red-50 border border-red-100 rounded-sm">
                  {formError}
                </div>
              )}

              {formSuccess && (
                <div className="text-xs text-green-700 font-apple-text px-2 py-1.5 bg-green-50 border border-green-150 rounded-sm">
                  {formSuccess}
                </div>
              )}

              <Button type="submit" variant="primary" className="w-full mt-2" disabled={formLoading}>
                {formLoading ? 'Đang tạo...' : 'Tạo tài khoản'}
              </Button>
            </form>
          </div>

          {/* Right Table (8 cols) */}
          <div className="lg:col-span-8 bg-canvas border border-divider-soft rounded-lg overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-divider-soft">
              <h2 className="text-md font-semibold text-ink font-apple-display">
                Danh sách nhân viên ({users.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-apple-text text-xs border-collapse">
                <thead>
                  <tr className="bg-surface-pearl text-ink-muted-80 font-semibold border-b border-divider-soft">
                    <th className="px-6 py-3">Họ và Tên</th>
                    <th className="px-6 py-3">Tên đăng nhập</th>
                    <th className="px-6 py-3">Vai trò đảm nhận</th>
                    <th className="px-6 py-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider-soft">
                  {users.map((userItem) => (
                    <tr key={userItem.id} className="hover:bg-surface-pearl/40 transition-colors">
                      <td className="px-6 py-4 font-medium text-ink">
                        {userItem.fullName}
                      </td>
                      <td className="px-6 py-4 text-ink-muted-80">
                        {userItem.username}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {userItem.roles.split(',').map((r) => (
                            <span
                              key={r}
                              className={`px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wide uppercase ${ROLE_BADGES[r]}`}
                            >
                              {ROLE_LABELS[r]}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDeleteUser(userItem.id)}
                          className="text-red-500 hover:text-red-700 font-medium hover:underline transition-all"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form: Channel Form (4 cols) */}
          <div className="lg:col-span-4 bg-canvas border border-divider-soft rounded-lg p-6 shadow-sm h-fit">
            <h2 className="text-md font-semibold text-ink font-apple-display mb-4">
              Tạo kênh mới
            </h2>

            <form onSubmit={handleCreateChannel} className="flex flex-col gap-4">
              {/* Platform Selector */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-muted-80 font-apple-display tracking-wide uppercase px-2">
                  Nền tảng
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewChannelPlatform('youtube')}
                    className={`py-2 px-3 rounded-md text-xs font-semibold border text-center transition-all cursor-pointer active-scale ${
                      newChannelPlatform === 'youtube'
                        ? 'border-primary text-primary bg-primary/5'
                        : 'border-hairline text-ink bg-transparent hover:bg-surface-pearl'
                    }`}
                  >
                    YouTube
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewChannelPlatform('tiktok')}
                    className={`py-2 px-3 rounded-md text-xs font-semibold border text-center transition-all cursor-pointer active-scale ${
                      newChannelPlatform === 'tiktok'
                        ? 'border-primary text-primary bg-primary/5'
                        : 'border-hairline text-ink bg-transparent hover:bg-surface-pearl'
                    }`}
                  >
                    TikTok
                  </button>
                </div>
              </div>

              <Input
                label="Tên Kênh"
                placeholder="Ví dụ: Relab, Tuấn Ngọc Đây!..."
                value={newChannelName}
                onChange={(e) => {
                  setNewChannelName(e.target.value);
                  const generated = e.target.value
                    .toLowerCase()
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replace(/đ/g, 'd')
                    .replace(/[^a-z0-9\s-]/g, '')
                    .trim()
                    .replace(/\s+/g, '-');
                  setNewChannelSlug(generated);
                }}
                disabled={channelFormLoading}
              />

              <Input
                label="Slug định danh"
                placeholder="Ví dụ: relab, tuan-ngoc-day..."
                value={newChannelSlug}
                onChange={(e) => setNewChannelSlug(e.target.value)}
                disabled={channelFormLoading}
              />

              {/* Creator Select */}
              <Select
                label="Người phụ trách (Creator)"
                options={[
                  { value: '', label: 'Kênh chung (Tất cả Creator)' },
                  ...users
                    .filter((u) => u.roles.split(',').includes('content_creator'))
                    .map((u) => ({ value: u.id.toString(), label: u.fullName }))
                ]}
                value={newChannelCreatorId}
                onChange={(e) => setNewChannelCreatorId(e.target.value)}
                disabled={channelFormLoading}
              />

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-muted-80 font-apple-display tracking-wide uppercase px-2">
                  Màu sắc Badge Kênh (Mã HEX)
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={newChannelColor}
                    onChange={(e) => setNewChannelColor(e.target.value)}
                    className="w-10 h-10 border border-hairline rounded-md cursor-pointer bg-canvas"
                  />
                  <Input
                    placeholder="#0066cc"
                    value={newChannelColor}
                    onChange={(e) => setNewChannelColor(e.target.value)}
                    disabled={channelFormLoading}
                  />
                </div>
              </div>

              {channelFormError && (
                <div className="text-xs text-red-650 font-apple-text px-2 py-1.5 bg-red-50 border border-red-100 rounded-sm">
                  {channelFormError}
                </div>
              )}

              {channelFormSuccess && (
                <div className="text-xs text-green-700 font-apple-text px-2 py-1.5 bg-green-50 border border-green-150 rounded-sm">
                  {channelFormSuccess}
                </div>
              )}

              <Button type="submit" variant="primary" className="w-full mt-2" disabled={channelFormLoading}>
                {channelFormLoading ? 'Đang tạo...' : 'Tạo Kênh'}
              </Button>
            </form>
          </div>

          {/* Right Table: Channels Lists (8 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* YouTube Channels Table */}
            <div className="bg-canvas border border-divider-soft rounded-lg overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-divider-soft">
                <h2 className="text-md font-semibold text-ink font-apple-display">
                  Kênh YouTube ({youtubeChannels.length})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-apple-text text-xs border-collapse">
                  <thead>
                    <tr className="bg-surface-pearl text-ink-muted-80 font-semibold border-b border-divider-soft">
                      <th className="px-6 py-3">Tên kênh</th>
                      <th className="px-6 py-3">Người phụ trách</th>
                      <th className="px-6 py-3">Slug</th>
                      <th className="px-6 py-3">Màu Badge</th>
                      <th className="px-6 py-3 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider-soft">
                    {youtubeChannels.map((channelItem) => (
                      <tr key={channelItem.id} className="hover:bg-surface-pearl/40 transition-colors">
                        <td className="px-6 py-4 font-medium text-ink flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: channelItem.color }}
                          />
                          {channelItem.name}
                        </td>
                        <td className="px-6 py-4 text-ink-muted-80 font-medium">
                          {channelItem.creator?.fullName || (
                            <span className="bg-primary/5 text-primary px-2 py-0.5 rounded-full text-[10px] font-semibold">
                              Kênh chung
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-ink-muted-80 font-mono">
                          {channelItem.slug}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-semibold text-white"
                            style={{ backgroundColor: channelItem.color }}
                          >
                            {channelItem.color}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDeleteChannel(channelItem.id, 'youtube')}
                            className="text-red-500 hover:text-red-700 font-medium hover:underline transition-all cursor-pointer"
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    ))}
                    {youtubeChannels.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-ink-muted-48">Chưa có kênh YouTube nào.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TikTok Channels Table */}
            <div className="bg-canvas border border-divider-soft rounded-lg overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-divider-soft">
                <h2 className="text-md font-semibold text-ink font-apple-display">
                  Kênh TikTok ({tiktokChannels.length})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-apple-text text-xs border-collapse">
                  <thead>
                    <tr className="bg-surface-pearl text-ink-muted-80 font-semibold border-b border-divider-soft">
                      <th className="px-6 py-3">Tên kênh</th>
                      <th className="px-6 py-3">Người phụ trách</th>
                      <th className="px-6 py-3">Slug</th>
                      <th className="px-6 py-3">Màu Badge</th>
                      <th className="px-6 py-3 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider-soft">
                    {tiktokChannels.map((channelItem) => (
                      <tr key={channelItem.id} className="hover:bg-surface-pearl/40 transition-colors">
                        <td className="px-6 py-4 font-medium text-ink flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: channelItem.color }}
                          />
                          {channelItem.name}
                        </td>
                        <td className="px-6 py-4 text-ink-muted-80 font-medium">
                          {channelItem.creator?.fullName || (
                            <span className="bg-primary/5 text-primary px-2 py-0.5 rounded-full text-[10px] font-semibold">
                              Kênh chung
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-ink-muted-80 font-mono">
                          {channelItem.slug}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-semibold text-white"
                            style={{ backgroundColor: channelItem.color }}
                          >
                            {channelItem.color}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDeleteChannel(channelItem.id, 'tiktok')}
                            className="text-red-500 hover:text-red-700 font-medium hover:underline transition-all cursor-pointer"
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    ))}
                    {tiktokChannels.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-ink-muted-48">Chưa có kênh TikTok nào.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
