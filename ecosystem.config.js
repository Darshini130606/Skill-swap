module.exports = {
  apps: [
    {
      name: 'skillswap-api',
      cwd: './backend',
      script: 'server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 5066,
        FRONTEND_PORT: 3066
      }
    }
  ]
};
