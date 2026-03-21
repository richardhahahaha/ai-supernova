// API: 客户需求管理
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );
    
    const body = await request.json();
    const { customerName, projectTitle, projectDescription, budget, deadline } = body;

    // 创建客户需求（字段映射：API camelCase -> DB snake_case）
    const { data, error } = await supabase
      .from('customer_requests')
      .insert({
        title: projectTitle,              // 映射到数据库title字段
        description: projectDescription,  // 映射到数据库description字段
        client_name: customerName,        // 映射到数据库client_name字段
        budget: budget,
        deadline: deadline,
        status: 'pending'
      })
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // 🔔 触发器：新需求提交后自动分配给CEO审查
    try {
      // 1. 找到CEO
      const { data: ceoAgent } = await supabase
        .from('agent_profiles')
        .select('id, agent_name')
        .eq('role_id', 'ceo')
        .eq('status', 'online')
        .single();

      if (ceoAgent) {
        // 2. 创建审查任务
        await supabase
          .from('tasks')
          .insert({
            title: `审查新需求：${projectTitle}`,
            description: `客户 ${customerName} 提交了新需求，请审查并决定是否启动项目开发。\n\n需求描述：${projectDescription}\n\n预算：¥${budget}\n截止日期：${deadline}`,
            assigned_to: ceoAgent.id,
            priority: 'high',
            status: 'assigned',
            metadata: {
              type: 'request_review',
              request_id: data[0].id,
              workflow: 'product_dev'
            }
          });

        // 3. 更新需求状态为"审查中"
        await supabase
          .from('customer_requests')
          .update({ status: 'reviewing' })
          .eq('id', data[0].id);

        console.log(`✅ 任务已分配给 ${ceoAgent.agent_name} 审查需求：${projectTitle}`);
      }
    } catch (triggerError) {
      console.error('触发器执行失败（不影响需求保存）:', triggerError);
      // 触发器失败不影响需求保存
    }

    return NextResponse.json({
      success: true,
      requestId: data[0].id,
      data: data[0]
    });
  } catch (error: any) {
    console.error('Create request error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );
    
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let query = supabase.from('customer_requests').select('*');
    
    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('Get requests error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
