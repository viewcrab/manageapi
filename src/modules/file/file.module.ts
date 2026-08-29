import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileController } from './file.controller';
import { FileService } from './file.service';
import { FileRepository } from './file.repository';
import { FileRecord } from './entities/file-record.entity';
import { FileTemp } from '@app/entities/file-temp.entity';
import { FileAccessToken } from './entities/file-access-token.entity';

/**
 * 文件管理模块
 * - FileTemp 临时文件实体：src/entities/file-temp.entity.ts（上传临时区，2h 过期）
 * - FileRecord 永久文件实体：./entities/file-record.entity.ts（确认入库后）
 * - FileAccessToken 永久文件临时访问令牌：./entities/file-access-token.entity.ts
 *   （永久文件对外暴露的「2 小时有效临时地址」，避免暴露 /static/ 真实路径）
 * 业务：上传先入临时区 → 手动转永久 → 生成访问地址（临时/永久两种）
 */
@Module({
  imports: [TypeOrmModule.forFeature([FileTemp, FileRecord, FileAccessToken])],
  controllers: [FileController],
  providers: [FileService, FileRepository],
  exports: [FileService, FileRepository],
})
export class FileModule {}
