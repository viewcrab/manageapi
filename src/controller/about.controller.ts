import { Controller, Get } from '@nestjs/common';
import { AboutService } from '../service/about.service';

@Controller('/api/about')
export class AboutController {
  constructor(private readonly aboutService: AboutService) {}

  @Get('/query')
  getHello(): string {
    return this.aboutService.getAbout();
  }
}
