import { Module } from '@nestjs/common';
import { TencentService } from './tencent.service';

/**
 * 腾讯云识别能力（OCR / ASR）。
 * 只导出 Service，不注册 controller —— 对外入口在业务模块里
 * （当前是 billing 的 /api/billings/ai/*），这样识别能力只被业务方按需引用。
 * ConfigModule 是 @Global 的，这里不用再 import。
 */
@Module({
  providers: [TencentService],
  exports: [TencentService],
})
export class TencentModule {}
