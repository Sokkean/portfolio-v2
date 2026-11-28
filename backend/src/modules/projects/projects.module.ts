import { Module } from '@nestjs/common';
import { ProjectsAdminController, ProjectsPublicController } from './projects.controllers.js';
import { ProjectsService } from './projects.service.js';
import { TaxonomyService } from './taxonomy.service.js';

@Module({
  controllers: [ProjectsPublicController, ProjectsAdminController],
  providers: [ProjectsService, TaxonomyService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
