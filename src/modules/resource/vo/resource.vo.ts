import { Exclude, Expose, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

@Exclude()
export class ResourceTreeVo {
  @Expose()
  @ApiProperty({
    example: 'res_user_list',
    description: '资源唯一标识',
  })
  id: string;

  @Expose()
  @ApiPropertyOptional({
    example: 'parent_menu_id',
    description: '父资源ID（根节点为 null）',
    nullable: true,
  })
  pid: string | null;

  @Expose()
  @ApiProperty({
    example: '用户管理',
    description: '资源显示名称',
  })
  resourceName: string;

  @Expose()
  @ApiPropertyOptional({
    example: 'user:list',
    description: '资源编码（业务唯一标识）',
  })
  resourceCode?: string;

  @Expose()
  @ApiPropertyOptional({
    example: '/user/list',
    description:
      '路由路径或操作标识符\n• 菜单/页面：`/user/list`\n• 按钮：`btn:user:delete`',
  })
  resourcePath?: string;

  @Expose()
  @ApiProperty({
    enum: ['MENU', 'PAGE', 'ELEMENT'],
    example: 'MENU',
    description:
      '资源类型：\n- `MENU`：侧边栏菜单项\n- `PAGE`：页面入口\n- `ELEMENT`：页面内元素（如按钮）',
  })
  type: 'MENU' | 'PAGE' | 'ELEMENT';

  @Expose()
  @ApiProperty({
    isArray: true,
    enum: ['PC', 'APP', 'MINI_PROGRAM'],
    example: ['PC', 'APP'],
    description: '适用终端类型',
  })
  resourceType: ('PC' | 'APP' | 'MINI_PROGRAM')[];

  @Expose()
  @ApiProperty({
    example: 'ADMIN',
    description: '所属系统（用于多系统隔离）',
  })
  system: string;

  @Expose()
  @ApiPropertyOptional({
    example: 'icon-user',
    description: '图标名称或路径',
  })
  icon?: string;

  @Expose()
  @ApiPropertyOptional({
    type: () => Object,
    additionalProperties: true,
    example: { order: 10, hidden: false, keepAlive: true },
    description: '扩展属性（JSON对象）',
  })
  extend?: Record<string, any>;

  @Expose()
  @ApiProperty({
    example: 1,
    description: '排序值，数值越小越靠前',
  })
  sort: number;

  @Expose()
  @ApiProperty({
    example: 'Y',
    description: '是否启用',
  })
  enabled: 'Y' | 'N';

  @Expose()
  @ApiPropertyOptional({
    type: () => [ResourceTreeVo],
    description: '子资源列表（递归结构）',
  })
  @Type(() => ResourceTreeVo)
  children: ResourceTreeVo[];
}
