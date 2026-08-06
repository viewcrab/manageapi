# AI 工具查询账单统计 + EChart 图表渲染

## Context

当前 AI 助手（AIChatPanel）只能纯文本对话。用户希望 AI 能查询 billing 表按平台/账单分类统计金额，并在对话中渲染 echarts 柱状图。

需求已确认：
- 统计指标：`SUM(value)` 金额求和
- 时间范围：全量（不筛选时间）
- 维度：`platform`（平台，groupCode=`PLATFORM`）/ `billingType`（账单分类，groupCode=`BILLING_TYPE`）
- 图表类型：柱状图
- 保留按当前登录用户 userId 过滤（账单是用户私有数据）

## 架构

```
前端 sendMessage → POST /api/ai/chat (纯文本流，协议不变)
  ↓
后端 streamChatWithTools:
  1. bindTools([queryBillingStats]) + 注入 system prompt
  2. 循环 stream：chunk.content 文本 → onToken；chunk.tool_call_chunks → concat 累积
  3. stream 结束：finalChunk.tool_calls 有值 → 执行工具回填 ToolMessage → 下一轮；无值 → 结束
  4. 工具 queryBillingStats(dimension)：查 billing group by + sum(value)，复用 QuickCodeService 拿 label，拼装 echarts option
  5. system prompt 要求 AI 用 <<<chart>>>{option JSON}<<<end>>> 标记原样输出 chartOption
  ↓
前端 MessageBubble 解析 <<<chart>>> 标记 → text 段用 bytemd Viewer，chart 段用 EChartBubble
```

## 后端实现（nestjs-api）

### 1. `src/modules/ai/ai.module.ts`
加 `TypeOrmModule.forFeature([Billing])` + `imports: [QuickCodeModule]`（复用 QuickCodeService.findByGroupValue，与 billing.service.ts:155-157 同款）。

### 2. `src/modules/ai/ai.service.ts`（核心改造）

**import 新增**：
```ts
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AIMessageChunk, ToolMessage } from '@langchain/core/messages';
import { tool, DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import { Billing } from '@app/modules/billing/billing.entity';
import { QuickCodeService } from '@app/modules/quickCode/quickCode.service';
```

**构造函数注入**：`billingRepository: Repository<Billing>` + `quickCodeService: QuickCodeService`

**维度→groupCode 映射**（与 billing.service.ts:156-157 一致，大写）：
```ts
private static readonly DIMENSION_TO_GROUP = { platform: 'PLATFORM', billingType: 'BILLING_TYPE' };
```

**工具定义**（每请求重建以闭包绑定 userId，开销可忽略）：
```ts
private buildTool(userId?: string): DynamicStructuredTool {
  return tool(
    async ({ dimension }) => this.executeBillingStats(dimension, userId),
    {
      name: 'queryBillingStats',
      description: '查询账单金额统计。按维度(platform=平台/billingType=账单分类)对所有有效账单 value 求和，返回各分组金额、占比及 echarts 柱状图配置。用户问"按平台/分类统计花了多少钱""画柱状图"时调用。',
      schema: z.object({ dimension: z.enum(['platform', 'billingType']).describe("统计维度") }),
    },
  );
}
```

**executeBillingStats**：
- `billingRepository.createQueryBuilder().select('billing.${columnName}','key').addSelect('SUM(billing.value)','sumValue').where('enabled=:Y').andWhere('列 IS NOT NULL !=空').groupBy('列').orderBy('sumValue DESC')`，可选 `.andWhere('userId=:userId')`
- `getRawMany()` 返回 string（绕过 transformer），`Number(r.sumValue)`
- `quickCodeService.findByGroupValue(groupCode)` 拿 `[{value,label}]` 建 labelMap
- 组装 `items:[{key,label,value}]` + `total` + `buildBarChartOption()`
- 返回 `JSON.stringify({dimension, dimensionLabel, items, total, chartOption})`

