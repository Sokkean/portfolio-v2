import { Module } from '@nestjs/common';
import { SkillsAdminController, SkillsPublicController } from './skills.controllers.js';
import { SkillCategoriesService, SkillsService } from './skills.service.js';

@Module({
  controllers: [SkillsPublicController, SkillsAdminController],
  providers: [SkillCategoriesService, SkillsService],
})
export class SkillsModule {}
