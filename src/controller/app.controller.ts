import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AppService } from '../service/app.service';

@ApiTags('基础')
@Controller('/api')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('/hello')
  @ApiOperation({ summary: '服务健康/欢迎接口' })
  getHello(): string {
    return this.appService.getHello();
  }
}
