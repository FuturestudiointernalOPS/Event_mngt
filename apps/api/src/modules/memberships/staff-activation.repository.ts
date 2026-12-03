import { Injectable } from '@nestjs/common';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';

export interface InvitationPlace {
  roleKey: string;
  organizationName: string;
  organizationSlug: string;
  event: { name: string; slug: string } | null;
}

/** What an invitation points at, read inside the organisation it belongs to. */
@Injectable()
export class StaffActivationRepository {
  async describe(
    tx: TenantPrismaClient,
    invitation: { organizationId: string; roleId: string; eventId: string | null },
  ): Promise<InvitationPlace | null> {
    const { organizationId, roleId, eventId } = invitation;
    const organization = await tx.organization.findUnique({
      where: { id: organizationId },
      select: { name: true, slug: true },
    });
    const role = await tx.organizationRole.findFirst({
      where: { id: roleId, organizationId },
      select: { key: true },
    });
    if (!organization || !role) return null;

    const event = eventId
      ? await tx.event.findFirst({ where: { id: eventId, organizationId }, select: { name: true, slug: true } })
      : null;

    return { roleKey: role.key, organizationName: organization.name, organizationSlug: organization.slug, event };
  }
}
