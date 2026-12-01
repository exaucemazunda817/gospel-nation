import { NextResponse } from 'next/server';
import { PASTOR_SESSION_COOKIE_NAME } from '@/lib/session';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(PASTOR_SESSION_COOKIE_NAME);
  return response;
}
