import { Module } from '@nestjs/common';
import { ExperiencesAdminController, ExperiencesPublicController } from './experiences.controllers.js';
import { ExperiencesService } from './experiences.service.js';

@Module({
  controllers: [ExperiencesPublicController, ExperiencesAdminController],
  providers: [ExperiencesService],
})
export class ExperiencesModule {}
