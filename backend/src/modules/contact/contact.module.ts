import { Module } from '@nestjs/common';
import { ContactAdminController, ContactPublicController } from './contact.controllers.js';
import { ContactService } from './contact.service.js';

@Module({
  controllers: [ContactPublicController, ContactAdminController],
  providers: [ContactService],
  exports: [ContactService],
})
export class ContactModule {}
