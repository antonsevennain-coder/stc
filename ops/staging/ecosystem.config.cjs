module.exports = {
  apps: [
    {
      name: 'mstc-backend-staging',
      cwd: '/www/wwwroot/mstc-staging/backend',
      script: 'src/server.js',
      interpreter: 'node',
      env_file: '/www/wwwroot/mstc-staging/backend/.env',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'staging',
        PORT: 4301,
      },
    },
  ],
};