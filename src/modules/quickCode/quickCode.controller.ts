import {
  Controller,
  Get,
  UseGuards,
  Request,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
  Query,
  Put,
  Delete,
  Param,
} from '@nestjs/common';
import { QuickCodeService } from './quickCode.service';
import { AuthGuard } from '@nestjs/passport';
import {
  QuickCodeGroup,
  QuickCode,
} from '@app/modules/quickCode/quickCode.entity';
import {
  CreateQuickCodeGroupDto,
  QueryQuickCodeGroupDto,
  CreateQuickCodeDto,
} from './quickCode.dto';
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

  @UseGuards(AuthGuard('jwt'))
  @Get('/group/query')
  async getGroupList(@Query() query: QueryQuickCodeGroupDto) {
    return this.quickCodeService.findGroupList(query);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/group/create')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async groupCreate(@Body() data: CreateQuickCodeGroupDto) {
    return await this.quickCodeService.createGroup(data as QuickCodeGroup);
  }

  @UseGuards(AuthGuard('jwt'))
  @Put('/group/:id')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async groupUpdate(
    @Param('id') id: number,
    @Body() data: Partial<QuickCodeGroup>,
  ) {
    return await this.quickCodeService.updateGroup(id, data);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete('/group/:id')
  async groupDelete(@Param('id') id: number) {
    return await this.quickCodeService.deleteGroup(id);
  }

  // ==================== 快码接口 ====================

  @UseGuards(AuthGuard('jwt'))
  @Get('/query')
  async getQuickCodeList(@Query('groupValue') groupValue: string) {
    return await this.quickCodeService.findByGroupValue(groupValue);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/create')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async create(@Body() data: CreateQuickCodeDto) {
    return await this.quickCodeService.create(data as QuickCode);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/update')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async updateByPost(@Body() data: Partial<QuickCode> & { id: number }) {
    const { id, ...updateData } = data;
    return await this.quickCodeService.update(id, updateData);
  }

  @UseGuards(AuthGuard('jwt'))
  @Put('/:id')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async update(@Param('id') id: number, @Body() data: Partial<QuickCode>) {
    return await this.quickCodeService.update(id, data);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete('/:id')
  async delete(@Param('id') id: number) {
    return await this.quickCodeService.deleteQuickCode(id);
  }
}
