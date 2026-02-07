import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  IsNotEmpty,
} from 'class-validator';

export class CreateQuickCodeDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  pid?: number; // 现在是 number


  @IsString()
  @IsNotEmpty({ message: '快码组码不能为空' })
  @MaxLength(100, { message: '快码组码长度不能大于100' })
  groupCode: string;

  @IsString()
  @IsNotEmpty({ message: '分类名称不能为空' })
  @MaxLength(100, { message: '分类名称文本长度不能大于100' })
  label: string;

  @IsString()
  @IsNotEmpty({ message: '分类值不能为空' })
  @MaxLength(100, { message: '分类值文本长度不能大于100' })
  value: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  icon?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: '描述文本长度不能大于255' })
  desc?: string;

  @IsOptional()
  createTime?: number; // 现在是 number

  @IsOptional()
  updateTime?: number; // 现在是 number
}

export class CreateQuickCodeGroupDto {
  @IsString()
  @IsNotEmpty({ message: '快码组名称不能为空' })
  @MaxLength(100, { message: '快码组名称文本长度不能大于100' })
  groupLabel: string;

  @IsString()
  @IsNotEmpty({ message: '快码组编码不能为空' })
  @MaxLength(100, { message: '快码组编码文本长度不能大于100' })
  groupValue: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  icon?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: '描述文本长度不能大于255' })
  desc?: string;

  @IsOptional()
  createTime?: number; // 现在是 number

  @IsOptional()
  updateTime?: number; // 现在是 number
};


export class CategoryTreeItem {
  id: number;
  pid: number | null;
  label: string;
  value: string;
  path: string;
  icon?: string;
  desc?: string;
  children?: CategoryTreeItem[];
}

// 查询快码组列表 DTO
export class QueryQuickCodeGroupDto {
  @IsOptional()
  @IsString()
  groupLabel?: string;

  @IsOptional()
  @IsString()
  groupValue?: string;

  @IsOptional()
  @IsInt()
  page?: number = 1;

  @IsOptional()
  @IsInt()
  pageSize?: number = 10;
}