**buildBarChartOption**：echarts 柱状图标准配置（title/tooltip 带 占比 formatter/xAxis category=label/yAxis value/series bar + itemStyle borderRadius + label 顶部金额）。空数据时 chartOption=null + 文案"暂无账单数据"。

**system prompt**（强约束 AI 用标记输出）：
```
你是账单统计助手。涉及账单金额统计/按平台分类汇总/画图表时，必须调用 queryBillingStats 工具。
拿到结果后，回复规则：
1. 用 <<<chart>>>{chartOption 完整 JSON}<<<end>>> 原样输出 chartOption（不修改、不省略、不再用代码块包裹）
2. 标记前后可附加文字分析（总额、最高项、占比）
3. JSON 必须是工具返回的 chartOption 原值
若 chartOption 为 null（无数据），不要输出标记，直接告知"暂无账单数据"。
与账单统计无关的问题正常回答，不调用工具。
```

**streamChatWithTools**（核心循环，保留原 streamChat 不动）：
```ts
async streamChatWithTools(messages, onToken, userId?, maxRounds=5) {
  const bound = this.getModel().bindTools([this.buildTool(userId)]);
  let conv = this.toLangchainMessages(messages);
  // 注入/替换 system prompt 到首位
  if (conv[0] instanceof SystemMessage) conv[0] = new SystemMessage(SYSTEM_PROMPT);
  else conv.unshift(new SystemMessage(SYSTEM_PROMPT));

  for (let round=0; round<=maxRounds; round++) {
    const stream = await bound.stream(conv);
    let finalChunk: AIMessageChunk | null = null;
    let toolStarted = false;
    for await (const chunk of stream) {
      finalChunk = finalChunk ? finalChunk.concat(chunk) : chunk;
      const text = extractText(chunk);  // 复用现有逻辑
      if (text) onToken(text);
      if (!toolStarted && chunk.tool_call_chunks?.length) {
        toolStarted = true; onToken('\n> 正在查询账单统计...\n\n');
      }
    }
    const toolCalls = finalChunk?.tool_calls || [];
    if (toolCalls.length === 0) return;  // 无工具调用，文本已流式输出，结束
    conv.push(new AIMessage({ content: finalChunk?.content ?? '', tool_calls: toolCalls }));
    for (const tc of toolCalls) {
      if (tc.name !== 'queryBillingStats') { conv.push(new ToolMessage({content:'未知工具',tool_call_id:tc.id||'',status:'error'})); continue; }
      try {
        const result = await this.executeBillingStats(tc.args.dimension, userId);
        conv.push(new ToolMessage({ content: result, tool_call_id: tc.id||'', name:'queryBillingStats', status:'success' }));
      } catch (err) {
        conv.push(new ToolMessage({ content:`执行失败: ${err.message}`, tool_call_id: tc.id||'', name:'queryBillingStats', status:'error' }));
      }
    }
  }
  onToken('\n[已达到最大工具调用轮数]');
}
```

> `AIMessageChunk.concat` 按 index 自动合并 tool_call_chunks 并填充 tool_calls（d.ts:104-150 验证）。`extractText` 复用现有 chunk.content string|ContentPart[] 解析逻辑，抽成私有方法。

### 3. `src/modules/ai/ai.controller.ts`
- `@Req() req: Request`，`userId = (req.user as any)?.id`（JwtStrategy validate 返回 {id,...}）
- `streamChat` → `streamChatWithTools(messages, onToken, userId)`
- 纯文本流协议不变（res.write(token)）

## 前端实现（vite-react-admin）

### 1. 安装依赖
`pnpm add echarts echarts-for-react`（React 19 兼容，3.0.2+）

### 2. 新建 `src/components/chat/EChartBubble.tsx`
- props: `optionJson: string`
- `useEffect` 内 `JSON.parse(optionJson)` → setOption，catch 显示降级提示
- `ReactECharts` from `echarts-for-react` + `import * as echarts from 'echarts'`
- 容器 width:100% height:300，svg 渲染，`notMerge`
- option.series[0].data 为空时显示"暂无数据"

