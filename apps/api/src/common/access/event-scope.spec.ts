import { describe, expect, it } from 'vitest';
import type { TenantAccess } from '../types/authenticated-user';
import { assertEventInScope } from './event-scope';

const access = (eventScope?: TenantAccess['eventScope']): TenantAccess => ({ eventScope }) as TenantAccess;

describe('assertEventInScope', () => {
  it('lets a member without a scope reach any event', () => {
    expect(() => assertEventInScope(access(), 'any')).not.toThrow();
  });

  it('lets an agent reach their event by id or by address', () => {
    const agent = access([{ id: 'e1', slug: 'forum' }]);
    expect(() => assertEventInScope(agent, 'e1')).not.toThrow();
    expect(() => assertEventInScope(agent, 'forum')).not.toThrow();
  });

  it('hides every other event from an agent', () => {
    expect(() => assertEventInScope(access([{ id: 'e1', slug: 'forum' }]), 'e2')).toThrow('Event not found.');
    expect(() => assertEventInScope(access([]), 'e1')).toThrow();
  });

  it('ignores routes that name no event', () => {
    expect(() => assertEventInScope(access([]), undefined)).not.toThrow();
  });
});
