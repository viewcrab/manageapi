import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { UserRole } from '@app/modules/auth/entities/user-role.entity';
import { Role } from '@app/modules/auth/entities/role.entity';

/**
 * 管理端守卫：要求当前用户（req.user.id，由前面的 JwtAuthGuard 注入）
 * 拥有 role_type === 'ADMIN' 的角色才放行，否则 403。
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user || !user.id) {
      throw new ForbiddenException('无权限访问');
    }

    const userRoles = await this.userRoleRepo.find({
      where: { userId: user.id },
    });
    if (!userRoles.length) {
      throw new ForbiddenException('无管理员权限');
    }

    const roleIds = userRoles.map((ur) => ur.roleId);
    const roles = await this.roleRepo.find({
      where: { id: In(roleIds), enabled: 'Y' },
    });

    if (!roles.some((r) => r.roleType === 'ADMIN')) {
      throw new ForbiddenException('无管理员权限');
    }
    return true;
  }
}
