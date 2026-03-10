import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'AI超新星 API is running',
    timestamp: new Date().toISOString(),
  });
}
