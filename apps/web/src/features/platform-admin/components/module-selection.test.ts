import { describe, expect, it } from 'vitest';
import { toggleModule } from './module-selection';

describe('toggleModule', () => {
  it('enables the requirements with the module', () => {
    expect(toggleModule([], 'meetings')).toEqual(['registration', 'showcase', 'meetings']);
  });

  it('disables everything that relied on the module', () => {
    expect(toggleModule(['registration', 'showcase', 'meetings', 'checkin'], 'registration')).toEqual([]);
    expect(toggleModule(['registration', 'showcase', 'checkin'], 'showcase')).toEqual(['registration', 'checkin']);
  });
});
