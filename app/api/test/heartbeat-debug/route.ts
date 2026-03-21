// 简化的测试心跳API
import { NextResponse } from 'next/server';

export async function GET() {
  console.log('[TestHeartbeat] 开始测试...');
  
  try {
    // 测试1: 环境变量
    const hasEnv = !!process.env.SUPABASE_URL;
    console.log('[TestHeartbeat] 环境变量:', hasEnv);
    
    // 测试2: 导入模块
    const { getSupabaseServer } = await import('../../../../lib/supabase/client');
    console.log('[TestHeartbeat] 导入Supabase成功');
    
    // 测试3: 创建客户端
    const sb = getSupabaseServer();
    console.log('[TestHeartbeat] Supabase客户端创建成功');
    
    // 测试4: 简单查询
    const { data, error } = await sb
      .from('agent_profiles')
      .select('agent_name')
      .limit(1);
    
    if (error) {
      console.error('[TestHeartbeat] 查询失败:', error);
      return NextResponse.json({ error: 'Query failed', details: error }, { status: 500 });
    }
    
    console.log('[TestHeartbeat] 查询成功:', data);
    
    // 测试5: 导入heartbeat
    const { executeHeartbeat } = await import('../../../../lib/ops/heartbeat');
    console.log('[TestHeartbeat] 导入Heartbeat成功');
    
    // 测试6: 执行心跳
    const result = await executeHeartbeat(sb);
    console.log('[TestHeartbeat] 心跳执行成功');
    
    return NextResponse.json({
      success: true,
      result
    });
    
  } catch (error) {
    console.error('[TestHeartbeat] 捕获到错误:', error);
    return NextResponse.json(
      { 
        error: 'Test failed',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
