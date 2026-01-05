import {
  Controller,
  Get,
  UseGuards,
  Request,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { QuickCodeService } from './quickCode.service';
import { AuthGuard } from '@nestjs/passport';
import { QuickCodeGroup } from 'src/entities/quickCode.entity';
import { CreateQuickCodeGroupDto } from './quickCode.dto';
@Controller('/api/quickCode')
export class QuickCodeController {
  constructor(private readonly quickCodeService: QuickCodeService) {}
  @UseGuards(AuthGuard('jwt'))
  @Get('/tree')
  async getTree() {
    // req.user 获取jwt.strategy vailate返回的值;
    return {
      code: 0,
      data: await this.quickCodeService.findTree(), //this.jwtService.sign(res) process.env.JWT_SECRET,
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }

  // @UseGuards(AuthGuard('jwt'))
  // @Post('/create')
  // @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  // async create(@Body() data: CreateCategoryDto) {
  //   return {
  //     code: 0,
  //     data: await this.quickCodeService.create(data as Category), //this.jwtService.sign(res) process.env.JWT_SECRET,
  //     msg: '成功',
  //     timestamp: new Date().getTime(),
  //   };
  // }

  @UseGuards(AuthGuard('jwt'))
  @Post('/group/create')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async groupCreate(@Body() data: CreateQuickCodeGroupDto) {
    return {
      code: 0,
      data: await this.quickCodeService.createGroup(data as QuickCodeGroup), //this.jwtService.sign(res) process.env.JWT_SECRET,
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }
}
