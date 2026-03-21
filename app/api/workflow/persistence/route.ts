// API: 工作流持久化
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    );
    
    const body = await request.json();
    const { instanceId, workflowType, status, steps, context } = body;

    const { data, error } = await supabase
      .from('workflow_instances')
      .insert({
        instance_id: instanceId,
        workflow_type: workflowType,
        status: status,
        progress: 0,
        current_step: 0,
        steps: steps,
        context: context,
        created_at: new Date().toISOString()
      })
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: data[0] });
  } catch (error: any) {
    console.error('Save workflow error:', error);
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
    const action = searchParams.get('action');
    const instanceId = searchParams.get('instanceId');
    const limit = parseInt(searchParams.get('limit') || '10');

    if (action === 'get' && instanceId) {
      const { data, error } = await supabase
        .from('workflow_instances')
        .select('*')
        .eq('instance_id', instanceId)
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, instance: data });
    }

    if (action === 'list') {
      const { data, error } = await supabase
        .from('workflow_instances')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, instances: data });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Get workflow error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
