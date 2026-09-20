/**
 * 腾讯云 OCR / ASR 的常量与上限。
 * 单独成文件：这些值都可能被 .env 覆盖，调参数时不必翻 service。
 */

/**
 * 一句话识别支持的音频格式。
 * ⚠️ 没有 webm —— 而 Chrome / Android WebView 的 MediaRecorder 只能产出
 * `audio/webm;codecs=opus`（`audio/ogg` 会返回 false）。所以前端录音必须自己
 * 编码成 16k 单声道 wav 送上来，不能把 MediaRecorder 的产物直接转发给腾讯云。
 */
export const ASR_AUDIO_FORMATS = [
  'wav',
  'm4a',
  'mp3',
  'pcm',
  'ogg',
  'aac',
  'amr',
  'speex',
  'silk',
] as const;

export type AsrAudioFormat = (typeof ASR_AUDIO_FORMATS)[number];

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

/** 一句话识别单次最长 60 秒（服务端兜底；前端按 55 秒掐） */
export const ASR_MAX_SECONDS = 60;

/** 默认引擎与 OCR Action（均可被 .env 覆盖） */
export const DEFAULT_ASR_ENGINE = '16k_zh';
export const DEFAULT_OCR_ACTION = 'GeneralAccurateOCR';
export const DEFAULT_TENCENT_REGION = 'ap-guangzhou';

/** SDK 请求超时（秒）：默认为 60s，移动端等不起 */
export const TENCENT_REQ_TIMEOUT = 8;
