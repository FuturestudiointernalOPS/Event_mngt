import type { RouteDefinition } from '../../common/routes/route-definition';
import { WallController } from './wall.controller';

export const routes: RouteDefinition[] = [
  {
    method: 'GET',
    path: '/public/events/:eventSlug/wall',
    capability: null,
    handler: { controller: WallController, method: 'forEvent' },
  },
];
