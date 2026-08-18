import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { ResourceModule } from './entities/resource-module.entity';
import {
  CreateResourceModuleDto,
  UpdateResourceModuleDto,
  QueryResourceModuleDto,
} from './dto/resource-module.dto';
import { getTimeInt } from '@app/utils';

@Injectable()
export class ResourceModuleService {
  constructor(
    @InjectRepository(ResourceModule)
    private moduleRepository: Repository<ResourceModule>,
  ) {}

  async create(dto: CreateResourceModuleDto, userId?: string): Promise<ResourceModule> {
    // 检查 system 是否已存在
    const exists = await this.moduleRepository.findOneBy({
      system: dto.system,
    });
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

  async update(dto: UpdateResourceModuleDto, userId?: string): Promise<ResourceModule> {
    const module = await this.moduleRepository.findOneBy({ id: dto.id });
    if (!module) {
      throw new NotFoundException('模块不存在');
    }

    // system 不可修改，忽略传入的 system
    Object.assign(module, {
      name: dto.name ?? module.name,
      description: dto.description !== undefined ? dto.description : module.description,
      updateTime: getTimeInt(),
    });

    return this.moduleRepository.save(module);
  }

  async remove(id: string): Promise<void> {
    const module = await this.moduleRepository.findOneBy({ id });
    if (!module) {
      throw new NotFoundException('模块不存在');
    }

    // 检查是否有关联的 resource（需从 resource 表查）
    // 注：这里需要注入 Resource Repository，简单起见先跳过
    // 实际使用可增加检查

    await this.moduleRepository.delete(id);
  }

  async findOne(id: string): Promise<ResourceModule> {
    const module = await this.moduleRepository.findOneBy({ id });
    if (!module) {
      throw new NotFoundException('模块不存在');
    }
    return module;
  }

  async findAll(query: QueryResourceModuleDto) {
    const { name, system, page = 1, pageSize = 10 } = query;

    const qb = this.moduleRepository.createQueryBuilder('m');

    if (name) {
      qb.andWhere('m.name LIKE :name', { name: `%${name}%` });
    }
    if (system) {
      qb.andWhere('m.system = :system', { system });
    }

    const [list, total] = await qb
      .orderBy('m.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return { list, total, page, pageSize };
  }

  /** 检查 system 是否已被占用（用于前端校验） */
  async checkSystemAvailable(system: string, excludeId?: string): Promise<boolean> {
    const qb = this.moduleRepository.createQueryBuilder('m').where('m.system = :system', { system });
    if (excludeId) {
      qb.andWhere('m.id != :excludeId', { excludeId });
    }
    const result = await qb.getOne();
    return !result;
  }
}