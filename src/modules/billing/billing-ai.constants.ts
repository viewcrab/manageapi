/**
 * 记账识别的体积上限。
 *
 * 单独成文件（值原样搬自原来的 tencent.constants.ts，常量本身没改）：
 * 识别已经搬去 aiapi，但这两个上限这边也得留一份 —— multer 在**上传阶段**就要挡，
 * 挡不住的话一个 20MB 的包会先被读进内存再被 aiapi 拒掉。
 * ⚠️ 必须与 aiapi/app/modules/bill/tencent.py 的同名常量保持一致。
 *
 * 注意「图片格式白名单」**不在这里**，它在 aiapi 的 bill/formats.py：multer 的
 * fileFilter 是在收到文件 part 时就被调用的（此刻 buffer 还没收完），拿不到完整
 * 字节去嗅探格式；体积能在这里挡是因为 limits 在收完之后才判定。别以为这边漏了。
 */

/**
 * 图片原始字节上限（5MB）：与 aiapi 的 OCR_IMAGE_MAX_BYTES 同步。
 * 名字里的 OCR 是历史遗留 —— 拍照识别现在走 DeepSeek 看图，这里只是上传期的
 * 体积闸门与前端体验边界（weiapp 上传前会把长边压到 1600 再转 JPEG，远小于此）。
 */
export const OCR_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * 音频原始字节上限：一句话识别 base64 后 ≤3MB → 编码前约 2.2MB。
 * 按 16k / 16bit / 单声道 wav（32KB/s）换算约 60 秒，与前端的 55 秒掐点吻合。
 */
export const ASR_AUDIO_MAX_BYTES = 2 * 1024 * 1024;
