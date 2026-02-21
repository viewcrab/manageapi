```
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash



export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"  # 加载 nvm
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"  # 可选：启用补全



source ~/.bashrc
```

## 安装mariadb数据库
```
sudo apt update
sudo apt upgrade -y


sudo mysql_secure_installation
```

itvwork_iteam_xkx_nxm_1129



-- 登录 MariaDB（在服务器上）
sudo mysql

-- 创建新用户（允许从任何 IP 连接）
CREATE USER 'admin'@'%' IDENTIFIED BY 'itvwork_xkx_nxm_1129';

-- 授予所需权限（按需调整）
GRANT ALL PRIVILEGES ON *.* TO 'admin'@'%' WITH GRANT OPTION;

-- 刷新权限
FLUSH PRIVILEGES;  
EXIT;

pm2 start dist/main.js --name "my-nestjs-api" --env production