# 试题功能模块

## 功能概述

完整的在线考试系统，支持多种题型、选项随机排列、自动判分和人工批改。

## 支持的题型

1. **判断题** - 正确/错误两种选项
2. **单选题** - 从多个选项中选择一个正确答案
3. **多选题** - 从多个选项中选择多个正确答案
4. **填空题** - 填写文本答案
5. **问答题** - 需要人工批改的主观题

## 核心特性

### 选项随机排列
- 支持对单选题和多选题的选项进行随机排列
- 基于用户ID的伪随机数生成器，保证同一用户的选项顺序一致
- 记录选项顺序用于正确判分

### 自动判分
- 判断题、单选题、多选题、填空题自动判分
- 多选题支持全对得分、部分对不得分

### 人工批改
- 问答题需要教师人工批改
- 支持输入得分和评语
- 所有问答题批改完成后自动计算总分

## 数据库表结构

### question (试题表)
- 存储所有试题信息
- 包含题型、内容、选项、答案、分值等

### exam_paper (试卷表)
- 存储试卷信息
- 包含总分、及格分、考试时长等

### exam_paper_question (试卷试题关联表)
- 关联试卷和试题
- 记录每题在试卷中的分值和排序

### exam_record (考试记录表)
- 记录每次考试的信息
- 包含考生、开始时间、结束时间、得分、状态等

### exam_answer (答题记录表)
- 记录每道题的答题情况
- 包含答案、得分、是否正确、选项顺序、评语等

## API 接口

### 试题管理
- `POST /api/questions` - 创建试题
- `GET /api/questions` - 查询试题列表
- `GET /api/questions/:id` - 获取试题详情
- `PUT /api/questions/:id` - 更新试题
- `DELETE /api/questions/:id` - 删除试题

### 试卷管理
- `POST /api/exam-papers` - 创建试卷
- `GET /api/exam-papers` - 查询试卷列表
- `GET /api/exam-papers/:id` - 获取试卷详情
- `PUT /api/exam-papers/:id` - 更新试卷
- `DELETE /api/exam-papers/:id` - 删除试卷

### 考试功能
- `POST /api/exam-papers/:id/start` - 开始考试
- `POST /api/exam-papers/submit` - 提交考试答案
- `GET /api/exam-papers/records/:id/result` - 获取考试结果

### 批改功能
- `GET /api/exam-papers/grading/pending` - 获取待批改列表
- `POST /api/exam-papers/grade` - 批改问答题

## 使用流程

### 1. 创建试题
1. 进入试题管理页面
2. 点击"添加试题"
3. 选择题型（单选/多选/判断/填空/问答）
4. 填写题目内容和选项（选择题）
5. 设置正确答案和分值
6. 选择题是否随机排列选项（仅选择题）
7. 保存

### 2. 创建试卷
1. 进入试卷管理页面
2. 点击"添加试卷"
3. 填写试卷标题、描述、总分、及格分、时长
4. 选择是否随机排列题目顺序
5. 保存

### 3. 配置试题
1. 在试卷列表中点击"配置试题"
2. 从左侧选择试题添加到右侧
3. 设置每题的分值
4. 保存配置

### 4. 开始考试
1. 在试卷列表中点击"开始考试"
2. 系统会生成随机排列的试题和选项
3. 考生作答
4. 提交试卷

### 5. 查看结果
1. 系统自动判分（除问答题外）
2. 显示得分和答题详情
3. 显示正确答案和解析

### 6. 批改问答题
1. 进入批改页面
2. 查看待批改的问答题列表
3. 点击"批改"查看考生答案
4. 输入得分和评语
5. 保存批改结果

## 选项随机排列算法

### 洗牌算法 (Fisher-Yates)
```typescript
// 生成随机顺序
for (let i = length - 1; i > 0; i--) {
  const j = seededRandom(i + 1, seed + i);
  [array[i], array[j]] = [array[j], array[i]];
}
```

### 基于种子的伪随机数
```typescript
// 保证同一用户的随机顺序一致
private seededRandom(max: number, seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash) % max;
}
```

### 答案转换
```typescript
// 将用户答案（基于新顺序）转换为原始答案
convertUserAnswerToOriginal(question, optionOrder, userAnswer) {
  // 找到用户选择在新顺序中的索引
  // 找到对应的原始索引
  // 返回原始选项key
}
```

## 计分规则

1. **单选题** - 选对得满分，选错得0分
2. **多选题** - 全对得满分，部分对或错选得0分
3. **判断题** - 选对得满分，选错得0分
4. **填空题** - 答案匹配得满分，不匹配得0分
5. **问答题** - 人工评分，0到满分之间

总分 = 所有题目得分之和
