// AI超新星 - 测试任务执行器 API

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { processAssignedTasks } from '@/lib/ops/task-executor';

export async function GET(request: NextRequest) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!
  );
  
  const result = await processAssignedTasks(supabase, 10);
  
  return NextResponse.json({
    success: true,
    result
  });
}
