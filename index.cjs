const fs = require('fs');
const path = require('path');

// 配置项
const SRC_DIR = path.join(__dirname, 'src');
// 额外需要读取的根目录文件（包含环境变量文件）
const ROOT_FILES_TO_INCLUDE = ['.env', '.env.production']; 
const OUTPUT_FILE = path.join(__dirname, 'say/index.md');

// 允许读取的代码文件后缀
const ALLOWED_EXTENSIONS = ['.js', '.ts', '.jsx', '.tsx', '.vue', '.css', '.scss', '.html', '.json', '.md'];

// 递归读取文件夹内容的函数
async function readDirRecursive(dir, results = []) {
  const files = await fs.promises.readdir(dir, { withFileTypes: true });

  for (const file of files) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      // 如果是文件夹，继续递归读取
      await readDirRecursive(fullPath, results);
    } else {
      // 提取文件后缀
      const ext = path.extname(file.name).toLowerCase();
      // 判断是否为允许的代码文件
      const isAllowedCodeFile = ALLOWED_EXTENSIONS.includes(ext);

      if (isAllowedCodeFile) {
        try {
          const content = await fs.promises.readFile(fullPath, 'utf-8');
          results.push({
            path: path.relative(SRC_DIR, fullPath),
            content: content
          });
        } catch (err) {
          console.error(`读取文件失败: ${fullPath}`, err.message);
        }
      }
    }
  }
  return results;
}

// 根据文件后缀提取语言类型
function getLanguage(filePath) {
  const ext = path.extname(filePath).replace('.', '').toLowerCase();
  const langMap = {
    js: 'javascript', ts: 'typescript', jsx: 'jsx', tsx: 'tsx',
    vue: 'vue', css: 'css', scss: 'scss', html: 'html', json: 'json', md: 'markdown',
    env: 'dotenv' // 为 .env 文件指定高亮语言
  };
  return langMap[ext] || ext || 'text';
}

// 主执行函数
async function main() {
  if (!fs.existsSync(SRC_DIR)) {
    console.error('错误: 找不到 src 文件夹，请确保脚本在正确的目录下运行。');
    return;
  }

  console.log('正在读取 src 文件夹及环境变量文件...');
  const fileContents = await readDirRecursive(SRC_DIR);

  // 1. 额外读取根目录下的 .env 和 .env.production
  for (const fileName of ROOT_FILES_TO_INCLUDE) {
    const filePath = path.join(SRC_DIR, fileName);
    if (fs.existsSync(filePath)) {
      try {
        const content = await fs.promises.readFile(filePath, 'utf-8');
        // 将路径设为文件名，方便后续归类到 "总体"
        fileContents.push({ path: fileName, content: content });
      } catch (err) {
        console.error(`读取环境变量文件失败: ${filePath}`, err.message);
      }
    }
  }

  // 2. 按第一层路径进行分组
  const groupedFiles = {};
  for (const file of fileContents) {
    const pathParts = file.path.split(path.sep);
    // 判断它是不是一个直接放在 src 下的文件（没有子文件夹层级）
    const isDirectFile = pathParts.length === 1;
    
    // 如果是直接的文件（包含 .env），归入 "总体"；否则使用第一层文件夹名称
    const topLevelDir = isDirectFile ? '总体' : pathParts[0]; 

    if (!groupedFiles[topLevelDir]) {
      groupedFiles[topLevelDir] = [];
    }
    groupedFiles[topLevelDir].push(file);
  }

  // 3. 格式化输出内容
  const outputBlocks = [];
  for (const [topDir, files] of Object.entries(groupedFiles)) {
    // 每个分组生成一个 # 大标题
    let block = `# ${topDir}\n`;
    
    // 遍历该分组下的所有文件，生成 ## 路径和代码块
    for (const file of files) {
      const language = getLanguage(file.path);
      block += `## ${file.path}\n内容是：\n\`\`\`${language}\n${file.content}\n\`\`\`\n\n`;
    }
    
    outputBlocks.push(block.trim()); // 去除尾部多余换行
  }

  const outputData = outputBlocks.join('\n\n'); // 分组之间用两个换行符隔开

  // 写入到 txt 文件
  await fs.promises.writeFile(OUTPUT_FILE, outputData, 'utf-8');
  console.log(`✅ 成功! 共处理 ${fileContents.length} 个文件，结果已保存至: ${OUTPUT_FILE}`);
}

main().catch(console.error);