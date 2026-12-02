import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { AppConfig } from '../../config/app-config.service.js';

export const LOCAL_UPLOAD_DIR = resolve(import.meta.dirname, '../../../uploads');

/** One place files can live. Keys look like `2026-12/<uuid>.webp`. */
interface StorageDriver {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

/** backend/uploads on disk (development only: the production container has no lasting disk). */
class LocalDriver implements StorageDriver {
  async put(key: string, body: Buffer): Promise<void> {
    const path = join(LOCAL_UPLOAD_DIR, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
  }
  get(key: string): Promise<Buffer> {
    return readFile(join(LOCAL_UPLOAD_DIR, key));
  }
  async delete(key: string): Promise<void> {
    await unlink(join(LOCAL_UPLOAD_DIR, key)).catch(() => undefined);
  }
}

/** Cloudflare R2 (S3 API). */
class R2Driver implements StorageDriver {
  private readonly s3: S3Client;
  private readonly bucket: string | undefined;

  constructor(config: AppConfig) {
    this.bucket = config.get('R2_BUCKET');
    this.s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${config.get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.get('R2_ACCESS_KEY_ID') ?? '',
        secretAccessKey: config.get('R2_SECRET_ACCESS_KEY') ?? '',
      },
    });
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
  }
  async get(key: string): Promise<Buffer> {
    const res = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return Buffer.from(await res.Body!.transformToByteArray());
  }
  async delete(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}

/**
 * A GitHub repository (contents API): every upload / delete is a commit on GITHUB_STORAGE_BRANCH.
 * The repo must be public so visitors can load the files (MEDIA_PUBLIC_URL, e.g. jsDelivr).
 */
class GitHubDriver implements StorageDriver {
  private readonly base: string;
  private readonly branch: string;
  private readonly token: string;

  constructor(config: AppConfig) {
    const repo = config.get('GITHUB_STORAGE_REPO');
    const token = config.get('GITHUB_STORAGE_TOKEN');
    if (!repo || !token) throw new Error('STORAGE_DRIVER=github needs GITHUB_STORAGE_REPO and GITHUB_STORAGE_TOKEN');
    this.base = `https://api.github.com/repos/${repo}/contents`;
    this.branch = config.get('GITHUB_STORAGE_BRANCH');
    this.token = token;
  }

  async put(key: string, body: Buffer): Promise<void> {
    const content = body.toString('base64');
    // Keys are unique, so the file is normally new; a retry after a failed request may find it already there.
    // 409 = another commit landed on the branch at the same moment: try again.
    for (let attempt = 0; ; attempt++) {
      const sha = await this.sha(key);
      const res = await this.request(key, {
        method: 'PUT',
        body: JSON.stringify({ message: `media: add ${key}`, content, branch: this.branch, ...(sha && { sha }) }),
      });
      if (res.ok) return;
      if (res.status !== 409 || attempt >= 2) throw await this.error('upload', key, res);
    }
  }

  async get(key: string): Promise<Buffer> {
    const res = await this.request(`${key}?ref=${this.branch}`, { headers: { accept: 'application/vnd.github.raw+json' } });
    if (!res.ok) throw await this.error('read', key, res);
    return Buffer.from(await res.arrayBuffer());
  }

  async delete(key: string): Promise<void> {
    for (let attempt = 0; ; attempt++) {
      const sha = await this.sha(key);
      if (!sha) return; // already gone
      const res = await this.request(key, {
        method: 'DELETE',
        body: JSON.stringify({ message: `media: delete ${key}`, sha, branch: this.branch }),
      });
      if (res.ok || res.status === 404) return;
      if (res.status !== 409 || attempt >= 2) throw await this.error('delete', key, res);
    }
  }

  /** The file's blob sha (needed to replace or delete it), or null when it does not exist. */
  private async sha(key: string): Promise<string | null> {
    const res = await this.request(`${key}?ref=${this.branch}`);
    if (res.status === 404) return null;
    if (!res.ok) throw await this.error('look up', key, res);
    return ((await res.json()) as { sha: string }).sha;
  }

  private request(path: string, init: RequestInit = {}): Promise<Response> {
    return fetch(`${this.base}/${path}`, {
      ...init,
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${this.token}`,
        'x-github-api-version': '2022-11-28',
        'user-agent': 'portfolio-api',
        ...init.headers,
      },
    });
  }

  private async error(action: string, key: string, res: Response): Promise<Error> {
    return new Error(`GitHub storage: could not ${action} ${key} (${res.status} ${await res.text()})`);
  }
}

/**
 * The only code that reads or writes files (docs/architecture/deployment.md, "File Storage").
 * STORAGE_DRIVER: `local` (backend/uploads, dev), `r2` (Cloudflare R2) or `github` (a public GitHub repo).
 */
@Injectable()
export class StorageService {
  private readonly driver: StorageDriver;

  constructor(private readonly config: AppConfig) {
    const name = config.get('STORAGE_DRIVER');
    this.driver = name === 'r2' ? new R2Driver(config) : name === 'github' ? new GitHubDriver(config) : new LocalDriver();
  }

  put(key: string, body: Buffer, contentType: string): Promise<void> {
    return this.driver.put(key, body, contentType);
  }

  /** Reads a stored file (used to send downloads with their original file name). */
  get(key: string): Promise<Buffer> {
    return this.driver.get(key);
  }

  delete(key: string): Promise<void> {
    return this.driver.delete(key);
  }

  url(key: string | null | undefined): string | null {
    return key ? `${this.config.get('MEDIA_PUBLIC_URL').replace(/\/$/, '')}/${key}` : null;
  }
}
