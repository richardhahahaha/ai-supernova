// AI超新星 - 项目任务创建API

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  // Supabase credentials checked at runtime
}

const supabase = createClient(supabaseUrl!, supabaseKey!)

// 斗地主项目任务分解
const DOUDIZHU_TASKS = [
  {
    title: '项目架构设计',
    description: `技术架构设计：
- 前端：Next.js 14 + React + TypeScript
- 游戏引擎：Phaser.js / Cocos Creator
- 实时通信：Socket.io + Redis
- 后端：Node.js + Express + PostgreSQL
- 部署：Docker + PM2

核心模块：
1. 用户认证系统
2. 游戏房间管理
3. 斗地主核心逻辑
4. AI出牌算法
5. 实时同步引擎`,
    role: 'tech_lead',
    priority: 'urgent',
    estimated_hours: 16
  },
  {
    title: '数据库设计',
    description: `数据表设计：
- users（用户表）：id, username, email, score, level
- rooms（房间表）：id, name, status, players, created_at
- games（游戏记录）：id, room_id, players, winner, duration
- cards（牌局数据）：id, game_id, hands, actions

技术要求：
- PostgreSQL 主库
- Redis 缓存层（房间状态、在线用户）
- 索引优化`,
    role: 'backend',
    priority: 'high',
    estimated_hours: 12
  },
  {
    title: '斗地主核心逻辑开发',
    description: `实现完整的斗地主规则：
1. 发牌逻辑（54张牌，3个玩家，底牌）
2. 叫地主逻辑（抢地主、不叫）
3. 出牌规则验证
   - 单张、对子、三张
   - 三带一、三带二
   - 顺子、连对、飞机
   - 炸弹、王炸
4. 牌型比较算法
5. 胜负判定（春天判定）

技术要求：
- 完整的单元测试
- 性能优化（算法复杂度 < O(n²)）`,
    role: 'backend',
    priority: 'urgent',
    estimated_hours: 40
  },
  {
    title: 'AI出牌算法开发',
    description: `实现智能AI对手：
1. 基础AI（规则库）
   - 出牌优先级排序
   - 记牌器实现
   - 简单策略（先出小牌）

2. 进阶AI（可选）
   - Minimax算法
   - 蒙特卡洛树搜索
   - 难度分级

技术要求：
- 响应时间 < 500ms
- 胜率控制在40%-60%`,
    role: 'backend',
    priority: 'high',
    estimated_hours: 24
  },
  {
    title: '实时通信系统开发',
    description: `实现WebSocket通信：
1. 房间管理
   - 创建/加入/退出房间
   - 在线状态同步
   - 心跳检测

2. 游戏同步
   - 出牌动作广播
   - 游戏状态同步
   - 断线重连

3. 防作弊
   - 服务端逻辑校验
   - 操作日志记录

技术栈：
- Socket.io 4.x
- Redis Pub/Sub
- 房间状态缓存`,
    role: 'backend',
    priority: 'urgent',
    estimated_hours: 32
  },
  {
    title: '游戏UI设计与开发',
    description: `实现精美的游戏界面：
1. 扑克牌UI
   - 54张牌的视觉设计
   - 发牌动画
   - 出牌动画

2. 游戏场景
   - 牌桌布局（3人视角）
   - 玩家信息显示
   - 计时器、操作按钮

3. 交互体验
   - 选牌高亮
   - 提示功能
   - 音效反馈

技术要求：
- 响应式设计
- 动画流畅度 > 30fps`,
    role: 'frontend',
    priority: 'high',
    estimated_hours: 40
  },
  {
    title: '用户系统开发',
    description: `实现完整的用户功能：
1. 认证系统
   - 注册/登录
   - JWT Token
   - 密码加密

2. 用户数据
   - 积分系统
   - 胜率统计
   - 历史战绩

3. 社交功能（可选）
   - 好友系统
   - 聊天功能

技术栈：
- NextAuth.js
- bcrypt
- 数据加密`,
    role: 'backend',
    priority: 'medium',
    estimated_hours: 20
  },
  {
    title: '测试与优化',
    description: `全面的质量保证：
1. 单元测试
   - 游戏逻辑测试
   - API接口测试
   - 覆盖率 > 80%

2. 集成测试
   - 多人联机测试
   - 压力测试（1000并发）
   - 弱网环境测试

3. 性能优化
   - 数据库查询优化
   - 前端资源压缩
   - CDN加速`,
    role: 'qa',
    priority: 'high',
    estimated_hours: 32
  },
  {
    title: '部署与运维',
    description: `生产环境部署：
1. 服务器配置
   - Docker容器化
   - Nginx反向代理
   - SSL证书

2. 监控告警
   - PM2进程监控
   - 日志收集
   - 性能监控

3. 数据备份
   - 数据库定时备份
   - Redis持久化
   - 灾备方案`,
    role: 'devops',
    priority: 'medium',
    estimated_hours: 16
  }
]

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { requestId } = body

    if (!requestId) {
      return NextResponse.json({ error: 'Missing requestId' }, { status: 400 })
    }

    // 获取需求信息
    const { data: requestData, error: requestError } = await supabase
      .from('customer_requests')
      .select('*')
      .eq('id', requestId)
      .single()

    if (requestError || !requestData) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    }

    // 获取所有智能体
    const { data: agents, error: agentError } = await supabase
      .from('agent_profiles')
      .select('id, role_id, agent_name')
      .eq('status', 'online')

    if (agentError || !agents) {
      return NextResponse.json({ error: 'No available agents' }, { status: 500 })
    }

    // 创建任务列表
    const createdTasks = []
    let taskIndex = 0

    for (const taskTemplate of DOUDIZHU_TASKS) {
      // 找到对应角色的智能体
      const agent = agents.find(a => a.role_id === taskTemplate.role)
      
      if (!agent) {
        console.warn(`No agent found for role: ${taskTemplate.role}`)
        continue
      }

      // 创建任务
      const { data: task, error: taskError } = await supabase
        .from('tasks')
        .insert({
          title: taskTemplate.title,
          description: taskTemplate.description,
          assigned_to: agent.id,
          priority: taskTemplate.priority,
          status: 'pending',
          metadata: {
            type: 'development',
            request_id: requestId,
            estimated_hours: taskTemplate.estimated_hours,
            task_index: taskIndex++
          }
        })
        .select()
        .single()

      if (taskError) {
        console.error('Failed to create task:', taskError)
        continue
      }

      createdTasks.push(task)
    }

    // 更新需求状态
    await supabase
      .from('customer_requests')
      .update({ 
        status: 'in-progress',
        started_at: new Date().toISOString()
      })
      .eq('id', requestId)

    return NextResponse.json({
      success: true,
      message: `已创建 ${createdTasks.length} 个开发任务`,
      tasks: createdTasks,
      project: {
        name: requestData.title,
        budget: requestData.budget,
        deadline: requestData.deadline,
        total_tasks: createdTasks.length,
        estimated_hours: createdTasks.reduce((sum, t) => 
          sum + (t.metadata?.estimated_hours || 0), 0)
      }
    })
  } catch (error: any) {
    console.error('Create tasks error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
