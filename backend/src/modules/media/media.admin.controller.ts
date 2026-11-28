import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { translatable } from '../../common/types/translatable.js';
import { paginationQuery } from '../../common/utils/paginate.js';
import { idParam } from '../../common/utils/schemas.js';
import { MediaService, type UploadedFile } from './media.service.js';

const listQuery = paginationQuery.extend({ type: z.enum(['image', 'file']).optional() });

@Controller('admin/media')
export class MediaAdminController {
  constructor(private readonly media: MediaService) {}

  @Post()
  @UseInterceptors(FilesInterceptor('files', 10, { limits: { fileSize: 5 * 1024 * 1024 } }))
  async upload(@UploadedFiles() files: UploadedFile[] | undefined) {
    if (!files?.length) throw new BadRequestException('No files uploaded (field name: files)');
    const results = [];
    for (const file of files) results.push(await this.media.upload(file));
    return results;
  }

  @Get()
  list(@Query({ schema: listQuery }) query: z.infer<typeof listQuery>) {
    return this.media.list(query);
  }

  @Get(':id/usage')
  usage(@Param('id', { schema: idParam }) id: number) {
    return this.media.usage(id);
  }

  @Patch(':id')
  updateAlt(
    @Param('id', { schema: idParam }) id: number,
    @Body('alt', { schema: translatable(300) }) alt: z.infer<ReturnType<typeof translatable>>,
  ) {
    return this.media.updateAlt(id, alt);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idParam }) id: number) {
    return this.media.remove(id);
  }
}
