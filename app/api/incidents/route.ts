import { NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET() {
  const incidents = store.getAll();
  return NextResponse.json({ success: true, data: incidents });
}
