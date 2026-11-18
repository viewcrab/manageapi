module.exports = {
  apps: [
    {
      name: 'api',
      script: 'dist/main.js',
      cwd: '/api',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      env_file_production: './.env',
      env_production: { NODE_ENV: 'production' },
      merge_logs: true,
      kill_timeout: 5000,   // fork 或 cluster

      // 内存限制（超过后自动重启）
      max_memory_restart: '1G',
      
      // 日志配置
      error_file: '/blog/log/pm2/next-error.log',
      out_file: '/blog/log/pm2/next-out.log',
      log_file: '/blog/log/pm2/next-combined.log',
      time: true,
    },
  ],
};