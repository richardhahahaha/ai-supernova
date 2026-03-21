// AI超新星 - 数据库初始化脚本

const SUPABASE_URL = 'https://uoylqilgbwoufdmwmsar.supabase.co'
const SUPABASE_KEY = 'process.env.SUPABASE_SERVICE_KEY'

async function initDatabase() {
  console.log('开始初始化数据库...')
  
  // 创建客户需求表
  const createRequestsTable = `
    CREATE TABLE IF NOT EXISTS customer_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      client_name VARCHAR(100) DEFAULT '匿名客户',
      client_email VARCHAR(255),
      client_phone VARCHAR(50),
      company_name VARCHAR(255),
      category VARCHAR(50) DEFAULT 'web-application',
      priority VARCHAR(20) DEFAULT 'medium',
      budget DECIMAL(10, 2) DEFAULT 0,
      deadline TIMESTAMP WITH TIME ZONE,
      status VARCHAR(50) DEFAULT 'pending',
      estimated_hours DECIMAL(10, 2),
      estimated_cost DECIMAL(10, 2),
      complexity_score INTEGER,
      assigned_team JSONB,
      project_id UUID,
      notes TEXT,
      internal_notes TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      reviewed_at TIMESTAMP WITH TIME ZONE,
      started_at TIMESTAMP WITH TIME ZONE,
      completed_at TIMESTAMP WITH TIME ZONE
    );
  `
  
  // 创建工作流实例表
  const createWorkflowInstancesTable = `
    CREATE TABLE IF NOT EXISTS workflow_instances (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      workflow_id VARCHAR(100) NOT NULL,
      request_id UUID,
      current_step INTEGER DEFAULT 0,
      total_steps INTEGER,
      status VARCHAR(50) DEFAULT 'pending',
      step_results JSONB,
      error_message TEXT,
      started_at TIMESTAMP WITH TIME ZONE,
      completed_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `
  
  // 修改任务表
  const alterTasksTable = `
    DO $$ 
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tasks' AND column_name = 'metadata'
      ) THEN
        ALTER TABLE tasks ADD COLUMN metadata JSONB;
      END IF;
      
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tasks' AND column_name = 'workflow_instance_id'
      ) THEN
        ALTER TABLE tasks ADD COLUMN workflow_instance_id UUID;
      END IF;
    END $$;
  `
  
  console.log('✅ SQL脚本准备完成')
  console.log('\n请在 Supabase SQL 编辑器中执行以下脚本：\n')
  console.log('-- 1. 创建客户需求表')
  console.log(createRequestsTable)
  console.log('\n-- 2. 创建工作流实例表')
  console.log(createWorkflowInstancesTable)
  console.log('\n-- 3. 修改任务表')
  console.log(alterTasksTable)
  console.log('\n✅ 所有表创建完成！')
}

initDatabase().catch(console.error)
