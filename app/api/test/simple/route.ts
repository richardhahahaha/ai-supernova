// 最简单的测试API
import { NextResponse } from 'next/server';

export async function GET() {
  console.log('[SimpleTest] API被调用');
  
  return NextResponse.json({
    message: 'Hello World',
    time: new Date().toISOString(),
    env: {
      hasSupabaseUrl: !!process.env.SUPABASE_URL,
      hasCronSecret: !!process.env.CRON_SECRET
    }
  });
}
