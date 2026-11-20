import { CAPABILITY_KEYS } from '@event-platform/shared';
import type { RouteDefinition } from '../../common/routes/route-definition';
import { OutcomesController } from './outcomes.controller';

export const routes: RouteDefinition[] = [
  {
    method: 'GET',
    path: '/workspaces/:slug/events/:eventId/outcomes',
    capability: CAPABILITY_KEYS.outcomesView,
    handler: { controller: OutcomesController, method: 'list' },
  },
  {
    method: 'POST',
    path: '/workspaces/:slug/events/:eventId/outcomes',
    capability: CAPABILITY_KEYS.outcomesManage,
    handler: { controller: OutcomesController, method: 'create' },
  },
  {
    method: 'PATCH',
    path: '/workspaces/:slug/events/:eventId/outcomes/:outcomeId',
    capability: CAPABILITY_KEYS.outcomesManage,
    handler: { controller: OutcomesController, method: 'update' },
  },
  {
    method: 'DELETE',
    path: '/workspaces/:slug/events/:eventId/outcomes/:outcomeId',
    capability: CAPABILITY_KEYS.outcomesManage,
    handler: { controller: OutcomesController, method: 'remove' },
  },
];
