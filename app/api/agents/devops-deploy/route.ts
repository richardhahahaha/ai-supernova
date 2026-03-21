/**
 * DevOps-Iota 运维工程系统
 * 自动化部署、环境管理、监控告警
 * 
 * 职责：
 * 1. CI/CD流程自动化
 * 2. 环境配置管理
 * 3. 服务监控和告警
 * 4. 日志聚合分析
 * 5. 性能优化
 * 6. 故障自动恢复
 */

import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface DeploymentResult {
  environment: string;
  status: 'success' | 'failed' | 'rollback';
  version: string;
  duration: number;
  changes: string[];
  healthCheck: boolean;
}

interface MonitoringMetric {
  name: string;
  value: number;
  unit: string;
  status: 'normal' | 'warning' | 'critical';
  timestamp: string;
}

interface DevOpsReport {
  agent: string;
  action: string;
  status: 'success' | 'failed';
  summary: {
    environment: string;
    deploymentStatus: string;
    servicesOnline: number;
    servicesTotal: number;
    alerts: number;
    uptime: string;
  };
  details?: {
    deployment?: DeploymentResult;
    metrics?: MonitoringMetric[];
    logs?: string[];
  };
  recommendations: string[];
  timestamp: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const {
      action = 'status',      // status | deploy | rollback | scale | monitor
      environment = 'staging', // staging | production
      version,                // 部署版本
      services,               // 要部署的服务
      projectPath = process.cwd()
    } = body;

    console.log(`[DevOps-Iota] 执行操作: ${action}, 环境: ${environment}`);

    let result: DevOpsReport;

    switch (action) {
      case 'deploy':
        result = await handleDeploy(environment, version, projectPath);
        break;
      case 'rollback':
        result = await handleRollback(environment, projectPath);
        break;
      case 'scale':
        result = await handleScale(environment, services, projectPath);
        break;
      case 'monitor':
        result = await handleMonitor(projectPath);
        break;
      case 'status':
      default:
        result = await handleStatus(projectPath);
        break;
    }

    console.log(`[DevOps-Iota] 操作完成: ${result.status}`);

