// vo/role-detail.vo.ts
import { Exclude, Expose, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ResourceTreeVo } from '@app/modules/resource/vo/resource.vo';
import { User } from '@app/entities/user.entity';

@Exclude()
export class RoleDetailVo {
  @Expose()
  @ApiProperty({ example: 'role_admin' })
  id: string;

  @Expose()
  @ApiProperty({ example: '系统管理员' })
  roleName: string;

  @Expose()
  @ApiProperty({ example: 'ADMIN' })
  system: string;

  @Expose()
  @ApiProperty({ isArray: true, example: ['PC'] })
  roleType: string[];

  @Expose()
  @ApiPropertyOptional({ example: '拥有全部权限' })
  description?: string;

  @Expose()
  @ApiProperty({ example: 171451751 })
  createTime: number;

  @Expose()
  @ApiProperty({ example: 'user123' })
  createUser: string;

  @Expose()
  @ApiPropertyOptional({ example: 171451751 })
  updateTime?: number;

  @Expose()
  @ApiPropertyOptional({ example: 'user456' })
  updateUser?: string;

  @Expose()
  @ApiProperty({ example: 'Y' })
  enabled: 'Y' | 'N';

  @Expose()
  @ApiProperty({
    isArray: true,
    example: ['res_user_list', 'btn_user_delete'],
    description: '已授权的资源ID列表',
  })
  resourceIds: string[];
}

@Exclude()
export class RoleListVo {
  @Expose()
  @ApiProperty({ example: 'role_admin' })
  id: string;

  @Expose()
  @ApiProperty({ example: '系统管理员' })
  roleName: string;

  @Expose()
  @ApiProperty({ example: 'ADMIN' })
  system: string;

  @Expose()
  @ApiProperty({ isArray: true, example: 'ADMIN' })
  roleType: string;

  @Expose()
  @ApiPropertyOptional({ example: '拥有全部权限' })
  description?: string;

  @Expose()
  @ApiProperty({ example: 'Y' })
  enabled: 'Y' | 'N';

  @Expose()
  @ApiProperty({ example: 'afdjfds' })
  createUser: 'Y' | 'N';

  @Expose()
  @ApiProperty({ example: 171451751 })
  createTime: number;

  @Expose()
  @ApiProperty({ example: 1 })
  sort: number;

  @Expose()
  @ApiProperty({ example: '小哥' })
  createUserName: User;

  @Expose()
  @ApiProperty({ example: '小妹' })
  updateUserName: User;
}
@Exclude()
export class RoleWithMenuVo {
  @Expose()
  @ApiProperty({ type: () => RoleDetailVo })
  @Type(() => RoleDetailVo)
  role: RoleDetailVo;

  @Expose()
  @ApiProperty({ type: () => [ResourceTreeVo] })
  @Type(() => ResourceTreeVo)
  menuTree: ResourceTreeVo[];
}

