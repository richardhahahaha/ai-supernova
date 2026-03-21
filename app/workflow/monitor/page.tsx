'use client';

import { useState, useEffect } from 'react';
import {
  Activity,
  CheckCircle,
  XCircle,
  Clock,
  Play,
  Pause,
  RefreshCw,
  User,
  Zap
} from 'lucide-react';

interface WorkflowInstance {
  instance_id: string;
  workflow_id: string;
  workflow_name: string;
  status: string;
  current_step: number;
  total_steps: number;
  progress: number;
  steps: any[];
  metadata: any;
  errors: any[];
  start_time: string;
  end_time?: string;
  created_at: string;
}

interface WorkflowStats {
  total: number;
  running: number;
  completed: number;
  failed: number;
  paused: number;
  byWorkflow: Record<string, number>;
}

export default function WorkflowMonitorPage() {
  const [instances, setInstances] = useState<WorkflowInstance[]>([]);
  const [stats, setStats] = useState<WorkflowStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // 获取工作流实例列表
  const fetchInstances = async () => {
    try {
      const res = await fetch('/api/workflow/persistence?action=list&limit=20');
      const data = await res.json();
      if (data.success) {
        setInstances(data.instances || []);
      }
    } catch (error) {
      console.error('获取工作流实例失败:', error);
    }
  };

  // 获取统计数据
  const fetchStats = async () => {
    try {
      const res = await fetch('/api/workflow/persistence?action=stats');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('获取统计失败:', error);
    }
  };

  // 初始化
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchInstances(), fetchStats()]);
      setLoading(false);
    };

    loadData();

    // 自动刷新
    if (autoRefresh) {
      const interval = setInterval(loadData, 10000); // 每10秒刷新
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  // 格式化时间
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('zh-CN');
  };

  // 计算持续时间
  const getDuration = (start: string, end?: string) => {
    const startTime = new Date(start).getTime();
    const endTime = end ? new Date(end).getTime() : Date.now();
    const seconds = Math.floor((endTime - startTime) / 1000);

    if (seconds < 60) return `${seconds}秒`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}分钟`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}小时`;
    return `${Math.floor(seconds / 86400)}天`;
  };

  // 获取状态颜色
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'running': return 'bg-blue-500 animate-pulse';
      case 'failed': return 'bg-red-500';
      case 'paused': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  // 获取状态图标
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'running': return <Play className="w-5 h-5 text-blue-500 animate-pulse" />;
      case 'failed': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'paused': return <Pause className="w-5 h-5 text-yellow-500" />;
      default: return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      {/* 标题栏 */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">工作流监控中心</h1>
        <p className="text-gray-600 mt-1">实时监控所有工作流执行状态</p>
      </div>

      {/* 统计卡片 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-600">总计</div>
            <div className="text-2xl font-bold mt-1">{stats.total}</div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-600 flex items-center">
              <Play className="w-4 h-4 mr-1 text-blue-500" />
              运行中
            </div>
            <div className="text-2xl font-bold text-blue-500 mt-1">{stats.running}</div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-600 flex items-center">
              <CheckCircle className="w-4 h-4 mr-1 text-green-500" />
              已完成
            </div>
            <div className="text-2xl font-bold text-green-500 mt-1">{stats.completed}</div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-600 flex items-center">
              <XCircle className="w-4 h-4 mr-1 text-red-500" />
              失败
            </div>
            <div className="text-2xl font-bold text-red-500 mt-1">{stats.failed}</div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-sm font-medium text-gray-600 flex items-center">
              <Pause className="w-4 h-4 mr-1 text-yellow-500" />
              已暂停
            </div>
            <div className="text-2xl font-bold text-yellow-500 mt-1">{stats.paused}</div>
          </div>
        </div>
      )}

      {/* 工作流列表 */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold">最近执行的工作流</h2>
          <p className="text-sm text-gray-500 mt-1">显示最近20个工作流实例</p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8 text-gray-500">
              加载中...
            </div>
          ) : instances.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              暂无工作流实例
            </div>
          ) : (
            <div className="space-y-4">
              {instances.map((instance) => (
                <div key={instance.instance_id} className="bg-white border rounded-lg p-4 overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(instance.status)}
                        <div>
                          <div className="font-medium">{instance.metadata?.projectTitle || instance.workflow_name}</div>
                          <div className="text-sm text-gray-500">
                            {instance.instance_id} • {instance.metadata?.customerName || '系统'}
                          </div>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-white text-sm ${getStatusColor(instance.status)}`}>
                        {instance.status === 'running' ? '执行中' :
                         instance.status === 'completed' ? '已完成' :
                         instance.status === 'failed' ? '失败' :
                         instance.status === 'paused' ? '已暂停' : instance.status}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>进度</span>
                        <span className="font-medium">{instance.progress}%</span>
                      </div>
                      <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-200">
                        <div
                          className="h-full bg-blue-500 transition-all duration-300 ease-in-out"
                          style={{ width: `${instance.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3 text-sm text-gray-500">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center">
                          <User className="w-4 h-4 mr-1" />
                          步骤 {instance.current_step}/{instance.total_steps}
                        </span>
                        <span className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {getDuration(instance.start_time, instance.end_time)}
                        </span>
                      </div>
                      <span>{formatTime(instance.start_time)}</span>
                    </div>

                    {/* 步骤详情（可展开） */}
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm text-blue-500 hover:underline">
                        查看步骤详情
                      </summary>
                      <div className="mt-2 space-y-2 pl-4">
                        {instance.steps?.map((step: any, idx: number) => (
                          <div key={idx} className="flex items-center gap-2 text-sm">
                            {step.status === 'completed' ? (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            ) : step.status === 'running' ? (
                              <Zap className="w-4 h-4 text-blue-500 animate-pulse" />
                            ) : step.status === 'failed' ? (
                              <XCircle className="w-4 h-4 text-red-500" />
                            ) : (
                              <Clock className="w-4 h-4 text-gray-400" />
                            )}
                            <span className="flex-1">{step.name}</span>
                            <span className="text-gray-500">{step.agent}</span>
                            {step.duration && (
                              <span className="text-gray-400">{step.duration}ms</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </details>

                    {/* 错误信息 */}
                    {instance.errors && instance.errors.length > 0 && (
                      <div className="mt-3 p-2 bg-red-50 rounded text-sm">
                        <div className="font-medium text-red-700 mb-1">错误信息:</div>
                        {instance.errors.map((error: any, idx: number) => (
                          <div key={idx} className="text-red-600">{error.error}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 工作流模板 */}
      <div className="mt-8 bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">工作流模板</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border-2 border-blue-200 rounded-lg p-4 hover:border-blue-400 cursor-pointer transition">
            <h3 className="font-semibold text-lg mb-2">产品开发流程</h3>
            <p className="text-sm text-gray-600 mb-3">从需求到交付的完整流程</p>
            <div className="flex items-center justify-between text-sm">
              <span>9个步骤</span>
              <span className="px-2 py-1 bg-gray-100 rounded">7天</span>
            </div>
          </div>

          <div className="border-2 border-orange-200 rounded-lg p-4 hover:border-orange-400 cursor-pointer transition">
            <h3 className="font-semibold text-lg mb-2">Bug修复流程</h3>
            <p className="text-sm text-gray-600 mb-3">从Bug报告到修复验证</p>
            <div className="flex items-center justify-between text-sm">
              <span>5个步骤</span>
              <span className="px-2 py-1 bg-gray-100 rounded">8小时</span>
            </div>
          </div>

          <div className="border-2 border-purple-200 rounded-lg p-4 hover:border-purple-400 cursor-pointer transition">
            <h3 className="font-semibold text-lg mb-2">技术决策流程</h3>
            <p className="text-sm text-gray-600 mb-3">重大技术选型决策</p>
            <div className="flex items-center justify-between text-sm">
              <span>5个步骤</span>
              <span className="px-2 py-1 bg-gray-100 rounded">1天</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
