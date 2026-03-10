-- AI超新星 - 创建缺失的表

-- 1. Agent 表
CREATE TABLE IF NOT EXISTS ops_agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Policies 表
CREATE TABLE IF NOT EXISTS ops_policies (
  id SERIAL PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL,
  description TEXT,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Triggers 表
CREATE TABLE IF NOT EXISTS ops_triggers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  config JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Logs 表
CREATE TABLE IF NOT EXISTS ops_logs (
  id SERIAL PRIMARY KEY,
  agent_name TEXT,
  level TEXT DEFAULT 'info',
  message TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 启用 RLS
ALTER TABLE ops_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops_logs ENABLE ROW LEVEL SECURITY;

-- 6. 创建公开访问策略（使用 service_role key）
CREATE POLICY "Allow all for service_role" ON ops_agents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for service_role" ON ops_policies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for service_role" ON ops_triggers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for service_role" ON ops_logs FOR ALL USING (true) WITH CHECK (true);
