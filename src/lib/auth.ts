import { cookies } from 'next/headers';
import { prisma } from './prisma';
import crypto from 'crypto';

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const userIdStr = cookieStore.get('auth_session')?.value;
    if (!userIdStr) return null;
    
    const userId = parseInt(userIdStr);
    if (isNaN(userId)) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    return user;
  } catch (error) {
    console.error('Error fetching current user:', error);
    return null;
  }
}
