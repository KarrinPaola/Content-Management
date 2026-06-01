'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface UserReport {
  userId: number;
  fullName: string;
  username: string;
  roles: string;
  titlesCount: number;
  thumbnailsCount: number;
  videosCount: number;
  publishedCount: number;
  totalPoints: number;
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

export default function ReportsPage() {
  const router = useRouter();
  const [selectedMonth, setSelectedMonth] = useState('');
  const [reports, setReports] = useState<UserReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthsList, setMonthsList] = useState<string[]>([]);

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
    setMonthsList(list.reverse());
  }, []);

  // Tải báo cáo
  useEffect(() => {
    if (!selectedMonth) return;

    const loadReports = async () => {
      setLoading(true);
      try {
        const authRes = await fetch('/api/auth/me');
        if (!authRes.ok) {
          router.push('/login');
          return;
        }
        const meData = await authRes.json();
        if (meData.activeRole !== 'content_manager') {
          router.push('/');
          return;
        }

        const res = await fetch(`/api/reports?monthCycle=${selectedMonth}`);
        if (res.ok) {
          const data = await res.json();
          // Sắp xếp người có điểm cao nhất lên đầu
          data.sort((a: UserReport, b: UserReport) => b.totalPoints - a.totalPoints);
          setReports(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadReports();
  }, [selectedMonth, router]);

  if (loading && reports.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-sm text-ink-muted-48">
        Đang tải báo cáo tính công...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8 animate-in fade-in duration-300">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-divider-soft pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-ink font-apple-display tracking-tight">
            Bảng Tính Công Nhân Sự
          </h1>
          <p className="text-xs text-ink-muted-48 font-apple-text mt-1">
            Tổng hợp và tính điểm hiệu suất hoàn thành sản phẩm theo tháng.
          </p>
        </div>

        {/* Month Selector Filter */}
        <div className="flex items-center gap-3 self-start sm:self-center">
          <span className="text-xs text-ink-muted-80 font-semibold font-apple-display uppercase tracking-wider">
            Chọn chu kỳ:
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

      {/* Reports Table container */}
      <div className="bg-canvas border border-divider-soft rounded-lg overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-divider-soft flex justify-between items-center">
          <h2 className="text-md font-semibold text-ink font-apple-display">
            Thống kê công việc hoàn thành ({selectedMonth.replace('-', '/')})
          </h2>
          <span className="text-[10px] text-ink-muted-48 font-apple-text">
            * 1 đầu việc hoàn thành = 1 điểm tích lũy
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-apple-text text-xs border-collapse">
            <thead>
              <tr className="bg-surface-pearl text-ink-muted-80 font-semibold border-b border-divider-soft select-none">
                <th className="px-6 py-3.5">Họ và Tên (Nhân sự)</th>
                <th className="px-6 py-3.5 text-center">Tiêu đề (Title)</th>
                <th className="px-6 py-3.5 text-center">Ảnh (Thumbnail)</th>
                <th className="px-6 py-3.5 text-center">Dựng Video</th>
                <th className="px-6 py-3.5 text-center">Xuất bản (Publish)</th>
                <th className="px-6 py-3.5 text-right font-bold text-ink">Tổng điểm tích lũy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider-soft">
              {reports.map((report) => (
                <tr key={report.userId} className="hover:bg-surface-pearl/40 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="font-semibold text-ink">{report.fullName}</span>
                      <div className="flex flex-wrap gap-1">
                        {report.roles.split(',').map((r) => (
                          <span
                            key={r}
                            className={`px-1.5 py-0.2 rounded text-[8px] font-semibold tracking-wide uppercase ${ROLE_BADGES[r]}`}
                          >
                            {ROLE_LABELS[r]}
                          </span>
                        ))}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center font-medium text-ink-muted-80">
                    {report.titlesCount > 0 ? (
                      <span className="text-primary bg-blue-50/50 px-2 py-0.5 rounded-full">{report.titlesCount}</span>
                    ) : (
                      <span className="text-zinc-350">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center font-medium text-ink-muted-80">
                    {report.thumbnailsCount > 0 ? (
                      <span className="text-amber-800 bg-amber-50/50 px-2 py-0.5 rounded-full">{report.thumbnailsCount}</span>
                    ) : (
                      <span className="text-zinc-350">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center font-medium text-ink-muted-80">
                    {report.videosCount > 0 ? (
                      <span className="text-zinc-800 bg-zinc-150/50 px-2 py-0.5 rounded-full">{report.videosCount}</span>
                    ) : (
                      <span className="text-zinc-350">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center font-medium text-ink-muted-80">
                    {report.publishedCount > 0 ? (
                      <span className="text-green-700 bg-green-50/50 px-2 py-0.5 rounded-full">{report.publishedCount}</span>
                    ) : (
                      <span className="text-zinc-350">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-sm text-ink font-apple-display">
                    {report.totalPoints > 0 ? (
                      <span className="text-primary">{report.totalPoints}</span>
                    ) : (
                      <span className="text-zinc-300 font-normal">0</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
