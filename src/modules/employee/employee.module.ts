// src/modules/employee/employee.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmployeeController } from './employee.controller';
import { EmployeeAttachmentController } from './employee-attachment.controller';
import { EmployeeService } from './employee.service';
import { EmployeeAttachmentService } from './employee-attachment.service';
import { EmployeeLogService } from './employee-log.service';
import { EmployeeRepository } from './employee.repository';
import { EmployeeAttachmentRepository } from './employee-attachment.repository';
import { EmployeeLogRepository } from './employee-log.repository';
import { Employee } from './entities/employee.entity';
import { EmployeeAttachment } from './entities/employee-attachment.entity';
import { EmployeeLog } from './entities/employee-log.entity';
import { UserModule } from '@app/modules/user/user.module';
import { ArchitectureModule } from '@app/modules/architecture/architecture.module';
import { QuickCodeModule } from '@app/modules/quickCode/quickCode.module';
import { FileModule } from '@app/modules/file/file.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Employee, EmployeeAttachment, EmployeeLog]),
    UserModule,
    ArchitectureModule,
    QuickCodeModule,
    FileModule,
  ],
  controllers: [EmployeeController, EmployeeAttachmentController],
  providers: [
    EmployeeService,
    EmployeeAttachmentService,
    EmployeeLogService,
    EmployeeRepository,
    EmployeeAttachmentRepository,
    EmployeeLogRepository,
  ],
  exports: [EmployeeService],
})
export class EmployeeModule {}
