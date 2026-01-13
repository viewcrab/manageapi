import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, Brackets } from 'typeorm';
import { Family } from './entities/family.entity';
import { FamilyMember, MemberStatus } from './entities/family.member.entity';
import { CreateFamilyDto, FamilyResponseDto } from './dto/family.dto';
import { plainToInstance } from 'class-transformer';
@Injectable()
export class FamilyService {
  constructor(
    @InjectRepository(Family)
    private familyRepository: Repository<Family>,
    @InjectRepository(FamilyMember)
    private familyMemberRepository: Repository<FamilyMember>,
    private dataSource: DataSource,
    // 👈 注入
  ) { }
  async create(dto: CreateFamilyDto): Promise<Family> {
    // ✅ 可选：检查家庭名称是否已存在（全局唯一 or 用户唯一）
    const existing = await this.familyRepository.findOne({
      where: { familyName: dto.familyName },
    });
    if (existing) {
      throw new ConflictException('家庭名称已存在');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    // 创建家庭实体
    const family = this.familyRepository.create({
      familyName: dto.familyName,
      desc: dto.desc || '',
      avatar: dto.avatar || '',
      ownerId: dto.ownerId,
    });

    const savedFamily = await queryRunner.manager.save(family);
    // 保存到数据库
    const familyMember = this.familyMemberRepository.create({
      userId: dto.ownerId,
      familyId: savedFamily.id,
      role: 'owner',
      status: 1,
    });
    await queryRunner.manager.save(familyMember);
    await queryRunner.commitTransaction();
    return savedFamily;
  }

  async findAllWithOwner(page: number, pageSize: number, keyword?: string) {
    const skip = (page - 1) * pageSize;
    const take = pageSize;

    const queryBuilder = this.familyRepository
      .createQueryBuilder('family')
      .leftJoinAndSelect('family.owner', 'owner')
      .select([
        'family.id',
        'family.familyName',
        'family.desc',
        'family.avatar',
        'family.createTime',
        'owner.id',
        'owner.name',
        'owner.nickname',
        'owner.userCode',
        'owner.avatar',
      ]);

    // ✅ 添加模糊搜索条件（如果 keyword 存在）
    if (keyword) {
      const searchKeyword = `%${keyword.trim()}%`; // %张% → 匹配包含“张”的字符串

      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('LOWER(family.familyName) LIKE LOWER(:keyword)', {
            keyword: searchKeyword,
          }).orWhere('LOWER(family.desc) LIKE LOWER(:keyword)', {
            keyword: searchKeyword,
          });
        }),
      );
    }

    const [families, total] = await queryBuilder
      .skip(skip)
      .take(take)
      .getManyAndCount();

    const list = plainToInstance(FamilyResponseDto, families);

    return {
      list,
      total,
      page,
      pageSize,
    };
  }
  // 申请加入家庭
  async applyToFamily(userId: string, familyId: string): Promise<void> {
    // 1. 检查家庭是否存在
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    // 2. 不能申请加入自己创建的家庭（可选规则）
    if (family.ownerId === userId) {
      throw new BadRequestException('你已是该家庭的家主，无需申请');
    }

    // 3. 检查是否已申请或已加入
    const existing = await this.familyMemberRepository.findOneBy({
      userId,
      familyId,
    });

    if (existing) {
      if (existing.status === MemberStatus.APPROVED) {
        throw new BadRequestException('你已经是该家庭成员');
      }
      if (existing.status === MemberStatus.PENDING) {
        throw new BadRequestException('你已提交申请，请勿重复操作');
      }

      if (existing.status === MemberStatus.DISABLED) {
        throw new BadRequestException('你已经被该家庭拉入黑名单, 不能申请');
      }

      if (existing.status === MemberStatus.INVITE) {
        throw new BadRequestException('你已经被邀请加入该家庭, 请点击同意即可加入');
      }

      // 如果是 rejected，允许重新申请 → 可更新状态为 pending
      existing.status = MemberStatus.PENDING;
      await this.familyMemberRepository.save(existing);
      return;
    }

    const application = this.familyMemberRepository.create({
      userId,
      familyId,
      status: MemberStatus.PENDING,
    });
    await this.familyMemberRepository.save(application);
  }

  // 邀请用户加入家庭
  async inviteToFamily(userId: string, familyId: string): Promise<void> {
    // 1. 检查家庭是否存在
    const family = await this.familyRepository.findOneBy({ id: familyId });
    if (!family) {
      throw new NotFoundException('家庭不存在');
    }

    // 2. 不能申请加入自己创建的家庭（可选规则）
    if (family.ownerId === userId) {
      throw new BadRequestException('不能邀请家主加入家庭');
    }

    // 3. 检查是否已申请或已加入
    const existing = await this.familyMemberRepository.findOneBy({
      userId,
      familyId,
    });

    if (existing) {
      if (existing.status === MemberStatus.APPROVED) {
        throw new BadRequestException('该用户已经是该家庭成员');
      }
      if (existing.status === MemberStatus.PENDING) {
        throw new BadRequestException('该用户已经申请加入该家庭，请审核一下');
      }

      if (existing.status === MemberStatus.DISABLED) {
        throw new BadRequestException('该用户已经被该家庭拉入黑名单, 不能申请');
      }

      if (existing.status === MemberStatus.INVITE) {
        throw new BadRequestException('该用已经被邀请加入该家庭, 等待用户同意');
      }

      // 如果是 rejected，允许重新申请 → 可更新状态为 pending
      existing.status = MemberStatus.PENDING;
      await this.familyMemberRepository.save(existing);
      return;
    }

    const application = this.familyMemberRepository.create({
      userId,
      familyId,
      status: MemberStatus.INVITE,
    });
    await this.familyMemberRepository.save(application);
  }
}
