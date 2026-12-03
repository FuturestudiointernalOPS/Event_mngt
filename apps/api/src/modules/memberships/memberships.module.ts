import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EventStaffController } from './event-staff.controller';
import { EventStaffRepository } from './event-staff.repository';
import { EventStaffService } from './event-staff.service';
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';
import { MembershipsController } from './memberships.controller';
import { MembershipsRepository } from './memberships.repository';
import { MembershipsService } from './memberships.service';
import { StaffActivationController } from './staff-activation.controller';
import { StaffActivationRepository } from './staff-activation.repository';
import { StaffActivationService } from './staff-activation.service';

@Module({
  imports: [AuthModule],
  controllers: [MembershipsController, InvitationsController, StaffActivationController, EventStaffController],
  providers: [
    MembershipsService,
    InvitationsService,
    MembershipsRepository,
    EventStaffService,
    EventStaffRepository,
    StaffActivationService,
    StaffActivationRepository,
  ],
})
export class MembershipsModule {}
