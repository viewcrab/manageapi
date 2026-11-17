# Docker

docker是一个linux环境的容器

**Docker 属于 Linux 容器的一种封装，提供简单易用的容器使用接口。**它是目前最流行的 Linux 容器解决方案。

Docker 将应用程序与该程序的依赖，打包在一个文件里面。运行这个文件，就会生成一个虚拟容器。程序在这个虚拟容器里运行，就好像在真实的物理机上运行一样。有了 Docker，就不用担心环境问题。

总体来说，Docker 的接口相当简单，用户可以方便地创建和使用容器，把自己的应用放入容器。容器还可以进行版本管理、复制、分享、修改，就像管理普通的代码一样。

## Docker 的用途

Docker 的主要用途，目前有三大类。

**（1）提供一次性的环境。**比如，本地测试他人的软件、持续集成的时候提供单元测试和构建的环境。

**（2）提供弹性的云服务。**因为 Docker 容器可以随开随关，很适合动态扩容和缩容。

**（3）组建微服务架构。**通过多个容器，一台机器可以跑多个服务，因此在本机就可以模拟出微服务架构。转载请注明出处。

## image 文件

**Docker 把应用程序及其依赖，打包在 image 文件里面。**只有通过这个文件，才能生成 Docker 容器。image 文件可以看作是容器的模板。Docker 根据 image 文件生成容器的实例。同一个 image 文件，可以生成多个同时运行的容器实例。

image 是二进制文件。实际开发中，一个 image 文件往往通过继承另一个 image 文件，加上一些个性化设置而生成。举例来说，你可以在 Ubuntu 的 image 基础上，往里面加入 Apache 服务器，形成你的 image。

```
# 列出本机的所有 image 文件。
$ docker image ls

# 删除 image 文件
$ docker image rm [imageName]

$ docker image pull library/hello-world // 拉取image

$ docker container run hello-world // 运行容器
```

## 容器文件

**image 文件生成的容器实例，本身也是一个文件，称为容器文件。**也就是说，一旦容器生成，就会同时存在两个文件： image 文件和容器文件。而且关闭容器并不会删除容器文件，只是容器停止运行而已。

```
# 列出本机正在运行的容器
$ docker container ls

# 列出本机所有容器，包括终止运行的容器
$ docker container ls --all

$ docker container kill [containID]
```

## Dockerfile

学会使用 image 文件以后，接下来的问题就是，如何可以生成 image 文件？如果你要推广自己的软件，势必要自己制作 image 文件。

这就需要用到 Dockerfile 文件。它是一个文本文件，用来配置 image。Docker 根据 该文件生成二进制的 image 文件。

### 编写 Dockerfile 文件

