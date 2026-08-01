import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileController } from './file.controller';
import { FileService } from './file.service';
import { FileRecord } from './entities/file-record.entity';
import { FileTemp } from '@app/entities/file-temp.entity';

/**
 * 文件管理模块
 * - FileTemp 临时文件实体：src/entities/file-temp.entity.ts
 * - FileRecord 永久文件实体：./entities/file-record.entity.ts
 * 业务：上传先入临时区（2 小时有效）→ 手动转永久 → 访问计数
 */
@Module({
  imports: [TypeOrmModule.forFeature([FileTemp, FileRecord])],
  controllers: [FileController],
  providers: [FileService],
})
export class FileModule {}
