import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  GoneException,
  UnauthorizedException,
} from '@nestjs/common';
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
import type { Response } from 'express';
import { FileService, MAX_FILE_SIZE } from './file.service';
import { Public } from '@app/common/decorators/public.decorator';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';
import {
  ConfirmDto,
  QueryFileDto,
  QueryTempFileDto,
  BatchAccessDto,
  CreateAddressDto,
} from './file.dto';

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
    @CurrentUserId() userId: string,
  ) {
    if (!file) {
      throw new BadRequestException('文件不能为空');
    }
    return this.fileService.upload(file, permanentIntent, userId);
  }

  /**
   * 上传临时图片（需登录）
   * 入临时区但时效只有 1 小时，返回免登录临时地址 /api/file/temp-access/:tempId
   * 仅接受 image/* 类型文件（fileFilter 拦截）
   */
  @Post('/temp-image')
  @ApiOperation({ summary: '上传临时图片（1 小时有效，免登录访问）' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary', description: '图片文件' },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: tempStorage,
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(new BadRequestException('仅支持上传图片文件'), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadTempImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUserId() userId: string,
  ) {
    if (!file) {
      throw new BadRequestException('文件不能为空');
    }
    return this.fileService.uploadTempImage(file, userId);
  }

  /** 转永久（确认入库 / 手动变永久）*/
  @Post('/confirm')
  @ApiOperation({ summary: '手动转永久（确认入库）' })
  @ApiBody({ type: ConfirmDto, description: '确认入库请求体' })
  async confirm(@Body() dto: ConfirmDto, @CurrentUserId() userId: string) {
    return this.fileService.confirm(dto, userId);
  }

  /**
   * 生成「2 小时有效的临时访问地址」（永久文件）
   * 不返回 /static/ 真实路径，而是返回 /api/file/temp-stream/:tokenId
   * accessCount +1，updateTime 刷新
   */
  @Get('/access/:id')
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
  @ApiOperation({ summary: '批量生成访问地址（临时/永久）' })
  @ApiBody({ type: BatchAccessDto, description: '批量生成访问地址请求体' })
  async accessBatch(@Body() dto: BatchAccessDto) {
    return this.fileService.accessBatch(dto);
  }

  /**
   * 生成地址（登录）：为储存区文件创建 token 型地址，四种类型可选
   * 关键：访问接口只认登记过的 token —— 未生成的地址无法访问
   */
  @Post('/address')
  @ApiOperation({ summary: '生成地址（免登录永久/登录永久/1h登录/1h免登）' })
  @ApiBody({ type: CreateAddressDto, description: '生成地址请求体' })
  async createAddress(@Body() dto: CreateAddressDto) {
    return this.fileService.createAddress(dto);
  }

  /**
   * 免登录地址流访问（@Public）：只认登记过的 token（perm-anon/temp-anon）
   * 未生成或类型不匹配 → 404；临时地址过期（1h）→ 410；实际访问计数 +1
   */
  @Public()
  @Get('/addr/public/:tokenId')
  @ApiOperation({ summary: '免登录地址流访问（perm-anon/temp-anon）' })
  @ApiParam({ name: 'tokenId', type: String, description: '地址令牌ID' })
  async addrPublic(@Param('tokenId') tokenId: string, @Res() res: Response) {
    const info = await this.fileService.getAddressFileForStream(tokenId, false);
    if (info.expired) {
      throw new GoneException('临时地址已过期');
    }
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('文件不存在');
    }
    await this.fileService.incrementAccess(info.fileId);
    res.setHeader('Content-Type', info.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(info.originalName)}"`,
    );
    return res.sendFile(info.absPath);
  }

  /**
   * 登录地址流访问（需登录，token 可放 ?token= 或 Header）：只认登记过的 token（perm-auth/temp-auth）
   * 未生成或类型不匹配 → 404；临时地址过期（1h）→ 410；实际访问计数 +1
   */
  @Get('/addr/auth/:tokenId')
  @ApiOperation({ summary: '登录地址流访问（perm-auth/temp-auth，需 JWT）' })
  @ApiParam({ name: 'tokenId', type: String, description: '地址令牌ID' })
  async addrAuth(@Param('tokenId') tokenId: string, @Res() res: Response) {
    const info = await this.fileService.getAddressFileForStream(tokenId, true);
    if (info.expired) {
      throw new GoneException('临时地址已过期');
    }
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('文件不存在');
    }
    await this.fileService.incrementAccess(info.fileId);
    res.setHeader('Content-Type', info.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(info.originalName)}"`,
    );
    return res.sendFile(info.absPath);
  }

  /**
   * 临时令牌流访问（免登录，临时 URL 可被前端 <img> 直接访问）
   * 校验 token 未过期后流式返回文件，过期返回 410 Gone
   */
  @Public()
  @Get('/temp-stream/:tokenId')
  @ApiOperation({ summary: '临时地址流访问（2 小时过期校验）' })
  @ApiParam({ name: 'tokenId', type: String, description: '临时访问令牌ID' })
  async tempStream(@Param('tokenId') tokenId: string, @Res() res: Response) {
    const info = await this.fileService.getAccessTokenFile(tokenId);
    if (info.expired) {
      throw new GoneException('临时访问地址已过期');
    }
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('文件不存在');
    }
    // 实际访问计数 +1（文件被真实读取才计）
    await this.fileService.incrementAccess(info.fileId);
    res.setHeader('Content-Type', info.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(info.originalName)}"`,
    );
    return res.sendFile(info.absPath);
  }

  /**
   * 永久地址流访问（免登录，稳定 URL 可被前端 <img> / 外部分享直接访问）
   * 按 fileId 流式返回，无时限，不暴露 /static/ 真实路径；实际访问计数 +1
   */
  @Public()
  @Get('/perm-stream/:id')
  @ApiOperation({ summary: '永久地址流访问（无时限）' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async permStream(@Param('id') id: string, @Res() res: Response) {
    const info = await this.fileService.getPermanentFileForStream(id);
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('文件不存在');
    }
    // 实际访问计数 +1（文件被真实读取才计）
    await this.fileService.incrementAccess(id);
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

  /**
   * 永久地址流访问（需登录，全局 JwtAuthGuard 把关）。
   * 供微应用 zip 包下载等受保护场景使用：包文件不应被免登录公开下载。
   * 与公开的 perm-stream 行为一致（流式、无时限、不暴露真实路径、访问计数 +1），
   * 仅多了登录校验；Flutter 端 http.dio 拦截器会自动携带 x-access-token。
   */
  @Get('/perm-stream-auth/:id')
  @ApiOperation({ summary: '永久地址流访问（需登录，供微应用包下载等受保护场景）' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async permStreamAuth(@Param('id') id: string, @Res() res: Response) {
    const info = await this.fileService.getPermanentFileForStream(id);
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('文件不存在');
    }
    // 实际访问计数 +1（文件被真实读取才计）
    await this.fileService.incrementAccess(id);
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
  @ApiOperation({ summary: '永久文件列表' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: '页码',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: '每页数量',
    example: 10,
  })
  @ApiQuery({
    name: 'originalName',
    required: false,
    type: String,
    description: '原始文件名（模糊搜索）',
  })
  @ApiQuery({
    name: 'mimeType',
    required: false,
    type: String,
    description: '文件 MIME 类型',
  })
  async list(@Query() query: QueryFileDto) {
    return this.fileService.findList(query);
  }

  /**
   * 我的文件分页列表（需登录）：只返回当前用户上传的永久文件。
   * 供写文章页「从我的文件选择」使用，每条附带稳定访问地址 url。
   */
  @Get('/my-list')
  @ApiOperation({ summary: '我的文件列表（仅当前用户上传）' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, example: 20 })
  @ApiQuery({
    name: 'originalName',
    required: false,
    type: String,
    description: '原始文件名（模糊搜索）',
  })
  @ApiQuery({
    name: 'mimeType',
    required: false,
    type: String,
    description: 'MIME 类型（模糊匹配，如 image/）',
  })
  async myList(
    @Query() query: QueryFileDto,
    @CurrentUserId() userId: string,
  ) {
    // 兜底：拿不到登录身份时不能退化成「全部文件」
    if (!userId) {
      throw new UnauthorizedException('请先登录');
    }
    const { list, total, page, pageSize } = await this.fileService.findList(
      query,
      userId,
    );
    return {
      list: list.map((f) => ({
        id: f.id,
        originalName: f.originalName,
        mimeType: f.mimeType,
        size: f.size,
        createTime: f.createTime,
        url: `/api/file/perm-stream/${f.id}`,
      })),
      total,
      page,
      pageSize,
    };
  }

  /** 临时文件分页列表（默认只返回未过期）*/
  @Get('/temp-list')
  @ApiOperation({ summary: '临时文件列表' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: '页码',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: '每页数量',
    example: 10,
  })
  @ApiQuery({
    name: 'originalName',
    required: false,
    type: String,
    description: '原始文件名（模糊搜索）',
  })
  @ApiQuery({
    name: 'mimeType',
    required: false,
    type: String,
    description: '文件 MIME 类型',
  })
  @ApiQuery({
    name: 'includeExpired',
    required: false,
    type: Boolean,
    description: '是否包含已过期的临时文件',
  })
  async tempList(@Query() query: QueryTempFileDto) {
    return this.fileService.findTempList(query);
  }

  /** 永久文件详情 */
  @Get('/detail/:id')
  @ApiOperation({ summary: '永久文件详情' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async detail(@Param('id') id: string) {
    return this.fileService.findOne(id);
  }

  /** 临时文件详情 */
  @Get('/temp-detail/:tempId')
  @ApiOperation({ summary: '临时文件详情' })
  @ApiParam({ name: 'tempId', type: String, description: '临时文件ID' })
  async tempDetail(@Param('tempId') tempId: string) {
    return this.fileService.findOneTemp(tempId);
  }

  /** 删除永久文件：删记录 + 物理文件 */
  @Delete('/:id')
  @ApiOperation({ summary: '删除永久文件' })
  @ApiParam({ name: 'id', type: String, description: '文件ID' })
  async remove(@Param('id') id: string) {
    await this.fileService.remove(id);
    return { id };
  }

  /** 删除临时文件：删记录 + 物理文件（手动删除）*/
  @Delete('/temp/:tempId')
  @ApiOperation({ summary: '删除临时文件' })
  @ApiParam({ name: 'tempId', type: String, description: '临时文件ID' })
  async removeTemp(@Param('tempId') tempId: string) {
    await this.fileService.removeTemp(tempId);
    return { tempId };
  }

  /** 手动清理过期临时文件 */
  @Post('/cleanup')
  @ApiOperation({ summary: '清理过期临时文件' })
  async cleanup() {
    return this.fileService.cleanupExpired();
  }

  /**
   * 临时文件流访问（免登录，临时 URL 可被前端 <img> 直接访问）
   * 校验未过期后返回文件流，过期返回 410 Gone
   */
  @Public()
  @Get('/temp-access/:tempId')
  @ApiOperation({ summary: '临时文件流访问（2 小时过期校验）' })
  @ApiParam({ name: 'tempId', type: String, description: '临时文件ID' })
  async tempAccess(@Param('tempId') tempId: string, @Res() res: Response) {
    const info = await this.fileService.getTempFileForStream(tempId);
    if (info.expired) {
      throw new GoneException('临时文件已过期');
    }
    if (!fs.existsSync(info.absPath)) {
      throw new GoneException('临时文件不存在');
    }
    // 实际访问计数 +1（文件被真实读取才计）
    await this.fileService.incrementTempAccess(tempId);
    res.setHeader('Content-Type', info.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(info.originalName)}"`,
    );
    return res.sendFile(info.absPath);
  }
}
