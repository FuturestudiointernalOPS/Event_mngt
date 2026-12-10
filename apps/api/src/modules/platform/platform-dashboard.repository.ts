import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import type { TenantPrismaClient } from '../../database/tenant-transaction.service';
import type { PlatformAuditQuery, PlatformEventsQuery } from '@event-platform/shared';

const LIVE_STATUSES = ['PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED'] as const;

const EVENT_ROW = {
  id: true,
  name: true,
  status: true,
  startsAt: true,
  organization: { select: { name: true, slug: true } },
  _count: { select: { registrations: true } },
} as const;

/**
 * Cross-organisation reads for the platform console. Callers run inside the platform-support
 * scope; the policies behind it are SELECT-only, so nothing here can write another tenant.
 */
@Injectable()
export class PlatformDashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async totals(tx: TenantPrismaClient) {
    const [orgs, members, events, registrations, participants, checkedIn] = await Promise.all([
      tx.organization.groupBy({ by: ['status'], _count: { _all: true } }),
      tx.organizationMember.count({ where: { status: 'ACTIVE' } }),
      tx.event.groupBy({ by: ['status'], _count: { _all: true } }),
      tx.registration.groupBy({ by: ['status'], _count: { _all: true } }),
      tx.person.count({ where: { email: { not: { endsWith: '@erased.invalid' } } } }),
      tx.checkIn.count(),
    ]);
    return { orgs, members, events, registrations, participants, checkedIn };
  }

  liveEvents(tx: TenantPrismaClient, now: Date) {
    return tx.event.findMany({
      where: { status: { in: [...LIVE_STATUSES] }, endsAt: { gte: now } },
      orderBy: { startsAt: 'asc' },
      take: 8,
      select: EVENT_ROW,
    });
  }

  /** Every event of every organisation, whatever its status, latest date first. */
  async eventsPage(tx: TenantPrismaClient, query: PlatformEventsQuery) {
    const [rows, total] = await Promise.all([
      tx.event.findMany({
        orderBy: [{ startsAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: EVENT_ROW,
      }),
      tx.event.count(),
    ]);
    return { rows, total };
  }

  recentRegistrations(tx: TenantPrismaClient) {
    return tx.registration.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: {
        id: true,
        status: true,
        createdAt: true,
        person: { select: { firstName: true, lastName: true } },
        event: { select: { name: true } },
        organization: { select: { name: true, slug: true } },
      },
    });
  }

  topOrganizations(tx: TenantPrismaClient) {
    return tx.organization.findMany({
      orderBy: [{ registrations: { _count: 'desc' } }, { createdAt: 'asc' }],
      take: 5,
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        _count: { select: { events: true, registrations: true } },
      },
    });
  }

  recentActivity(tx: TenantPrismaClient, take: number) {
    return tx.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take,
      select: {
        id: true,
        createdAt: true,
        action: true,
        targetType: true,
        organizationId: true,
        organization: { select: { name: true, slug: true } },
        actor: { select: { email: true } },
      },
    });
  }

  async auditPage(tx: TenantPrismaClient, query: PlatformAuditQuery) {
    const where = {
      ...(query.organizationId ? { organizationId: query.organizationId } : {}),
      ...(query.action ? { action: { contains: query.action } } : {}),
    };
    const [rows, total] = await Promise.all([
      tx.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          createdAt: true,
          action: true,
          targetType: true,
          organizationId: true,
          organization: { select: { name: true, slug: true } },
          actor: { select: { email: true } },
        },
      }),
      tx.auditLog.count({ where }),
    ]);
    return { rows, total };
  }

  organizationAdmins(tx: TenantPrismaClient) {
    return tx.organization.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        _count: { select: { members: true } },
        members: {
          where: { role: { key: 'organisation_admin' } },
          select: { status: true, user: { select: { email: true, displayName: true } } },
        },
      },
    });
  }

  /** Identity table, not tenant-owned. */
  platformAdmins() {
    return this.prisma.user.findMany({
      where: { isPlatformAdmin: true },
      orderBy: { email: 'asc' },
      select: { id: true, email: true, displayName: true, status: true },
    });
  }
}
