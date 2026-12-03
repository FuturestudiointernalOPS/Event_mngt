import { z } from 'zod';

/**
 * Modules are chosen by a platform administrator for a whole organisation and apply to all
 * of its events. `core`, `publishing` and `reporting` are always on and are not listed here.
 */
export const ALWAYS_ON_MODULE_KEYS = ['core', 'publishing', 'reporting'];

export const organizationModulesSchema = z.object({ modules: z.array(z.string()) });
export type OrganizationModules = z.infer<typeof organizationModulesSchema>;

export const updateOrganizationModulesRequestSchema = z.object({
  modules: z.array(z.string().min(1).max(40)).max(30),
});
export type UpdateOrganizationModulesRequest = z.infer<typeof updateOrganizationModulesRequestSchema>;
