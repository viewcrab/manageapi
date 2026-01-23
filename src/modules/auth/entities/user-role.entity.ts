// entities/user-role.entity.ts
import {
  Entity,
  PrimaryColumn,
  Column,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { nanoid } from 'nanoid';
import { getTimeInt } from '@app/utils';

@Entity('user_role')
export class UserRole {
  @ApiProperty({ example: 'ur_xyz789', description: '关联ID' })
  @PrimaryColumn()
  id: string = nanoid(16);

  @ApiProperty({ example: 'user_123', description: '用户ID' })
  @Column({ length: 100, name: 'user_id' }) // 假设用户ID最长100字符
  userId: string;

  @ApiProperty({ example: 'role_admin', description: '角色ID' })
  @Column({ length: 16, name: 'role_id' })
  roleId: string;

  @ApiProperty({
    example: 171451751,
    description: '绑定时间，时间戳(秒)',
  })
  @Column({
    name: 'create_time',
    type: 'int',
    unsigned: true,
    default: getTimeInt(),
  })
  createTime: number;

  @ApiProperty({
    example: 'operator_id',
    description: '操作人ID（谁给用户分配的角色）',
  })
  @Column({ nullable: true, length: 100, name: 'create_user' })
  createUser: string;
}