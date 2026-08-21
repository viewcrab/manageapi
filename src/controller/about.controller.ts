import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AboutService } from '../service/about.service';

@ApiTags('关于')
@Controller('/api/about')
export class AboutController {
  constructor(private readonly aboutService: AboutService) {}

  @Get('/query')
  @ApiOperation({ summary: '获取关于信息' })
  getHello(): string {
    return this.aboutService.getAbout();
  }
}
