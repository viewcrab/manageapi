# =============================================================================
# 构建阶段：安装全部依赖并执行 nest build，产出 dist/
# =============================================================================
FROM node:24.12.0-slim AS builder
WORKDIR /src

RUN npm install -g pnpm@11.5.2

# 先只拷依赖清单，利用层缓存
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# 再拷源码并构建
COPY . .
RUN pnpm build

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
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

# 构建产物
COPY --from=builder /src/dist ./dist

# pm2 配置（在项目根，从 builder 拷到 /api）
COPY --from=builder /src/ecosystem.config.js ./ecosystem.config.js

# uploads 统一落到 /var/www/uploads
COPY uploads /var/www/uploads

# /api/uploads 与 /var/www/uploads 指向同一份数据
RUN mkdir -p /var/www/uploads/temp /var/www/uploads/permanent \
 && ln -s /var/www/uploads /api/uploads

VOLUME ["/var/www/uploads"]
EXPOSE 3000

# pm2-runtime 前台运行，容器不退出
CMD ["pm2-runtime", "start", "ecosystem.config.js", "--env", "production"]