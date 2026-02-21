// dto/create-resource.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsArray,
  IsOptional,
  ValidateNested,
  IsObject,
  IsNotEmpty,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { Type, Exclude, Expose } from 'class-transformer';
export enum ResourceType {
  MENU = 'MENU',
  PAGE = 'PAGE',
  ELEMENT = 'ELEMENT',
}

export enum TerminalType {
  PC = 'PC',
  APP = 'APP',
  MINI_PROGRAM = 'MINI_PROGRAM',
}

class ExtendDto {
  @ApiPropertyOptional({ example: 10, description: '排序权重' })
  @IsOptional()
  order?: number;

  @ApiPropertyOptional({ example: false, description: '是否在菜单中隐藏' })
  @IsOptional()
  hidden?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: '页面是否开启 keep-alive 缓存',
  })
  @IsOptional()
  keepAlive?: boolean;

  // 允许其他任意字段（Swagger 不强制约束）
  [key: string]: any;
}

export class CreateResourceDto {
  @ApiPropertyOptional({
    example: 'res_user_delete_btn',
    description: '资源唯一标识（不传则自动生成 UUID）',
  })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional({
    example: 'menu_user_manage',
    description: '父级资源ID；根节点请留空或传 null',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  pid?: string | null;

  @ApiProperty({ example: '删除用户', description: '资源显示名称' })
  @IsNotEmpty()
  @IsString()
  resourceName: string;

  @ApiProperty({ example: 'code', description: '自定义编码' })
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  resourceCode?: string;

  @ApiProperty({
    example: 'btn:user:delete',
    description:
      '权限标识或路由路径\n• 页面：`/user/list`\n• 按钮：`btn:user:delete`（建议与后端接口权限一致）',
  })
  @IsString()
  @IsOptional()
  resourcePath?: string;

  @ApiProperty({
    enum: ResourceType,
    example: ResourceType.ELEMENT,
    description: '资源类型',
  })
  @IsEnum(ResourceType)
  type?: ResourceType;

  @ApiProperty({
    isArray: true,
    enum: TerminalType,
    example: [TerminalType.PC],
    description: '适用的终端类型（可多选）',
  })
  @IsArray()
  @IsEnum(TerminalType, { each: true })
  @IsOptional()
  resourceType: TerminalType[];

  @ApiProperty({
    example: 'ADMIN',
    description: '所属系统（用于多系统隔离）',
  })
  @IsNotEmpty()
  @IsString()
  system: string;

  @ApiPropertyOptional({
    example: 'icon-delete',
    description: '图标类名或路径',
  })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({
    type: () => ExtendDto,
    description: '扩展配置（JSON 对象）',
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ExtendDto)
  extend?: ExtendDto;
}

export class UpdateResourceDto extends PartialType(CreateResourceDto) {
  @ApiPropertyOptional({
    example: 'menu_user_manage',
    description: '新的父级资源ID；设为 null 表示移至根节点',
    nullable: true,
  })
  pid?: string | null; // 允许更新父节点

  @ApiPropertyOptional({
    example: 'res_user_delete_btn',
    description: '资源唯一标识（不传则自动生成 UUID）',
  })
  @IsOptional()
  @IsString()
  id: string;
}

export class ResourceIdDto {
  @ApiProperty({ example: 'res_user_list', description: '资源ID' })
  @IsNotEmpty()
  @IsString()
  id: string;
}

export class MoveResourceDto {
  @ApiProperty({
    example: 'id',
    description: '资源id',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  id: string;

  @ApiProperty({
    example: 'new_parent_id',
    description: '目标父节点ID；设为 null 表示移至根节点',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  targetPid: string | null;
}

export class ResourceTreeQueryDto {
  @ApiProperty({
    example: 'ADMIN',
    description: '所属系统（必填）',
  })
  @IsString()
  system: string;

  @ApiPropertyOptional({
    example: 'WEB',
    description: '终端类型过滤（可选）',
  })
  @IsOptional()
  @IsString()
  terminal?: string;
}

@Exclude()
export class ResourceTreeVo {
  @Expose()
  @ApiProperty({ example: 'res_user_list' })
  id: string;

  @Expose()
  @ApiPropertyOptional({ example: 'parent_id', nullable: true })
  pid: string | null;

  @Expose()
  @ApiProperty({ example: '用户管理' })
  resourceName: string;

  @Expose()
  @ApiProperty({ example: '/user/list' })
  resourcePath: string;

  @Expose()
  @ApiProperty({ enum: ['MENU', 'PAGE', 'ELEMENT'] })
  type: string;

  @Expose()
  @ApiProperty({ isArray: true, example: ['WEB', 'APP'] })
  resourceType: string[];

  @Expose()
  @ApiProperty({ example: 'ADMIN' })
  system: string;

  @Expose()
  @ApiPropertyOptional({ example: 'icon-user' })
  icon?: string;

  @Expose()
  @ApiPropertyOptional({ type: () => Object })
  extend?: Record<string, any>;

  @Expose()
  @ApiPropertyOptional({ type: () => [ResourceTreeVo] })
  @Type(() => ResourceTreeVo)
  children: ResourceTreeVo[];
}

export class ResourceElemntQueryDto {
  @ApiProperty({
    example: 'ADMIN',
    description: '所属系统（必填）',
  })
  @IsString()
  system: string;

  @ApiProperty({
    example: 'ADMIN',
    description: '父id',
  })
  @IsString()
  pid: string;
}
