import { NextResponse } from 'next/server';
import { store } from '@/lib/store';

export async function GET() {
  const reports = store.getAllReports();
  return NextResponse.json({ success: true, data: reports });
}
