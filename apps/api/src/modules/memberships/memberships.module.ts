import { Module } from '@nestjs/common';
import { EventStaffController } from './event-staff.controller';
import { EventStaffRepository } from './event-staff.repository';
import { EventStaffService } from './event-staff.service';
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';
import { MembershipsController } from './memberships.controller';
import { MembershipsRepository } from './memberships.repository';
import { MembershipsService } from './memberships.service';

@Module({
  controllers: [MembershipsController, InvitationsController, EventStaffController],
  providers: [MembershipsService, InvitationsService, MembershipsRepository, EventStaffService, EventStaffRepository],
})
export class MembershipsModule {}
