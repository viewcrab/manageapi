import {
  Controller,
  Get,
  UseGuards,
  Request,
  Post,
  Body,
} from '@nestjs/common';
import { CategoryService } from './category.service';
import { AuthGuard } from '@nestjs/passport';
import { Category } from 'src/entities/category.entity';
@Controller('/api/category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}
  @UseGuards(AuthGuard('jwt'))
  @Get('/tree')
  async getTree() {
    // req.user 获取jwt.strategy vailate返回的值;
    return {
      code: 0,
      data: await this.categoryService.findTree(), //this.jwtService.sign(res) process.env.JWT_SECRET,
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }

  @Post('/create')
  async create(@Body() data: Category) {
    return {
      code: 0,
      data: await this.categoryService.create(data), //this.jwtService.sign(res) process.env.JWT_SECRET,
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }
}
