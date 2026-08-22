// src/common/middleware/swagger-auth.middleware.ts
import { NextFunction, Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';
import { TOKEN_HEADER_NAME } from '@app/common/guards/jwt.strategy';

export const SWAGGER_AUTH_COOKIE = 'swagger_token';
export const SWAGGER_LOGIN_PATH = '/api-docs/login';

interface SwaggerTokenPayload {
  id: string | number;
  userCode: string;
  mobile?: string;
  tokenType?: string;
}

/**
 * 生成 Swagger 文档访问鉴权中间件
 *
 * 认证来源优先级：
 *  1. Header `x-access-token`（或 `Authorization: Bearer xxx`）
 *  2. Query 参数 `token`（方便 curl / 脚本直接访问 `/api-docs?token=xxx`）
 *  3. Cookie `swagger_token`（登录页或首次认证后种下，供 Swagger UI 浏览器端
 *     后续拉取 `/api-docs-json`、`swagger-ui-init.js` 自动携带）
 *
 * 未认证行为：
 *  - 浏览器页面导航（Accept 含 text/html）→ 弹出登录页
 *  - 其余请求（curl / 接口 JSON / 静态资源）→ 401 JSON
 *
 * 与 JwtStrategy 校验规则保持一致：拒绝 refreshToken，必须包含 id/userCode。
 */
export function createSwaggerAuthMiddleware() {
  const logger = new Logger('SwaggerAuth');
  const jwtService = new JwtService({ secret: process.env.JWT_SECRET });

  return function swaggerAuth(req: Request, res: Response, next: NextFunction) {
    // 登录接口放行（无需携带令牌）
    if (req.method === 'POST' && isLoginPath(req)) {
      return next();
    }

    const token = extractToken(req);
    const payload = token ? verifyToken(jwtService, token) : null;

    if (!payload) {
      logger.warn(`[SwaggerAuth] 未认证访问: ${req.method} ${req.originalUrl}`);
      // 浏览器页面导航 → 登录页；其余 → 401 JSON
      if (isBrowserNavigation(req)) {
        return res.status(200).type('html').send(LOGIN_HTML);
      }
      return rejectUnauthorized(res);
    }

    // 认证通过：种下 Cookie，供浏览器端 Swagger UI 的后续请求自动携带
    res.cookie(SWAGGER_AUTH_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 2 * 60 * 60 * 1000, // 与 access token 有效期（2h）一致
      path: '/',
    });

    return next();
  };
}

/** 校验并解析令牌，返回 null 表示无效 */
function verifyToken(
  jwtService: JwtService,
  token: string,
): SwaggerTokenPayload | null {
  try {
    const payload = jwtService.verify<SwaggerTokenPayload>(token);
    // 与 JwtStrategy 校验一致：拒绝刷新令牌、缺少必要字段的令牌
    if (
      !payload.tokenType ||
      payload.tokenType === 'refershToken' ||
      !payload.id ||
      !payload.userCode
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/** 判断是否为 Swagger 登录接口 */
function isLoginPath(req: Request): boolean {
  return req.path === '/login' || req.originalUrl.endsWith(SWAGGER_LOGIN_PATH);
}

/** 判断是否为浏览器页面导航（非接口调用） */
function isBrowserNavigation(req: Request): boolean {
  const accept = req.headers.accept || '';
  return accept.includes('text/html');
}

/** 提取令牌：Header / Bearer / Query / Cookie */
function extractToken(req: Request): string | null {
  const headerValue = req.headers[TOKEN_HEADER_NAME.toLowerCase()];
  if (typeof headerValue === 'string' && headerValue.length > 0) {
    return headerValue.startsWith('Bearer ')
      ? headerValue.substring(7).trim()
      : headerValue.trim();
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }

  if (typeof req.query?.token === 'string' && req.query.token.length > 0) {
    return req.query.token.trim();
  }

  const cookie = getCookie(req, SWAGGER_AUTH_COOKIE);
  if (cookie) {
    return cookie;
  }

  return null;
}

/** 手动解析 Cookie（项目未引入 cookie-parser） */
function getCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;

  const match = header
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

function rejectUnauthorized(res: Response) {
  res.status(401).json({
    statusCode: 401,
    message: '请先登录后再访问接口文档',
    error: 'Unauthorized',
    hint: '请在请求中携带访问令牌，例如 /api-docs?token=<access_token>',
  });
}

/** Swagger 文档登录页（未认证的浏览器访问时弹出） */
const LOGIN_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>API 文档登录</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    min-height: 100vh;
    display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #0f2027, #203a43, #2c5364);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif;
  }
  .card {
    width: 360px; background: #fff; border-radius: 12px;
    padding: 40px 32px 32px; box-shadow: 0 20px 60px rgba(0,0,0,.35);
  }
  h1 { font-size: 22px; text-align: center; color: #1f2933; margin-bottom: 8px; }
  .sub { text-align: center; color: #7b8794; font-size: 14px; margin-bottom: 28px; }
  .field { margin-bottom: 18px; }
  label { display: block; font-size: 13px; color: #52606d; margin-bottom: 6px; }
  input {
    width: 100%; height: 42px; padding: 0 12px; font-size: 14px;
    border: 1px solid #d9e2ec; border-radius: 8px; outline: none;
    transition: border-color .15s, box-shadow .15s;
  }
  input:focus { border-color: #2c7be5; box-shadow: 0 0 0 3px rgba(44,123,229,.15); }
  .error { color: #d64545; font-size: 13px; min-height: 20px; margin-bottom: 12px; }
  button {
    width: 100%; height: 44px; border: none; border-radius: 8px;
    background: #2c7be5; color: #fff; font-size: 15px; cursor: pointer;
    transition: background .15s;
  }
  button:hover { background: #2367c9; }
  button:disabled { background: #9dbdf0; cursor: not-allowed; }
</style>
</head>
<body>
  <div class="card">
    <h1>📚 API 接口文档</h1>
    <p class="sub">请登录后查看接口文档</p>
    <form id="loginForm" novalidate>
      <div class="field">
        <label for="userCode">账号</label>
        <input id="userCode" name="userCode" type="text" placeholder="请输入账号" autocomplete="username" required>
      </div>
      <div class="field">
        <label for="password">密码</label>
        <input id="password" name="password" type="password" placeholder="请输入密码" autocomplete="current-password" required>
      </div>
      <div class="error" id="error"></div>
      <button type="submit" id="submitBtn">登 录</button>
    </form>
  </div>
  <script>
    const form = document.getElementById('loginForm');
    const errorEl = document.getElementById('error');
    const btn = document.getElementById('submitBtn');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorEl.textContent = '';
      btn.disabled = true;
      btn.textContent = '登录中...';
      try {
        const fd = new FormData(form);
        const res = await fetch('/api-docs/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userCode: fd.get('userCode'), password: fd.get('password') }),
        });
        if (res.ok) {
          location.href = '/api-docs';
        } else {
          const data = await res.json().catch(() => ({}));
          errorEl.textContent = data.message || '登录失败，请重试';
        }
      } catch (err) {
        errorEl.textContent = '网络错误，请重试';
      } finally {
        btn.disabled = false;
        btn.textContent = '登 录';
      }
    });
  </script>
</body>
</html>`;
