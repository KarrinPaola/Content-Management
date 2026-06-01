'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Vui lòng nhập tên đăng nhập và mật khẩu.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push('/');
        router.refresh();
      } else {
        setError(data.error || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
      }
    } catch (err) {
      setError('Đã xảy ra lỗi kết nối đến máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-canvas-parchment flex items-center justify-center p-4">
      <div className="w-full max-w-[380px] bg-canvas border border-divider-soft rounded-lg px-8 py-10 flex flex-col items-center">
        {/* Apple Logo SVG or Text */}
        <div className="text-3xl font-semibold tracking-tight text-ink font-apple-display mb-2 select-none">
          
        </div>
        
        <h1 className="text-xl font-semibold text-ink font-apple-display text-center mb-1">
          Đăng nhập nội bộ
        </h1>
        <p className="text-xs text-ink-muted-48 font-apple-text text-center mb-8">
          Hệ thống quản lý quy trình sản xuất video
        </p>

        <form onSubmit={handleLogin} className="w-full flex flex-col gap-4">
          <Input
            type="text"
            label="Tên đăng nhập"
            placeholder="Tên tài khoản..."
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            autoFocus
          />

          <Input
            type="password"
            label="Mật khẩu"
            placeholder="Mật khẩu..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />

          {error && (
            <div className="text-xs text-red-600 font-apple-text px-2 py-1 bg-red-50 border border-red-100 rounded-sm">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            className="w-full mt-4"
            disabled={loading}
          >
            {loading ? 'Đang xác thực...' : 'Đăng nhập'}
          </Button>
        </form>

        <div className="mt-8 text-center text-[10px] text-ink-muted-48 leading-relaxed font-apple-text select-none">
          Sử dụng tài khoản nội bộ do quản lý cấp phát.
          <br />
          Bản quyền thuộc về YouTube Production Team.
        </div>
      </div>
    </main>
  );
}