首先，在项目的根目录下，新建一个文本文件`.dockerignore`，写入下面的[内容](https://link.juejin.cn?target=https%3A%2F%2Fgithub.com%2Fruanyf%2Fkoa-demos%2Fblob%2Fmaster%2F.dockerignore)。

> ```lua
> lua 代码解读复制代码
> .git
> node_modules
> npm-debug.log
> ```

上面代码表示，这三个路径要排除，不要打包进入 image 文件。如果你没有路径要排除，这个文件可以不新建。

然后，在项目的根目录下，新建一个文本文件 Dockerfile，写入下面的[内容](https://link.juejin.cn?target=https%3A%2F%2Fgithub.com%2Fruanyf%2Fkoa-demos%2Fblob%2Fmaster%2FDockerfile)。

> ```dockerfile
> dockerfile 代码解读复制代码
> FROM node:8.4   #该 image 文件继承官方的 node image，冒号表示标签，这里标签是`8.4`，即8.4版本的 node。
> COPY . /app # 将当前目录下的所有文件（除了`.dockerignore`排除的路径），都拷贝进入 image 文件的`/app`目录。
> WORKDIR /app # 指定接下来的工作路径为`/app`。
> RUN npm install --registry=https://registry.npm.taobao.org  # 在`/app`目录下，运行`npm install`命令安装依赖。注意，安装后所有的依赖，都将打包进入 image 文件。
> EXPOSE 3000 将容器 3000 端口暴露出来， 允许外部连接这个端口。
> ```

上面代码一共五行，含义如下。

> - `FROM node:8.4`：该 image 文件继承官方的 node image，冒号表示标签，这里标签是`8.4`，即8.4版本的 node。
> - `COPY . /app`：将当前目录下的所有文件（除了`.dockerignore`排除的路径），都拷贝进入 image 文件的`/app`目录。
> - `WORKDIR /app`：指定接下来的工作路径为`/app`。
> - `RUN npm install`：在`/app`目录下，运行`npm install`命令安装依赖。注意，安装后所有的依赖，都将打包进入 image 文件。
> - `EXPOSE 3000`：将容器 3000 端口暴露出来， 允许外部连接这个端口。

###  创建 image 文件

```

$ docker image build -t koa-demo .
# 或者
$ docker image build -t koa-demo:0.0.1 .
```

### 生成容器

`docker container run`命令会从 image 文件生成容器。

```cmd

$ docker container run -p 8000:3000 -it koa-demo /bin/bash
# 或者
$ docker container run -p 8000:3000 -it koa-demo:0.0.1 /bin/bash
###
-p参数：容器的 3000 端口映射到本机的 8000 端口。
            -it参数：容器的 Shell 映射到当前的 Shell，然后你在本机窗口输入的命令，就会传入容器。
            koa-demo:0.0.1：image 文件的名字（如果有标签，还需要提供标签，默认是 latest 标签）。
            /bin/bash：容器启动以后，内部第一个执行的命令。这里是启动 Bash，保证用户可以使用 Shell。

作者：Rain_or_Shine
链接：https://juejin.cn/post/6844903561432662023
来源：稀土掘金
著作权归作者所有。商业转载请联系作者获得授权，非商业转载请注明出处。
###
```







# Mariadb 安装

在 Windows 上用 Docker 安装 MariaDB 非常直接，主要就是`拉取镜像` -> `运行容器`这两步。不过，为了让数据库能持久保存数据，强烈建议在启动时就挂载数据卷。

### 第一步：拉取 MariaDB 镜像

打开 PowerShell，执行下面的命令，从 Docker Hub 下载官方镜像：

powershell

```
docker pull mariadb:latest
```



你也可以指定版本号，比如 `docker pull mariadb:10.11`。

### 第二步：运行 MariaDB 容器

执行下面的命令来创建并启动一个 MariaDB 容器。**注意，`MYSQL_ROOT_PASSWORD` 是必须设置的，否则容器无法启动**。

powershell

```
docker run --name some-mariadb -e MYSQL_ROOT_PASSWORD=my-secret-pw -d -p 3306:3306 mariadb:latest
```



这里简要说明一下各个参数的含义：

- `--name some-mariadb`：为容器指定一个名字，方便后续管理。
- `-e MYSQL_ROOT_PASSWORD=my-secret-pw`：通过环境变量设置 MariaDB 的 `root` 用户密码，这是必需的。
- `-d`：让容器在后台运行（detach 模式）。
- `-p 3306:3306`：将容器的 3306 端口映射到本机的 3306 端口，这样你就能从宿主机访问数据库了。
- `mariadb:latest`：指定使用的镜像。

### 📌 重要：如何持久化存储数据

容器一旦被删除，里面的数据就会丢失。为了让数据（比如你辛苦建的表）能永久保存，需要把容器内的数据目录挂载出来。推荐使用 **Docker 卷（Volume）** 的方式：

powershell

```
docker run --name some-mariadb -e MYSQL_ROOT_PASSWORD=my-secret-pw -d -p 3306:3306 -v mariadb_data:/var/lib/mysql mariadb:latest
```



这里的 `-v mariadb_data:/var/lib/mysql` 意思是：创建一个名为 `mariadb_data` 的 Docker 卷，并将其挂载到容器内的数据目录 `/var/lib/mysql`。这样一来，即使容器销毁，数据也会留在卷里，下次重新运行容器时挂载同一个卷就能恢复数据。



- **查看运行状态**：`docker ps`
- **停止容器**：`docker stop some-mariadb`
- **启动已停止的容器**：`docker start some-mariadb`
- **进入容器内部**：`docker exec -it some-mariadb bash`，之后就可以用 `mysql -u root -p` 命令连接数据库了



docker run --name itvworkdb -e MYSQL_ROOT_PASSWORD=Admin61299329 -d -p 3306:3306 -v mariadb_data:/var/lib/mysql mariadb:latest







# dockerfile

包含构建阶段

```dockerfile
# =============================================================================
# 构建阶段：安装全部依赖并执行 nest build，产出 dist/
# =============================================================================
FROM node:24.12.0-slim AS builder
# WORKDIR ./ 的意思是：把容器内的当前工作目录设置为 /（根目录），后续的指令（RUN、CMD、ENTRYPOINT、COPY、ADD 等）中使用的相对路径都以这个目录为基准。
WORKDIR ./     

RUN npm install -g pnpm@11.5.2   // 在打包隔离的容器 安装

# 先只拷依赖清单，利用层缓存
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./    // 将package.json pnpm-lock.yaml pnpm-workspace.yaml 复制到打包隔离的容器根中
RUN pnpm install --frozen-lockfile // 在打包隔离的容器 安装依赖

# 再拷源码并构建
COPY . . // 复制目录的所有内容到到隔离容器中打包
RUN pnpm build
# 其实就是把源码复制到容器中打包，  跟在本地打包pnpm build是一样的


# =============================================================================
# 运行时阶段：只装生产依赖 + 拷产物 + pm2
# =============================================================================
FROM node:24.12.0-slim //依赖node

ENV NODE_ENV=production \  # 设置环境
    TZ=Asia/Shanghai # 设置时区

# pm2 只装在运行时阶段
RUN npm install -g pnpm@11.5.2 pm2@5

# process.cwd() = /api，file.service 的 uploads 路径依赖它
WORKDIR /api

# 生产依赖
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

# 构建产物
COPY --from=builder ./dist ./dist // 将构建阶段的 ./dist  复制到/api/dist

# pm2 配置（在项目根，从 builder 拷到 /api）
COPY --from=builder ./ecosystem.config.js ./ecosystem.config.js # 将构建阶段的 .//ecosystem.config.js  复制到/api/ecosystem.config.js

# uploads 统一落到 /var/www/uploads
#COPY uploads ./uploads

# /api/uploads 与 /var/www/uploads 指向同一份数据
#RUN mkdir -p ./uploads/temp ./uploads/permanent

VOLUME ["/api/uploads"]
EXPOSE 3000

# pm2-runtime 前台运行，容器不退出
CMD ["pm2-runtime", "start", "ecosystem.config.js", "--env", "production"]

```



## 直接运行阶段

```dockerfile
# =============================================================================
# 运行时阶段：只装生产依赖 + 拷产物 + pm2
# =============================================================================
FROM node:24.12.0-slim //依赖node

ENV NODE_ENV=production \  # 设置环境
    TZ=Asia/Shanghai # 设置时区

# pm2 只装在运行时阶段
RUN npm install -g pnpm@11.5.2 pm2@5

# process.cwd() = /api，file.service 的 uploads 路径依赖它
WORKDIR /api

# 生产依赖
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

# 构建产物
COPY ./dist ./dist  // 将fockerfile根目录中的./dist  复制到/api/dist

# pm2 配置（在项目根，从 builder 拷到 /api）
COPY  ./ecosystem.config.js ./ecosystem.config.js # 将fockerfile根目录中的 .//ecosystem.config.js  复制到/api/ecosystem.config.js

VOLUME ["/api/uploads"]
EXPOSE 3000

# pm2-runtime 前台运行，容器不退出
CMD ["pm2-runtime", "start", "ecosystem.config.js", "--env", "production"]
```





本地打包时步骤：

```
docker build --platform linux/amd64 -t nest-api:latest .
打包完成后：
docker save -o nestjs-api.tar nestjs-api:latest // 打包下载
将 nestjs-api.tar 上传到你的服务器

docker load < ./nestjs-api.tar.gz   加载镜像文件

# 确认镜像在
docker images | grep nestjs-api

docker stop nestjs-api
docker rm nestjs-api
docker rmi nestjs-latest

docker run -d \
  --name nestjs-api \
  -p 3000:3000 \
  --add-host host.docker.internal:host-gateway \
  -v /var/www/uploads:/api/uploads \
  -v /var/www/.env:/api/.env:ro \
  --restart unless-stopped \
  nestjs-api:latest

```



命令运行

**docker run** 创建并启动一个新的容器。
**-d **  detached 模式（后台运行）。容器在后台运行，命令执行后立即返回，终端不会被容器占用。不加这个参数的话，容器的日志会直接输出到你的终端，按 `Ctrl+C` 容器就会停止。

**`--name nestjs-api`**  给容起名字
**-p 3000:3000**  端口映射，格式是 `宿主机端口:容器端口`
**-v /var/www/uploads:/var/www/uploads**  目录挂载（数据卷），格式是 `宿主机路径:容器路径`。

**--restart unless-stopped**  **重启策略**。定义容器在什么情况下自动重启：  `unless-stopped` 的意思是：**除了你手动 `docker stop` 停掉的容器之外**，其他情况（比如服务器重启、Docker 守护进程重启、容器异常退出）都会自动重新启动容器。

| 策略             | 含义                                             |
| :--------------- | :----------------------------------------------- |
| `no`             | 默认，从不自动重启                               |
| `always`         | 总是重启（包括手动 stop 后重启 Docker 也会拉起） |
| `on-failure`     | 仅非正常退出（退出码非 0）时重启                 |
| `unless-stopped` | 除手动停止外都重启 ✅ 推荐                        |





```cmd
docker run -d \
  --name nestjs-api \
  -p 3000:3000 \
  --add-host host.docker.internal:host-gateway \
  -v /var/www/uploads:/api/uploads \
  -v /var/www/.env:/api/.env:ro \
  --restart unless-stopped \
  nestjs-api:latest
```

```
docker ps
docker logs -f nestjs-api
curl http://127.0.0.1:3000
```

```
# 停止容器（保留容器，可再次启动）
docker stop nestjs-api

停止并删除容器（彻底移除）：
docker stop nestjs-api
docker rm nestjs-api
# 如果 stop 没反应，强制杀
docker kill nestjs-ap
#停掉所有运行中的容器：
docker stop $(docker ps -q)

# 看端口 3000 是否释放
ss -tlnp | grep 3000

# 看容器状态
docker ps -a | grep nestjs-api

# 进入运行容器
docker exec -it <容器名或ID> bash

# 查看容器
docker ps

# 停止并删除
docker stop <容器名称> 
# 删除镜像
docker rm <容器名称> 

# 如果要连镜像一起清理
docker rmi <镜像名或ID>

# 看 pm2 状态
pm2 list


```

```
后续更新部署流程
以后改了代码，重复这套：

powershell
# 本地
docker build --platform linux/amd64 -t nestjs-api:latest .
docker save -o nestjs-api.tar nestjs-api:latest
tar -czf nestjs-api.tar.gz nestjs-api.tar
scp nestjs-api.tar.gz root@服务器IP:/tmp/
bash
# 服务器
docker load < /tmp/nestjs-api.tar.gz
docker stop nestjs-api && docker rm nestjs-api
docker run -d --name nestjs-api -p 3000:3000 \
  -v /var/www/uploads:/var/www/uploads \
  --restart unless-stopped nestjs-api:latest
```


## 证书在哪 
```
/etc/ssl/certs/ca-certificates.crt
/etc/nginx/ssl/viewcrab.com_bundle.crt
/etc/nginx/ssl/admin.viewcrab.com.key
/etc/nginx/ssl/viewcrab.com_bundle.pem
/etc/nginx/ssl/viewcrab.com.key
/etc/nginx/ssl/admin.viewcrab.com_bundle.crt
/etc/nginx/ssl/admin.viewcrab.com_bundle.pem
```


