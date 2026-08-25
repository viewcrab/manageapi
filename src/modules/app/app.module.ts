import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppRepository } from './app.repository';
import { App } from './entities/app.entity';
import { AppVersion } from './entities/app-version.entity';

/**
 * 应用管理模块
 * - App：应用基础信息（名称/编码/类型/图标）
 * - AppVersion：多版本历史（版本号/更新内容/包文件/访问URL）
 * 应用类型用快码 APP_TYPE 组维护；图标与包文件复用文件管理模块（仅存 fileId 引用）
 */
@Module({
  imports: [TypeOrmModule.forFeature([App, AppVersion])],
  controllers: [AppController],
  providers: [AppService, AppRepository],
})
export class AppMgmtModule {}
