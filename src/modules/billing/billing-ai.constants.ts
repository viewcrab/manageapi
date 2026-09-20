/**
 * 记账识别的体积上限。
 *
 * 单独成文件（值原样搬自原来的 tencent.constants.ts，常量本身没改）：
 * 识别已经搬去 aiapi，但这两个上限这边也得留一份 —— multer 在**上传阶段**就要挡，
 * 挡不住的话一个 20MB 的包会先被读进内存再被 aiapi 拒掉。
 * ⚠️ 必须与 aiapi/app/modules/bill/tencent.py 的同名常量保持一致。
 */

/**
 * 图片 base64 上限：腾讯云 OCR 要求编码后 ≤7MB，这里按编码前的 5MB 收
 * （base64 膨胀约 4/3，留足余量）。
 */
export const OCR_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * 音频原始字节上限：一句话识别 base64 后 ≤3MB → 编码前约 2.2MB。
 * 按 16k / 16bit / 单声道 wav（32KB/s）换算约 60 秒，与前端的 55 秒掐点吻合。
 */
export const ASR_AUDIO_MAX_BYTES = 2 * 1024 * 1024;
