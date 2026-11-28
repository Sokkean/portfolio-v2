import { type CanActivate, type ExecutionContext, Injectable, NotFoundException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FeaturesService } from '../../modules/features/features.service.js';

const FEATURE_KEY = 'requiredFeature';

/** Public controllers of toggleable features: 404 while the feature is inactive. */
export const RequireFeature = (key: string) => SetMetadata(FEATURE_KEY, key);

@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly features: FeaturesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const key = this.reflector.getAllAndOverride<string | undefined>(FEATURE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!key) return true;
    if (await this.features.isActive(key)) return true;
    throw new NotFoundException('Feature not available');
  }
}
