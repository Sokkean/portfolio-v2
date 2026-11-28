import { Injectable, NotFoundException } from '@nestjs/common';
import type { SocialLink } from '../../generated/prisma/client.js';
import { SortableCrudService } from '../../common/services/sortable-crud.service.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaService } from '../media/media.service.js';
import { StorageService } from '../storage/storage.service.js';
import type { ProfileBody, SocialLinkBody, SocialLinkUpdate } from './profile.schemas.js';

const DEFAULT_ICONS: Record<string, string> = {
  github: 'simple-icons:github',
  linkedin: 'simple-icons:linkedin',
  facebook: 'simple-icons:facebook',
  telegram: 'simple-icons:telegram',
  x: 'simple-icons:x',
  youtube: 'simple-icons:youtube',
  email: 'lucide:mail',
  other: 'lucide:link',
};

/** A social link with its icon filled in from the platform when none was set. */
const withIcon = (l: SocialLink) => ({ ...l, icon: l.icon ?? DEFAULT_ICONS[l.platform] ?? 'lucide:link' });

/** docs/features/profile.md: the single source for name, title, photo, contacts and social links. */
@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly revalidate: RevalidateService,
    private readonly storage: StorageService,
  ) {}

  async get(options: { visibleLinksOnly: boolean }) {
    const [profile, socialLinks] = await Promise.all([
      this.prisma.profile.findUnique({ where: { id: 1 }, include: { avatar: true, cv: true } }),
      this.prisma.socialLink.findMany({
        where: options.visibleLinksOnly ? { isVisible: true } : {},
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      }),
    ]);
    if (!profile) throw new NotFoundException('Profile not set up yet');
    const { avatar, cv, ...rest } = profile;
    return {
      ...rest,
      avatar: this.media.present(avatar),
      cv: this.media.present(cv),
      socialLinks: socialLinks.map(withIcon),
    };
  }

  async update(data: ProfileBody) {
    await this.media.assertExists([data.avatarId, data.cvId]);
    await this.prisma.profile.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
    this.revalidate.all();
    return this.get({ visibleLinksOnly: false });
  }

  /** Counts the download and returns the CV file to send (docs/features/profile.md). */
  async cvFile(): Promise<{ data: Buffer; mimeType: string; fileName: string }> {
    const current = await this.prisma.profile.findUnique({ where: { id: 1 }, include: { cv: true } });
    if (!current?.cv) throw new NotFoundException('No CV uploaded');
    const data = await this.storage.get(current.cv.storageKey);
    await this.prisma.profile.update({ where: { id: 1 }, data: { cvDownloadCount: { increment: 1 } } });
    return { data, mimeType: current.cv.mimeType, fileName: current.cv.originalName };
  }
}

@Injectable()
export class SocialLinksService extends SortableCrudService<SocialLink, SocialLinkBody, SocialLinkUpdate> {
  constructor(prisma: PrismaService, revalidate: RevalidateService) {
    super(prisma, revalidate, prisma.socialLink);
  }

  override async list(): Promise<SocialLink[]> {
    return (await super.list()).map(withIcon);
  }
}