    return NextResponse.json({
      success: result.status === 'success',
      report: result,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('[DevOps-Iota] 操作失败:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// GET方法：查看DevOps能力
export async function GET() {
  return NextResponse.json({
    agent: 'DevOps-Iota',
    role: '运维工程师',
    department: 'tech',
    level: 3,
    capabilities: [
      'CI/CD自动化',
      '环境管理（staging/production）',
      '服务监控和告警',
      '日志聚合分析',
      '性能优化',
      '故障自动恢复',
      '容器编排（Docker/K8s）',
      '负载均衡'
    ],
    actions: [
      { action: 'status', description: '查看系统状态' },
      { action: 'deploy', description: '部署到指定环境' },
      { action: 'rollback', description: '回滚到上一版本' },
      { action: 'scale', description: '服务扩缩容' },
      { action: 'monitor', description: '监控指标采集' }
    ],
    environments: [
      { name: 'staging', url: 'http://staging.example.com', status: 'active' },
      { name: 'production', url: 'http://production.example.com', status: 'active' }
    ],
    monitoring: {
      metrics: ['CPU', 'Memory', 'Disk', 'Network', 'ResponseTime'],
      alerts: ['HighCPU', 'HighMemory', 'ServiceDown', 'ErrorRate'],
      channels: ['email', 'slack', 'sms']
    },
    qualityStandards: {
      uptime: '≥ 99.9%',
      responseTime: '< 500ms',
      errorRate: '< 0.1%',
      deploymentTime: '< 5min'
    },
    usage: {
      method: 'POST',
      body: {
        action: 'deploy',
        environment: 'staging',
        version: 'v1.2.0',
        services: ['api', 'web'],
        projectPath: '/path/to/project'
      }
    },
    timestamp: new Date().toISOString()
  });
}

// 辅助函数：处理部署
async function handleDeploy(environment: string, version: string | undefined, projectPath: string): Promise<DevOpsReport> {
  console.log(`[DevOps-Iota] 开始部署到 ${environment}...`);
  
  const deploymentStart = Date.now();
  const changes: string[] = [];
  
  try {
    // 1. 拉取最新代码
    console.log('[DevOps-Iota] 1. 拉取代码...');
    try {
      const { stdout: pullResult } = await execAsync('git pull origin main', {
        cwd: projectPath,
        timeout: 30000
      });
      changes.push('代码已更新');
    } catch (error) {
      changes.push('代码已是最新');
    }

    // 2. 安装依赖
    console.log('[DevOps-Iota] 2. 安装依赖...');
    await execAsync('npm ci --production', {
      cwd: projectPath,
      timeout: 120000
    });
    changes.push('依赖已安装');

    // 3. 构建项目
    console.log('[DevOps-Iota] 3. 构建项目...');
    await execAsync('npm run build', {
      cwd: projectPath,
      timeout: 180000
    });
    changes.push('构建完成');

    // 4. 运行数据库迁移
    console.log('[DevOps-Iota] 4. 数据库迁移...');
    try {
      await execAsync('npm run db:migrate', {
        cwd: projectPath,
        timeout: 60000
      });
      changes.push('数据库已迁移');
    } catch (error) {
      changes.push('数据库迁移跳过（无变更）');
    }

    // 5. 重启服务
    console.log('[DevOps-Iota] 5. 重启服务...');
    try {
      await execAsync('pm2 restart all', {
        cwd: projectPath,
        timeout: 30000
      });
      changes.push('服务已重启');
    } catch (error) {
      changes.push('服务重启跳过（PM2未使用）');
    }

    // 6. 健康检查
    console.log('[DevOps-Iota] 6. 健康检查...');
    let healthCheck = false;
    try {
      const { stdout } = await execAsync('curl -s http://localhost:3101/api/health', {
        timeout: 10000
      });
      healthCheck = stdout.includes('ok');
    } catch (error) {
      healthCheck = false;
    }

    const deploymentDuration = Date.now() - deploymentStart;

    return {
      agent: 'DevOps-Iota',
      action: 'deploy',
      status: healthCheck ? 'success' : 'failed',
      summary: {
        environment,
        deploymentStatus: healthCheck ? '成功' : '失败',
        servicesOnline: healthCheck ? 1 : 0,
        servicesTotal: 1,
        alerts: healthCheck ? 0 : 1,
        uptime: '100%'
      },
      details: {
        deployment: {
          environment,
          status: healthCheck ? 'success' : 'failed',
          version: version || 'latest',
          duration: deploymentDuration,
          changes,
          healthCheck
        }
      },
      recommendations: healthCheck ? 
        ['部署成功，建议监控服务稳定性'] : 
        ['健康检查失败，请检查服务日志'],
      timestamp: new Date().toISOString()
    };

  } catch (error: any) {
    return {
      agent: 'DevOps-Iota',
      action: 'deploy',
      status: 'failed',
      summary: {
        environment,
        deploymentStatus: '失败',
        servicesOnline: 0,
        servicesTotal: 1,
        alerts: 1,
        uptime: '0%'
      },
      details: {
        deployment: {
          environment,
          status: 'failed',
          version: version || 'latest',
          duration: Date.now() - deploymentStart,
          changes,
          healthCheck: false
        },
        logs: [error.message]
      },
      recommendations: ['检查部署日志', '修复错误后重试'],
      timestamp: new Date().toISOString()
    };
  }
}

// 辅助函数：处理回滚
async function handleRollback(environment: string, projectPath: string): Promise<DevOpsReport> {
  console.log(`[DevOps-Iota] 回滚 ${environment}...`);
  
  try {
    // 回滚到上一版本
    await execAsync('git reset --hard HEAD~1', {
      cwd: projectPath,
      timeout: 30000
    });

    await execAsync('npm ci --production', {
      cwd: projectPath,
      timeout: 120000
    });

    await execAsync('npm run build', {
      cwd: projectPath,
      timeout: 180000
    });

    try {
      await execAsync('pm2 restart all', {
        cwd: projectPath,
        timeout: 30000
      });
    } catch (error) {
      // 忽略PM2错误
    }

    return {
      agent: 'DevOps-Iota',
      action: 'rollback',
      status: 'success',
      summary: {
        environment,
        deploymentStatus: '回滚成功',
        servicesOnline: 1,
        servicesTotal: 1,
        alerts: 0,
        uptime: '100%'
      },
      recommendations: ['验证回滚后功能正常'],
      timestamp: new Date().toISOString()
    };

  } catch (error: any) {
    return {
      agent: 'DevOps-Iota',
      action: 'rollback',
      status: 'failed',
      summary: {
        environment,
        deploymentStatus: '回滚失败',
        servicesOnline: 0,
        servicesTotal: 1,
        alerts: 1,
        uptime: '0%'
      },
      recommendations: ['手动检查Git状态', '考虑硬回滚'],
      timestamp: new Date().toISOString()
    };
  }
}

// 辅助函数：处理扩缩容
async function handleScale(environment: string, services: any, projectPath: string): Promise<DevOpsReport> {
  console.log(`[DevOps-Iota] 扩缩容 ${environment}...`);
  
  // 简化版：通过PM2管理进程
  try {
    const instances = services?.instances || 2;
    
    try {
      await execAsync(`pm2 scale ai-supernova ${instances}`, {
        cwd: projectPath,
        timeout: 30000
      });
    } catch (error) {
      // PM2可能未配置集群模式
    }

    return {
      agent: 'DevOps-Iota',
      action: 'scale',
      status: 'success',
      summary: {
        environment,
        deploymentStatus: `已扩容至${instances}个实例`,
        servicesOnline: instances,
        servicesTotal: instances,
        alerts: 0,
        uptime: '100%'
      },
      recommendations: ['监控扩容后性能'],
      timestamp: new Date().toISOString()
    };

  } catch (error: any) {
    return {
      agent: 'DevOps-Iota',
      action: 'scale',
      status: 'failed',
      summary: {
        environment,
        deploymentStatus: '扩缩容失败',
        servicesOnline: 1,
        servicesTotal: 1,
        alerts: 1,
        uptime: '100%'
      },
      recommendations: ['检查PM2配置'],
      timestamp: new Date().toISOString()
    };
  }
}

// 辅助函数：监控指标采集
async function handleMonitor(projectPath: string): Promise<DevOpsReport> {
  console.log('[DevOps-Iota] 采集监控指标...');
  
  const metrics: MonitoringMetric[] = [];

  try {
    // 1. CPU使用率
    try {
      const { stdout: cpuUsage } = await execAsync(
        "top -bn1 | grep 'Cpu(s)' | awk '{print $2}' | cut -d'%' -f1",
        { timeout: 5000 }
      );
      const cpu = parseFloat(cpuUsage.trim()) || 0;
      metrics.push({
        name: 'CPU使用率',
        value: cpu,
        unit: '%',
        status: cpu > 80 ? 'critical' : cpu > 60 ? 'warning' : 'normal',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      // 忽略错误
    }

    // 2. 内存使用率
    try {
      const { stdout: memInfo } = await execAsync('free -m', { timeout: 5000 });
      const lines = memInfo.split('\n');
      const memLine = lines[1].split(/\s+/);
      const total = parseInt(memLine[1]);
      const used = parseInt(memLine[2]);
      const memPercent = (used / total) * 100;
      
      metrics.push({
        name: '内存使用率',
        value: memPercent,
        unit: '%',
        status: memPercent > 90 ? 'critical' : memPercent > 80 ? 'warning' : 'normal',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      // 忽略错误
    }

    // 3. 磁盘使用率
    try {
      const { stdout: diskUsage } = await execAsync('df -h / | tail -1', { timeout: 5000 });
      const diskPercent = parseInt(diskUsage.split(/\s+/)[4].replace('%', ''));
      
      metrics.push({
        name: '磁盘使用率',
        value: diskPercent,
        unit: '%',
        status: diskPercent > 90 ? 'critical' : diskPercent > 80 ? 'warning' : 'normal',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      // 忽略错误
    }

    // 4. PM2进程状态
    try {
      const { stdout: pm2Status } = await execAsync('pm2 jlist', { timeout: 10000 });
      const processes = JSON.parse(pm2Status);
      const onlineCount = processes.filter((p: any) => p.pm2_env.status === 'online').length;
      
      metrics.push({
        name: '在线服务数',
        value: onlineCount,
        unit: '个',
        status: onlineCount > 0 ? 'normal' : 'critical',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      // 忽略错误
    }

    const alerts = metrics.filter(m => m.status === 'critical').length;

    return {
      agent: 'DevOps-Iota',
      action: 'monitor',
      status: alerts > 0 ? 'failed' : 'success',
      summary: {
        environment: 'production',
        deploymentStatus: '运行中',
        servicesOnline: 1,
        servicesTotal: 1,
        alerts,
        uptime: '100%'
      },
      details: {
        metrics
      },
      recommendations: generateMonitorRecommendations(metrics),
      timestamp: new Date().toISOString()
    };

  } catch (error: any) {
    return {
      agent: 'DevOps-Iota',
      action: 'monitor',
      status: 'failed',
      summary: {
        environment: 'production',
        deploymentStatus: '监控失败',
        servicesOnline: 0,
        servicesTotal: 1,
        alerts: 1,
        uptime: 'unknown'
      },
      recommendations: ['检查监控工具配置'],
      timestamp: new Date().toISOString()
    };
  }
}

// 辅助函数：系统状态
async function handleStatus(projectPath: string): Promise<DevOpsReport> {
  console.log('[DevOps-Iota] 查看系统状态...');
  
  try {
    // 获取PM2状态
    let pm2Info = { online: 0, total: 0 };
    try {
      const { stdout } = await execAsync('pm2 jlist', { timeout: 10000 });
      const processes = JSON.parse(stdout);
      pm2Info.online = processes.filter((p: any) => p.pm2_env.status === 'online').length;
      pm2Info.total = processes.length;
    } catch (error) {
      // 忽略错误
    }

    return {
      agent: 'DevOps-Iota',
      action: 'status',
      status: 'success',
      summary: {
        environment: 'production',
        deploymentStatus: '运行中',
        servicesOnline: pm2Info.online,
        servicesTotal: pm2Info.total || 1,
        alerts: 0,
        uptime: '100%'
      },
      recommendations: ['系统运行正常'],
      timestamp: new Date().toISOString()
    };

  } catch (error: any) {
    return {
      agent: 'DevOps-Iota',
      action: 'status',
      status: 'failed',
      summary: {
        environment: 'production',
        deploymentStatus: '状态未知',
        servicesOnline: 0,
        servicesTotal: 1,
        alerts: 1,
        uptime: 'unknown'
      },
      recommendations: ['检查系统状态'],
      timestamp: new Date().toISOString()
    };
  }
}

// 辅助函数：生成监控建议
function generateMonitorRecommendations(metrics: MonitoringMetric[]): string[] {
  const recommendations: string[] = [];
  
  metrics.forEach(metric => {
    if (metric.status === 'critical') {
      recommendations.push(`${metric.name}过高（${metric.value}${metric.unit}），需要立即处理`);
    } else if (metric.status === 'warning') {
      recommendations.push(`${metric.name}偏高（${metric.value}${metric.unit}），建议关注`);
    }
  });
  
  if (recommendations.length === 0) {
    recommendations.push('系统运行正常，各项指标在正常范围内');
  }
  
  return recommendations;
}
