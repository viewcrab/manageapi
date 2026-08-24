import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '@app/common/decorators/public.decorator';
import { AboutService } from '../service/about.service';

@ApiTags('关于')
@Public()
@Controller('/api/about')
export class AboutController {
  constructor(private readonly aboutService: AboutService) {}

  @Get('/query')
  @ApiOperation({ summary: '获取关于信息' })
  getHello(): string {
    return this.aboutService.getAbout();
  }
}
