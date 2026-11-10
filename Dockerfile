# ---- 构建阶段 ----
FROM node:24.12.0-slim AS builder
WORKDIR /src
RUN npm install -g pnpm@11.5.2
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# ---- 运行时阶段 ----
FROM node:24.12.0-slim
ENV NODE_ENV=production TZ=Asia/Shanghai
RUN npm install -g pnpm@11.5.2
WORKDIR /api
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile
COPY --from=builder /app/dist ./dist
COPY uploads /var/www/uploads
...