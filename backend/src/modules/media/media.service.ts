import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import sharp from 'sharp';
import type { Media, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { mapPage, paginate, type PaginationQuery } from '../../common/utils/paginate.js';
import { StorageService } from '../storage/storage.service.js';

const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const FILE_TYPES = ['application/pdf'];

/** The part of a multer upload this service reads. */
export interface UploadedFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface MediaDto {
  id: number;
  url: string;
  thumbnailUrl: string | null;
  mimeType: string;
  originalName: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: unknown;
  createdAt: Date;
}

/** docs/features/media.md */
@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** The public shape of a media row (URLs built from storage keys). */
  present(media: Media): MediaDto;
  present(media: Media | null | undefined): MediaDto | null;
  present(media: Media | null | undefined): MediaDto | null {
    if (!media) return null;
    return {
      id: media.id,
      url: this.storage.url(media.storageKey)!,
      thumbnailUrl: this.storage.url(media.thumbnailKey),
      mimeType: media.mimeType,
      originalName: media.originalName,
      size: media.size,
      width: media.width,
      height: media.height,
      alt: media.alt,
      createdAt: media.createdAt,
    };
  }

  async upload(file: UploadedFile): Promise<MediaDto> {
    if (file.size > MAX_BYTES) throw new BadRequestException(`${file.originalname}: larger than 5 MB`);
    const month = new Date().toISOString().slice(0, 7);
    const id = randomUUID();

    if (IMAGE_TYPES.includes(file.mimetype)) {
      const image = sharp(file.buffer, { animated: file.mimetype === 'image/gif' }).rotate();
      const { data, info } = await image
        .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer({ resolveWithObject: true });
      const thumb = await sharp(file.buffer).rotate().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
      const storageKey = `${month}/${id}.webp`;
      const thumbnailKey = `${month}/${id}-thumb.webp`;
      await this.storage.put(storageKey, data, 'image/webp');
      await this.storage.put(thumbnailKey, thumb, 'image/webp');
      return this.present(
        await this.prisma.media.create({
          data: {
            storageKey,
            thumbnailKey,
            originalName: file.originalname,
            mimeType: 'image/webp',
            size: data.length,
            width: info.width,
            height: info.height,
          },
        }),
      );
    }

    if (FILE_TYPES.includes(file.mimetype)) {
      const storageKey = `${month}/${id}.pdf`;
      await this.storage.put(storageKey, file.buffer, file.mimetype);
      return this.present(
        await this.prisma.media.create({
          data: { storageKey, originalName: file.originalname, mimeType: file.mimetype, size: file.size },
        }),
      );
    }

    throw new BadRequestException(`${file.originalname}: only JPG, PNG, WEBP, GIF and PDF are allowed`);
  }

  async list(query: PaginationQuery & { type?: 'image' | 'file' }) {
    const page = await paginate<Media, Prisma.MediaFindManyArgs>(
      this.prisma.media,
      {
        where: {
          ...(query.type === 'image' && { mimeType: { startsWith: 'image/' } }),
          ...(query.type === 'file' && { mimeType: { not: { startsWith: 'image/' } } }),
          ...(query.q && { originalName: { contains: query.q, mode: 'insensitive' } }),
        },
        orderBy: { createdAt: 'desc' },
      },
      query,
    );
    return mapPage(page, (m) => this.present(m));
  }

  async updateAlt(id: number, alt: { en: string; km?: string }) {
    return this.present(await this.prisma.media.update({ where: { id }, data: { alt } }));
  }

  /** Where a file is used; deleting is refused while this is not empty. */
  async usage(id: number): Promise<string[]> {
    const [profile, projects, images, seo, educations, testimonials, posts] = await Promise.all([
      this.prisma.profile.count({ where: { OR: [{ avatarId: id }, { cvId: id }] } }),
      this.prisma.project.count({ where: { thumbnailId: id } }),
      this.prisma.projectImage.count({ where: { mediaId: id } }),
      this.prisma.pageSeo.count({ where: { ogImageId: id } }),
      this.prisma.education.count({ where: { attachmentId: id } }),
      this.prisma.testimonial.count({ where: { avatarId: id } }),
      this.prisma.post.count({ where: { coverId: id } }),
    ]);
    return [
      profile && 'Profile',
      projects && `${projects} project thumbnail(s)`,
      images && `${images} project gallery image(s)`,
      seo && 'Page SEO',
      educations && 'Education',
      testimonials && 'Testimonials',
      posts && `${posts} blog post cover(s)`,
    ].filter(Boolean) as string[];
  }

  async remove(id: number): Promise<void> {
    const usedIn = await this.usage(id);
    if (usedIn.length) throw new ConflictException(`File is still used in: ${usedIn.join(', ')}`);
    const media = await this.prisma.media.delete({ where: { id } });
    await this.storage.delete(media.storageKey);
    if (media.thumbnailKey) await this.storage.delete(media.thumbnailKey);
  }

  /** Throws 400 when any id does not exist (before saving a reference to it). */
  async assertExists(ids: (number | null | undefined)[]): Promise<void> {
    const wanted = [...new Set(ids.filter((id): id is number => typeof id === 'number'))];
    if (!wanted.length) return;
    const found = await this.prisma.media.count({ where: { id: { in: wanted } } });
    if (found !== wanted.length) throw new BadRequestException('Unknown media id');
  }
}