### 3. 改造 `src/components/chat/AIChatPanel.tsx`
- `import EChartBubble from './EChartBubble'`

**新增 parseAiContent**（解析 <<<chart>>> 标记）：
```ts
type ParsedSegment = {type:'text';content:string} | {type:'chart';content:string} | {type:'chart-pending'};
const CHART_RE = /<<<chart>>>([\s\S]*?)<<<end>>>/g;       // 完整闭合（非贪婪，匹配换行）
const CHART_PENDING_RE = /<<<chart>>>([\s\S]*)$/;          // 尾部未闭合（流式中）
function parseAiContent(content): ParsedSegment[] {
  // 1. 匹配所有完整 chart 块
  // 2. 检测尾部未闭合 chart（流式半截 JSON）
  // 3. 按序生成 segments：完整块→chart，未闭合→chart-pending，其余→text
  // 4. 过滤空 text
}
```

**改造 MessageBubble**：
- 用户消息：不变（纯文本）
- AI 消息：`const segments = parseAiContent(content)`
  - segments 为空 → 原 `<Viewer value={content}/>`
  - 否则遍历 segments：
    - `text` → `<Viewer value={seg.content}/>`
    - `chart` → `<EChartBubble optionJson={seg.content}/>`
    - `chart-pending` → "图表生成中..." 占位（流式未闭合时不渲染半截 JSON，避免抖动）

## 风险与缓解

| 风险 | 缓解 |
|---|---|
| DeepSeek 流式不返回 tool_call_chunks | AIMessageChunk.concat 已验证按 index 合并。若仍空，降级用 `collapseToolCallChunks`（@langchain/core/messages 导出）或第1轮 invoke 非流式拿 tool_calls |
| AI 不按 <<<chart>>> 格式输出 | system prompt 强约束+示例；前端未识别标记透传为文本（不报错，最坏显示原始 JSON 文本） |
| 流式 chart JSON 半截抖动 | parseAiContent 区分 chart(闭合)/chart-pending(未闭合)，未闭合显示占位 |
| billing.type vs billingType 混淆 | 只用 billingType 列（DIMENSION_TO_GROUP 映射），绝不读 billing.type |
| groupCode 大小写 | 用大写 'PLATFORM'/'BILLING_TYPE'（billing.service.ts:156-157 验证） |
| bindTools 每请求重绑 | tool() 仅元数据封装，无网络开销，可接受 |

## Critical Files
- `d:\project\nestjs-api\src\modules\ai\ai.module.ts`（加 TypeOrmModule.forFeature([Billing]) + import QuickCodeModule）
- `d:\project\nestjs-api\src\modules\ai\ai.service.ts`（工具定义 + executeBillingStats + buildBarChartOption + streamChatWithTools + system prompt）
- `d:\project\nestjs-api\src\modules\ai\ai.controller.ts`（取 req.user.id + 切换 streamChatWithTools）
- `d:\project\vite-react-admin\src\components\chat\EChartBubble.tsx`（新建）
- `d:\project\vite-react-admin\src\components\chat\AIChatPanel.tsx`（parseAiContent + MessageBubble 改造）

## 验证
1. 后端：`npx tsc -b --noEmit` 0 错误
2. 前端：`npx tsc -b --noEmit` 0 错误（排除预存 3d.earth.tsx）
3. 后端 curl：`curl -N -X POST http://localhost:3000/api/ai/chat -H "x-access-token: TOKEN" -H "Content-Type: application/json" -d '{"messages":[{"role":"user","parts":[{"type":"text","text":"按平台统计账单金额并画柱状图"}]}]}'`，输出含 `<<<chart>>>{...}<<<end>>>`
4. 端到端：AIChatPanel 提问"按平台统计花了多少钱，画个柱状图" → 先显示"正在查询账单统计..." → 文本分析 + echarts 柱状图渲染
