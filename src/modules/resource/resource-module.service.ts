import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ResourceModule } from './entities/resource-module.entity';
import {
  CreateResourceModuleDto,
  UpdateResourceModuleDto,
  QueryResourceModuleDto,
} from './dto/resource-module.dto';
import { getTimeInt } from '@app/utils';
import { ResourceModuleRepository } from './resource-module.repository';

@Injectable()
export class ResourceModuleService {
  constructor(
    // ✅ Repository 模式：数据访问全部下沉到 ResourceModuleRepository
    private readonly moduleRepository: ResourceModuleRepository,
  ) {}

  async create(
    dto: CreateResourceModuleDto,
    userId?: string,
  ): Promise<ResourceModule> {
    // 检查 system 是否已存在
    const exists = await this.moduleRepository.findBySystem(dto.system);
    if (exists) {
      throw new BadRequestException(`系统标识 "${dto.system}" 已被占用`);
    }

    const module = this.moduleRepository.create({
      ...dto,
      createUser: userId,
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });

    return this.moduleRepository.save(module);
  }

  async update(dto: UpdateResourceModuleDto): Promise<ResourceModule> {
    const module = await this.moduleRepository.findById(dto.id);
    if (!module) {
      throw new NotFoundException('模块不存在');
    }

    // system 不可修改，忽略传入的 system
    Object.assign(module, {
      name: dto.name ?? module.name,
      description:
        dto.description !== undefined ? dto.description : module.description,
      updateTime: getTimeInt(),
    });

    return this.moduleRepository.save(module);
  }

  async remove(id: string): Promise<void> {
    const module = await this.moduleRepository.findById(id);
    if (!module) {
      throw new NotFoundException('模块不存在');
    }

    await this.moduleRepository.delete(id);
  }

  async findOne(id: string): Promise<ResourceModule> {
    const module = await this.moduleRepository.findById(id);
    if (!module) {
      throw new NotFoundException('模块不存在');
    }
    return module;
  }

  async findAll(query: QueryResourceModuleDto) {
    const { page = 1, pageSize = 10 } = query;
    const { list, total } = await this.moduleRepository.findList(query);
    return { list, total, page, pageSize };
  }

  /** 检查 system 是否已被占用（用于前端校验） */
  async checkSystemAvailable(
    system: string,
    excludeId?: string,
  ): Promise<boolean> {
    const taken = await this.moduleRepository.isSystemTaken(system, excludeId);
    return !taken;
  }
}
