# ---- 构建阶段 ----
FROM node:24.12.0-slim AS builder
WORKDIR /src
RUN npm install -g pnpm@11.5.2
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
RUN pnpm install -g pm2
COPY . .
RUN pnpm build

# ---- 运行时阶段 ----
FROM node:24.12.0-slim
ENV NODE_ENV=production TZ=Asia/Shanghai
RUN npm install -g pnpm@11.5.2 pm2@5
WORKDIR /api
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile
COPY --from=builder /app/dist ./dist
COPY --from=builder /src/ecosystem.config.js ./ecosystem.config.js
COPY uploads /var/www/uploads

# pm2-runtime 前台运行，容器不退出
CMD ["pm2-runtime", "start", "ecosystem.config.js", "--env", "production"]