// AI超新星 - PM2生产环境配置
// ecosystem.config.js

module.exports = {
  apps: [{
    name: 'ai-supernova',
    script: 'npm',
    args: 'run dev',  // 开发模式（支持外网访问）
    cwd: '/home/richard/.openclaw/workspace/ai-supernova',

    // 单实例模式（Next.js不支持PM2集群模式）
    instances: 1,              // 单实例
    exec_mode: 'fork',         // 单进程模式

    // 内存管理
    max_memory_restart: '500M', // 内存超过500M自动重启

    // 环境变量
    env_production: {
      NODE_ENV: 'production',
      PORT: 3101,
      TZ: 'Asia/Shanghai'
    },

    // 日志配置
    error_file: '/home/richard/.pm2/logs/ai-supernova-error.log',
    out_file: '/home/richard/.pm2/logs/ai-supernova-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,

    // 自动重启
    autorestart: true,
    watch: false,  // 生产环境不监听文件变化
    max_restarts: 10,
    restart_delay: 4000,
    kill_timeout: 5000,
    listen_timeout: 10000,

    // 异常处理
    pmx: true,
    automation: false
  }]
}
