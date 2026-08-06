# AI Prompt 独立成 md + 关键字路由

## Context

当前 AI 的 system prompt 硬编码在 [ai.service.ts](file:///d:/project/nestjs-api/src/modules/ai/ai.service.ts) 的 `SYSTEM_PROMPT` 常量里，改 prompt 要改代码、重新编译。且 langchain tool calling 由模型基于工具 description 自动决定，可能在非账单问题上误调用统计工具。

用户要求：
1. prompt 独立成 .md 文件，单独维护
2. 代码根据关键字判断是否调用统计助手——非账单问题不绑工具、不注入统计 prompt，走普通对话
3. 两个 md 分开：billing-stats.md（统计 system prompt）+ router.md（路由规则/关键字文档）

已确认决策：路由用**代码关键字匹配**（无额外 LLM 调用，快）；prompt 文件**两个 md 分开**。

## 实现

### 1. 新建 `src/modules/ai/prompts/billing-stats.md`
从 ai.service.ts 的 `SYSTEM_PROMPT` 常量原样迁移内容（账单统计助手 system prompt：调用 queryBillingStats 工具的规则 + `<<<chart>>>{JSON}<<<end>>>` 标记输出规则 + 示例）。纯文本 markdown，代码运行时读取后作为 SystemMessage 注入。

### 2. 新建 `src/modules/ai/prompts/router.md`
路由规则文档（作为代码关键字维护的单一来源 + 文档说明），包含：
- **调用统计助手的条件**：用户最新消息涉及账单金额统计、按平台/分类汇总、画柱状图/图表、消费占比等意图
- **关键字列表**（代码据此匹配）：账单、统计、平台、分类、金额、花了多少、消费、柱状图、图表、占比、汇总、总和、多少元
- **判断逻辑说明**：代码取最后一条 user 消息，命中任一关键字 → 走统计流程（绑工具 + 注入 billing-stats.md）；否则普通对话
- **不调用的情况**：闲聊、问好、与技术无关的问题等

### 3. `nest-cli.json` 加 assets 配置
让 .md 编译时复制到 dist（tsconfig outDir=dist，rootDir 默认 src，编译后 dist/modules/ai/）：
```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true,
    "assets": [
      { "include": "modules/ai/prompts/**/*.md" }
    ],
    "watchAssets": true
  }
}
```
运行时用 `path.join(__dirname, 'prompts', 'xxx.md')` 读取（编译后 `__dirname`=dist/modules/ai，md 在 dist/modules/ai/prompts/）。

### 4. `src/modules/ai/ai.service.ts` 改造

**删除** `SYSTEM_PROMPT` 常量。

**新增 import**：`import * as fs from 'fs'; import * as path from 'path';`

**懒加载 prompt**：
```ts
private billingStatsPromptCache: string | null = null;
private loadBillingStatsPrompt(): string {
  if (this.billingStatsPromptCache === null) {
    this.billingStatsPromptCache = fs.readFileSync(
      path.join(__dirname, 'prompts', 'billing-stats.md'),
      'utf-8',
    );
  }
  return this.billingStatsPromptCache;
}
```

**关键字数组**（与 router.md 一致）：
```ts
private static readonly BILLING_KEYWORDS = [
  '账单', '统计', '平台', '分类', '金额', '花了多少', '消费',
  '柱状图', '图表', '占比', '汇总', '总和', '多少元',
];
```

**路由判断**：
```ts
private isBillingStatsIntent(messages: ChatMessage[]): boolean {
  // 取最后一条 user 消息
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') {
      const text = this.extractContent(messages[i]);
      return AiService.BILLING_KEYWORDS.some((kw) => text.includes(kw));
    }
  }
  return false;
}
```

**streamChatWithTools 内**：`AiService.SYSTEM_PROMPT` → `this.loadBillingStatsPrompt()`

**新增统一入口**：
```ts
async streamChatAuto(
  messages: ChatMessage[],
  onToken: (token: string) => void,
  userId?: string,
): Promise<void> {
  if (this.isBillingStatsIntent(messages)) {
    this.logger.log('检测到账单统计意图，走工具流程');
    return this.streamChatWithTools(messages, onToken, userId);
  }
  return this.streamChat(messages, onToken);
}
```

### 5. `src/modules/ai/ai.controller.ts`
`this.aiService.streamChatWithTools(...)` → `this.aiService.streamChatAuto(...)`

## Critical Files
- `d:\project\nestjs-api\src\modules\ai\prompts\billing-stats.md`（新建，从 SYSTEM_PROMPT 迁移）
- `d:\project\nestjs-api\src\modules\ai\prompts\router.md`（新建，路由规则 + 关键字文档）
- `d:\project\nestjs-api\nest-cli.json`（加 assets 配置）
- `d:\project\nestjs-api\src\modules\ai\ai.service.ts`（删 SYSTEM_PROMPT + 加载 md + 关键字路由 + streamChatAuto）
- `d:\project\nestjs-api\src\modules\ai\ai.controller.ts`（切换到 streamChatAuto）

## 验证
1. `npx tsc -b --noEmit` 0 错误
2. `npx nest build` 后确认 `dist/modules/ai/prompts/billing-stats.md` 和 `router.md` 存在
3. 启动后端，提问"按平台统计账单金额画柱状图" → 日志显示"检测到账单统计意图"，走工具流程出图表
4. 提问"你好"或"今天天气怎样" → 不走工具，普通对话，无 `<<<chart>>>` 标记
5. 边界：提问"帮我画个图"（命中"图"但语义模糊）→ 命中关键字走统计流程，若无账单数据工具返回 null，AI 回答"暂无账单数据"（可接受）
