import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { AppConfig } from '../../config/app-config.service.js';

export const LOCAL_UPLOAD_DIR = resolve(import.meta.dirname, '../../../uploads');

/**
 * The only code that reads or writes files (docs/architecture/deployment.md, "File Storage").
 * `local` writes to backend/uploads (dev); `r2` writes to Cloudflare R2 (production).
 */
@Injectable()
export class StorageService {
  private readonly s3: S3Client | null;

  constructor(private readonly config: AppConfig) {
    this.s3 =
      config.get('STORAGE_DRIVER') === 'r2'
        ? new S3Client({
            region: 'auto',
            endpoint: `https://${config.get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
            credentials: {
              accessKeyId: config.get('R2_ACCESS_KEY_ID') ?? '',
              secretAccessKey: config.get('R2_SECRET_ACCESS_KEY') ?? '',
            },
          })
        : null;
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    if (this.s3) {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.config.get('R2_BUCKET'),
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
      return;
    }
    const path = join(LOCAL_UPLOAD_DIR, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
  }

  /** Reads a stored file (used to send downloads with their original file name). */
  async get(key: string): Promise<Buffer> {
    if (this.s3) {
      const res = await this.s3.send(new GetObjectCommand({ Bucket: this.config.get('R2_BUCKET'), Key: key }));
      return Buffer.from(await res.Body!.transformToByteArray());
    }
    return readFile(join(LOCAL_UPLOAD_DIR, key));
  }

  async delete(key: string): Promise<void> {
    if (this.s3) {
      await this.s3.send(new DeleteObjectCommand({ Bucket: this.config.get('R2_BUCKET'), Key: key }));
      return;
    }
    await unlink(join(LOCAL_UPLOAD_DIR, key)).catch(() => undefined);
  }

  url(key: string | null | undefined): string | null {
    return key ? `${this.config.get('MEDIA_PUBLIC_URL').replace(/\/$/, '')}/${key}` : null;
  }
}
