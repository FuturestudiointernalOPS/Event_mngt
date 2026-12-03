import { CAPABILITY_KEYS } from '@event-platform/shared';
import type { RouteDefinition } from '../../common/routes/route-definition';
import { PlatformDashboardController } from './platform-dashboard.controller';
import { PlatformOrganizationsController } from './platform-organizations.controller';
import { PlatformModulesController } from './platform-modules.controller';
import { PlatformUsersController } from './platform-users.controller';

export const routes: RouteDefinition[] = [
  {
    method: 'GET',
    path: '/platform/organizations/overview',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformOrganizationsController, method: 'overview' },
  },
  {
    method: 'GET',
    path: '/platform/organizations/:organizationId',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformOrganizationsController, method: 'detail' },
  },
  {
    method: 'POST',
    path: '/platform/organizations',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformOrganizationsController, method: 'create' },
  },
  {
    method: 'PATCH',
    path: '/platform/organizations/:organizationId/status',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformOrganizationsController, method: 'updateStatus' },
  },
  {
    method: 'GET',
    path: '/platform/dashboard',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformDashboardController, method: 'dashboard' },
  },
  {
    method: 'GET',
    path: '/platform/events',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformDashboardController, method: 'events' },
  },
  {
    method: 'GET',
    path: '/platform/audit',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformDashboardController, method: 'audit' },
  },
  {
    method: 'GET',
    path: '/platform/access',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformDashboardController, method: 'access' },
  },
  {
    method: 'GET',
    path: '/platform/users',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'list' },
  },
  {
    method: 'GET',
    path: '/platform/users/:userId',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'detail' },
  },
  {
    method: 'PATCH',
    path: '/platform/users/:userId/status',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'setStatus' },
  },
  {
    method: 'PATCH',
    path: '/platform/users/:userId/admin',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'setAdmin' },
  },
  {
    method: 'POST',
    path: '/platform/users/:userId/verify-email',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'verifyEmail' },
  },
  {
    method: 'POST',
    path: '/platform/users/:userId/password-reset',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'sendPasswordReset' },
  },
  {
    method: 'POST',
    path: '/platform/users/:userId/revoke-sessions',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'revokeSessions' },
  },
  {
    method: 'POST',
    path: '/platform/users/:userId/reset-mfa',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'resetMfa' },
  },
  {
    method: 'DELETE',
    path: '/platform/users/:userId/memberships/:organizationId',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'removeMembership' },
  },
  {
    method: 'POST',
    path: '/platform/users/:userId/delete',
    capability: CAPABILITY_KEYS.platformUsersManage,
    handler: { controller: PlatformUsersController, method: 'remove' },
  },
  {
    method: 'POST',
    path: '/platform/organizations/:organizationId/delete',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformOrganizationsController, method: 'remove' },
  },
  {
    method: 'GET',
    path: '/platform/organizations/:organizationId/modules',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformModulesController, method: 'get' },
  },
  {
    method: 'PUT',
    path: '/platform/organizations/:organizationId/modules',
    capability: CAPABILITY_KEYS.platformOrganizationsManage,
    handler: { controller: PlatformModulesController, method: 'set' },
  },
];
