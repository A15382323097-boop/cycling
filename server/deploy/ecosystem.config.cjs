// PM2 进程配置：SQLite 单写者，只开 1 个实例
module.exports = {
  apps: [
    {
      name: "cycling",
      cwd: "/var/www/cycling/server",
      script: "src/app.js",
      instances: 1,
      exec_mode: "fork",
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        TZ: "Asia/Shanghai",
        PAY_MODE: "mock",
        DATA_DIR: "/var/www/cycling/server/data",
        UPLOAD_DIR: "/var/www/cycling/server/uploads",
      },
    },
  ],
};
