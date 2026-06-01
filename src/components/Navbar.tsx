'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

interface User {
  id: number;
  username: string;
  fullName: string;
  roles: string;
  activeRole: string;
}

interface Notification {
  id: number;
  message: string;
  videoId: number;
  createdAt: string;
}

interface NavbarProps {
  user: User;
}

const ROLE_LABELS: Record<string, string> = {
  content_creator: 'Content Creator',
  editor: 'Editor',
  designer: 'Designer',
  content_manager: 'Content Manager',
};

export function Navbar({ user }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showNotifyDropdown, setShowNotifyDropdown] = useState(false);
  
  const roleRef = useRef<HTMLDivElement>(null);
  const notifyRef = useRef<HTMLDivElement>(null);

  const availableRoles = user.roles.split(',');

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000); // Tự động cập nhật mỗi 15 giây
    return () => clearInterval(interval);
  }, []);

  // Handle click outside to close dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (roleRef.current && !roleRef.current.contains(event.target as Node)) {
        setShowRoleDropdown(false);
      }
      if (notifyRef.current && !notifyRef.current.contains(event.target as Node)) {
        setShowNotifyDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle Switch Role
  const handleSwitchRole = async (role: string) => {
    if (role === user.activeRole) return;
    try {
      const res = await fetch('/api/auth/switch-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        setShowRoleDropdown(false);
        router.refresh();
      }
    } catch (err) {
      console.error('Failed to switch role', err);
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        router.push('/login');
        router.refresh();
      }
    } catch (err) {
      console.error('Failed to logout', err);
    }
  };

  // Mark notification as read
  const markAsRead = async (id?: number) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id }),
      });
      if (res.ok) {
        if (id) {
          setNotifications(prev => prev.filter(n => n.id !== id));
        } else {
          setNotifications([]);
        }
      }
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full flex flex-col">
      {/* Tầng 1: Global Nav (Đen) */}
      <div className="bg-surface-black text-white h-11 flex items-center justify-between px-6 font-apple-text text-xs border-b border-zinc-900 select-none">
        {/* Left: Logo & Title */}
        <div className="flex items-center gap-6">
          <Link href="/" className="text-sm font-semibold hover:text-primary-on-dark transition-colors duration-200">
             YT-Workflow
          </Link>
          <div className="hidden md:flex items-center gap-4 text-zinc-400">
            <span className="h-3 w-px bg-zinc-800"></span>
            <span>Xin chào, <strong className="text-zinc-200 font-medium">{user.fullName}</strong></span>
          </div>
        </div>

        {/* Right: Switch Role, Notifications, Logout */}
        <div className="flex items-center gap-5">
          {/* Switch Role Dropdown */}
          {availableRoles.length > 1 ? (
            <div className="relative" ref={roleRef}>
              <button
                onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-all text-[11px] font-medium"
              >
                Vai trò: <span className="text-primary-on-dark">{ROLE_LABELS[user.activeRole]}</span>
                <svg className="w-3 h-3 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showRoleDropdown && (
                <div className="absolute right-0 mt-1.5 w-48 bg-zinc-900 border border-zinc-800 rounded shadow-xl py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-3 py-1.5 text-[10px] text-zinc-500 font-semibold uppercase tracking-wider border-b border-zinc-800">
                    Chuyển vai trò xem
                  </div>
                  {availableRoles.map((r) => (
                    <button
                      key={r}
                      onClick={() => handleSwitchRole(r)}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors ${
                        r === user.activeRole
                          ? 'text-primary-on-dark font-medium bg-zinc-800'
                          : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                      }`}
                    >
                      {ROLE_LABELS[r]}
                      {r === user.activeRole && (
                        <svg className="w-3.5 h-3.5 text-primary-on-dark" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-[11px] text-zinc-400">
              Vai trò: <span className="text-zinc-200">{ROLE_LABELS[user.activeRole]}</span>
            </div>
          )}

          {/* Notifications Mailbox */}
          <div className="relative" ref={notifyRef}>
            <button
              onClick={() => {
                setShowNotifyDropdown(!showNotifyDropdown);
                if (!showNotifyDropdown) fetchNotifications();
              }}
              className="relative p-1 text-zinc-400 hover:text-white transition-colors"
            >
              <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {notifications.length > 0 && (
                <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-zinc-950"></span>
              )}
            </button>

            {showNotifyDropdown && (
              <div className="absolute right-0 mt-1.5 w-80 bg-zinc-900 border border-zinc-800 rounded shadow-xl py-1 z-50 max-h-96 flex flex-col">
                <div className="px-4 py-2 border-b border-zinc-800 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-zinc-200">Thông báo sửa lỗi</span>
                  {notifications.length > 0 && (
                    <button
                      onClick={() => markAsRead()}
                      className="text-primary-on-dark hover:underline font-medium"
                    >
                      Đánh dấu tất cả đã đọc
                    </button>
                  )}
                </div>
                <div className="overflow-y-auto flex-1 max-h-72">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-zinc-500 text-xs">
                      Không có thông báo lỗi mới.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className="px-4 py-3 border-b border-zinc-800 hover:bg-zinc-800 transition-colors flex flex-col gap-1 cursor-pointer"
                        onClick={() => {
                          markAsRead(n.id);
                          router.push(`/videos/${n.videoId}`);
                          setShowNotifyDropdown(false);
                        }}
                      >
                        <p className="text-zinc-300 text-[11px] leading-relaxed">
                          {n.message}
                        </p>
                        <span className="text-[9px] text-zinc-500">
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(n.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Logout button */}
          <button
            onClick={handleLogout}
            className="text-zinc-400 hover:text-red-400 transition-colors"
          >
            Đăng xuất
          </button>
        </div>
      </div>

      {/* Tầng 2: Sub Nav (Frosted Glass) */}
      <div className="frosted-glass h-[52px] border-b border-divider-soft flex items-center justify-between px-6 shadow-sm select-none">
        {/* Left: Category Title */}
        <div className="flex items-center gap-5">
          <Link href="/" className="text-lg font-semibold tracking-tight text-ink font-apple-display hover:text-primary transition-colors">
            YouTube Production
          </Link>
          <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 rounded-pill px-2 py-0.5 font-semibold font-apple-display tracking-wider uppercase">
            {ROLE_LABELS[user.activeRole]} Mode
          </span>
        </div>

        {/* Right: Navigation Links & Actions */}
        <div className="flex items-center gap-6">
          <nav className="flex items-center gap-5 text-sm font-apple-text">
            <Link
              href="/"
              className={`transition-colors py-1 border-b-2 ${
                pathname === '/' ? 'text-primary border-primary font-medium' : 'text-ink-muted-80 border-transparent hover:text-ink'
              }`}
            >
              Dự án
            </Link>
            
            {user.activeRole === 'content_manager' && (
              <Link
                href="/reports"
                className={`transition-colors py-1 border-b-2 ${
                  pathname.startsWith('/reports') ? 'text-primary border-primary font-medium' : 'text-ink-muted-80 border-transparent hover:text-ink'
                }`}
              >
                Bảng tính công
              </Link>
            )}

            {user.activeRole === 'content_manager' && (
              <Link
                href="/admin"
                className={`transition-colors py-1 border-b-2 ${
                  pathname.startsWith('/admin') ? 'text-primary border-primary font-medium' : 'text-ink-muted-80 border-transparent hover:text-ink'
                }`}
              >
                Nhân sự
              </Link>
            )}
          </nav>

          {/* Action Button */}
          {user.activeRole === 'content_creator' && (
            <div className="flex items-center pl-4 border-l border-divider-soft">
              <Link
                href="/videos/new"
                className="bg-primary text-white rounded-pill px-4 py-1.5 text-xs font-semibold hover:bg-primary-focus active-scale transition-all"
              >
                + Tạo video mới
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
