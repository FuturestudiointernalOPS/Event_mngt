import { CAPABILITY_KEYS } from '@event-platform/shared';
import type { RouteDefinition } from '../../common/routes/route-definition';
import { PublicVisitsController, VisitsController } from './visits.controller';

export const routes: RouteDefinition[] = [
  {
    method: 'POST',
    path: '/public/events/:eventSlug/visits',
    capability: null,
    handler: { controller: PublicVisitsController, method: 'record' },
  },
  {
    method: 'GET',
    path: '/workspaces/:slug/events/:eventId/visits',
    capability: CAPABILITY_KEYS.registrationsView,
    handler: { controller: VisitsController, method: 'list' },
  },
];
