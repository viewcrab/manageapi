# =============================================================================
# 运行时镜像：使用预先构建好的 dist，依赖在镜像内用 pnpm 安装
#   - dist    : pnpm build 产物（宿主机/CI 生成后拷入）
#   - uploads : 上传文件目录，映射到 /var/www/uploads 持久化
# =============================================================================
FROM node:24.12.0-slim

ENV NODE_ENV=production \
    TZ=Asia/Shanghai

# pnpm 版本与本地锁文件保持一致（lockfileVersion 9.0）
RUN npm install -g pnpm@11.5.2

# 应用根目录，process.cwd() 即 /api（file.service 的 uploadsRoot 依赖它）
WORKDIR /api

# ---- 依赖：pnpm 安装（只装生产依赖） ----------------------------------------
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

# ---- 运行产物 ----------------------------------------------------------------
COPY dist ./dist

# ---- uploads 统一落到 /var/www/uploads --------------------------------------
# 镜像内预置一份 uploads（首次启动/空卷时有初始内容）
COPY uploads /var/www/uploads

# 让 /api/uploads 与 /var/www/uploads 指向同一份数据：
#   - main.ts 静态目录       join(__dirname, '..', 'uploads')  -> /api/uploads
#   - file.service          path.join(process.cwd(), 'uploads') -> /api/uploads
RUN mkdir -p /var/www/uploads/temp /var/www/uploads/permanent \
 && ln -s /var/www/uploads /api/uploads

# 声明持久化卷：命名卷由 Docker 管理；也可用 -v /host/path:/var/www/uploads 绑定挂载
VOLUME ["/var/www/uploads"]

EXPOSE 3000

# 运行环境变量（数据库、Redis、JWT 等）不要打进镜像，启动时通过
#   docker run --env-file .env.production ...
# 或 docker-compose 的 env_file 注入。

CMD ["node", "dist/main"]
