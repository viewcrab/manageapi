module.exports = {
  apps: [
    {
      name: 'api',
      script: 'dist/main.js',
      cwd: '/api',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      max_memory_restart: '512M',
      env_production: { NODE_ENV: 'production' },
      out_file: '/dev/stdout',
      error_file: '/dev/stderr',
      merge_logs: true,
      kill_timeout: 5000,
    },
  ],
};