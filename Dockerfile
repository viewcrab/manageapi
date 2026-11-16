# =============================================================================
# 运行时阶段：只装生产依赖 + 拷产物 + pm2
# =============================================================================
FROM node:24.12.0-slim 

ENV NODE_ENV=production \ 
    TZ=Asia/Shanghai 

# pm2 只装在运行时阶段
RUN npm install -g pnpm@11.5.2 pm2@5

# process.cwd() = /api，file.service 的 uploads 路径依赖它
WORKDIR /api

# 生产依赖
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml  ./
RUN pnpm install --prod --frozen-lockfile

# 构建产物
COPY ./dist ./dist 

# pm2 配置（在项目根，从 builder 拷到 /api）
COPY  ./ecosystem.config.js ./ecosystem.config.js
COPY ./.env.production ./.env.production

VOLUME ["/api/uploads"]
EXPOSE 3000

# pm2-runtime 前台运行，容器不退出
CMD ["pm2-runtime", "start", "ecosystem.config.js", "--env", "production"]