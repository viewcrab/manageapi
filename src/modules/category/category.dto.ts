import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  IsNotEmpty,
} from 'class-validator';

export class CreateCategoryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  pid?: number; // 现在是 number

  @IsString()
  @IsNotEmpty({ message: '分类名称不能为空' })
  @MaxLength(100)
  label: string;

  @IsString()
  @IsNotEmpty({ message: '分类值不能为空' })
  @MaxLength(100)
  value: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  desc?: string;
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
