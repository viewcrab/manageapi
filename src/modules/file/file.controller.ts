import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  GoneException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiConsumes,
} from '@nestjs/swagger';
import * as fs from 'fs';
import * as path from 'path';
import { nanoid } from 'nanoid';
import type { Request, Response } from 'express';
import { FileService, MAX_FILE_SIZE } from './file.service';
import { ConfirmDto, QueryFileDto, QueryTempFileDto, BatchAccessDto } from './file.dto';

/** uploads 根目录绝对路径 */
const UPLOADS_ROOT = path.join(process.cwd(), 'uploads');

/** 日期目录名 YYYYMMDD */
function getDateDir(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

/**
 * multer 磁盘存储：所有上传文件先保存到 uploads/temp/{date}/{nanoid}.ext
 */
const tempStorage = diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(UPLOADS_ROOT, 'temp', getDateDir());
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${nanoid(16)}${ext}`);
  },
});

@ApiTags('文件管理')
@ApiBearerAuth()
@Controller('/api/file')
export class FileController {
  constructor(private readonly fileService: FileService) {}

  /**
   * 上传文件
   * multipart/form-data: file + permanentIntent(Y/N)
   * 所有上传都先入临时区，返回临时 id + 临时 URL（2 小时有效）
   */
  @Post('/upload')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '上传文件（先入临时区，2 小时有效）' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary', description: '上传的文件' },
        permanentIntent: {
          type: 'string',
          enum: ['Y', 'N'],
          default: 'N',
          description: '是否转永久：Y-永久, N-临时',
        },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: tempStorage,
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('permanentIntent') permanentIntent: string = 'N',
  ) {
    if (!file) {
      throw new BadRequestException('文件不能为空');
    }
    return this.fileService.upload(file, permanentIntent);
  }

  /** 转永久（确认入库 / 手动变永久）*/
  @Post('/confirm')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '手动转永久（确认入库）' })
  @ApiBody({ type: ConfirmDto, description: '确认入库请求体' })
  async confirm(@Body() dto: ConfirmDto) {
    return this.fileService.confirm(dto);
  }

  /**
   * 生成「2 小时有效的临时访问地址」（永久文件）
   * 不返回 /static/ 真实路径，而是返回 /api/file/temp-stream/:tokenId
   * accessCount +1，updateTime 刷新
   */
  @Get('/access/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '生成临时访问地址（2 小时有效，访问次数 +1）' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async access(@Param('id') id: string) {
    return this.fileService.access(id);
  }

  /**
   * 生成「永久访问地址」（无时限，永久文件）
   * 返回 /api/file/perm-stream/:id 稳定接口，不暴露 /static/ 真实路径
   * accessCount +1，updateTime 刷新
   */
  @Get('/perm-url/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '生成永久访问地址（无时限，访问次数 +1）' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async permUrl(@Param('id') id: string) {
    return this.fileService.accessPermanent(id);
  }

  /**
   * 批量生成访问地址：type=temp 生成 2 小时临时地址，type=permanent 生成永久地址
   * 单条失败不影响其他，返回每条结果
   */
  @Post('/access/batch')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '批量生成访问地址（临时/永久）' })
  @ApiBody({ type: BatchAccessDto, description: '批量生成访问地址请求体' })
  async accessBatch(@Body() dto: BatchAccessDto) {
    return this.fileService.accessBatch(dto);
  }

  /**
   * 临时令牌流访问（不校验 JWT，临时 URL 可被前端 <img> 直接访问）
   * 校验 token 未过期后流式返回文件，过期返回 410 Gone
   */
  @Get('/temp-stream/:tokenId')
  @ApiOperation({ summary: '临时地址流访问（2 小时过期校验）' })
  @ApiParam({ name: 'tokenId', type: String, description: '临时访问令牌ID' })
  async tempStream(
    @Param('tokenId') tokenId: string,
    @Res() res: Response,
  ) {
    const info = await this.fileService.getAccessTokenFile(tokenId);
    if (info.expired) {
      throw new GoneException('临时访问地址已过期');
    }
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('文件不存在');
    }
    res.setHeader('Content-Type', info.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(info.originalName)}"`,
    );
    return res.sendFile(info.absPath);
  }

  /**
   * 永久地址流访问（不校验 JWT，稳定 URL 可被前端 <img> 直接访问）
   * 按 fileId 流式返回，无时限，不暴露 /static/ 真实路径
   */
  @Get('/perm-stream/:id')
  @ApiOperation({ summary: '永久地址流访问（无时限）' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async permStream(
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const info = await this.fileService.getPermanentFileForStream(id);
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('文件不存在');
    }
    const stat = fs.statSync(info.absPath);
    res.setHeader('Content-Type', info.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(info.originalName)}"`,
    );
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', String(stat.size));
    return res.sendFile(info.absPath);
  }

  /** 永久文件分页列表 */
  @Get('/list')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '永久文件列表' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '页码', example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, description: '每页数量', example: 10 })
  @ApiQuery({ name: 'originalName', required: false, type: String, description: '原始文件名（模糊搜索）' })
  @ApiQuery({ name: 'mimeType', required: false, type: String, description: '文件 MIME 类型' })
  async list(@Query() query: QueryFileDto) {
    return this.fileService.findList(query);
  }

  /** 临时文件分页列表（默认只返回未过期）*/
  @Get('/temp-list')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '临时文件列表' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: '页码', example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, description: '每页数量', example: 10 })
  @ApiQuery({ name: 'originalName', required: false, type: String, description: '原始文件名（模糊搜索）' })
  @ApiQuery({ name: 'mimeType', required: false, type: String, description: '文件 MIME 类型' })
  @ApiQuery({ name: 'includeExpired', required: false, type: Boolean, description: '是否包含已过期的临时文件' })
  async tempList(@Query() query: QueryTempFileDto) {
    return this.fileService.findTempList(query);
  }

  /** 永久文件详情 */
  @Get('/detail/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '永久文件详情' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async detail(@Param('id') id: string) {
    return this.fileService.findOne(id);
  }

  /** 临时文件详情 */
  @Get('/temp-detail/:tempId')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '临时文件详情' })
  @ApiParam({ name: 'tempId', type: String, description: '临时文件ID' })
  async tempDetail(@Param('tempId') tempId: string) {
    return this.fileService.findOneTemp(tempId);
  }

  /** 删除永久文件：删记录 + 物理文件 */
  @Delete('/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '删除永久文件' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async remove(@Param('id') id: string) {
    await this.fileService.remove(id);
    return { id };
  }

  /** 删除临时文件：删记录 + 物理文件（手动删除）*/
  @Delete('/temp/:tempId')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '删除临时文件' })
  @ApiParam({ name: 'tempId', type: String, description: '临时文件ID' })
  async removeTemp(@Param('tempId') tempId: string) {
    await this.fileService.removeTemp(tempId);
    return { tempId };
  }

  /** 手动清理过期临时文件 */
  @Post('/cleanup')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '清理过期临时文件' })
  async cleanup() {
    return this.fileService.cleanupExpired();
  }

  /**
   * 临时文件流访问（不校验 JWT，临时 URL 可被前端 <img> 直接访问）
   * 校验未过期后返回文件流，过期返回 410 Gone
   */
  @Get('/temp-access/:tempId')
  @ApiOperation({ summary: '临时文件流访问（2 小时过期校验）' })
  @ApiParam({ name: 'tempId', type: String, description: '临时文件ID' })
  async tempAccess(
    @Param('tempId') tempId: string,
    @Res() res: Response,
    @Req() _req: Request,
  ) {
    const info = await this.fileService.getTempFileForStream(tempId);
    if (info.expired) {
      throw new GoneException('临时文件已过期');
    }
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('临时文件不存在');
    }
    res.setHeader('Content-Type', info.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(info.originalName)}"`,
    );
    return res.sendFile(info.absPath);
  }
}
