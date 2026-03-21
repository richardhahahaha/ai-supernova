// 心跳 API - 每 5 分钟调用一次
// 路由：/api/ops/heartbeat

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '../../../../lib/supabase/client';
import { executeHeartbeat } from '../../../../lib/ops/heartbeat';

export async function POST(request: NextRequest) {
  try {
    // 验证密钥（可选，用于保护 API）
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 执行心跳
    const sb = getSupabaseServer();
    const result = await executeHeartbeat(sb);

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error('[API /heartbeat] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// 也支持 GET（用于测试）
export async function GET(request: NextRequest) {
  return POST(request);
}
