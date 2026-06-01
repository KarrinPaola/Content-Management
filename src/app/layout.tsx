import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hệ thống Quản lý Quy trình YouTube',
  description: 'Hệ thống quản lý workflow sản xuất video YouTube nội bộ',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full bg-canvas-parchment text-ink flex flex-col font-apple-text">
        {user ? (
          <>
            <Navbar user={user} />
            <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8">
              {children}
            </main>
          </>
        ) : (
          <>{children}</>
        )}
      </body>
    </html>
  );
}
