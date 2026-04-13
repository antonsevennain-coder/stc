module.exports = {
  apps: [
    {
      name: 'mstc-backend-staging',
      cwd: '/var/www/mstc-staging/backend',
      script: 'src/server.js',
      interpreter: 'node',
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