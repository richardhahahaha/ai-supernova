// 简化版心跳测试API
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET() {
  try {
    console.log('[TestHeartbeat] 开始测试...');

    // 1. 测试环境变量
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    console.log('[TestHeartbeat] URL:', url ? '已设置' : '未设置');
    console.log('[TestHeartbeat] Key:', key ? '已设置' : '未设置');

    if (!url || !key) {
      return NextResponse.json({
        success: false,
        error: '环境变量未设置',
        env: {
          hasUrl: !!url,
          hasKey: !!key,
        }
      }, { status: 500 });
    }

    // 2. 测试Supabase连接
    const sb = createClient(url, key);
    console.log('[TestHeartbeat] Supabase客户端创建成功');

    // 3. 测试简单查询
    const { data: tasks, error } = await sb
      .from('tasks')
      .select('id, title, status')
      .eq('status', 'assigned')
      .limit(3);

    if (error) {
      console.error('[TestHeartbeat] 查询失败:', error);
      return NextResponse.json({
        success: false,
        error: '查询失败',
        details: error.message,
      }, { status: 500 });
    }

    console.log('[TestHeartbeat] 查询成功:', tasks?.length, '个任务');

    // 4. 尝试导入心跳模块
    try {
      const { executeHeartbeat } = await import('../../../../lib/ops/heartbeat');
      console.log('[TestHeartbeat] 心跳模块导入成功');

      // 5. 执行心跳
      const result = await executeHeartbeat(sb);
      console.log('[TestHeartbeat] 心跳执行成功');

      return NextResponse.json({
        success: true,
        tasks_found: tasks?.length || 0,
        heartbeat_result: result,
      });
    } catch (importError) {
      console.error('[TestHeartbeat] 导入或执行失败:', importError);
      return NextResponse.json({
        success: false,
        error: '心跳模块失败',
        message: importError instanceof Error ? importError.message : 'Unknown error',
        stack: importError instanceof Error ? importError.stack : undefined,
      }, { status: 500 });
    }

  } catch (error) {
    console.error('[TestHeartbeat] 未知错误:', error);
    return NextResponse.json({
      success: false,
      error: 'Unknown error',
      message: error instanceof Error ? error.message : 'Unknown',
      stack: error instanceof Error ? error.stack : undefined,
    }, { status: 500 });
  }
}
