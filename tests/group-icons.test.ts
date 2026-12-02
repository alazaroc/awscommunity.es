import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { userGroups } from '../config/user-groups';

describe('user group icons', () => {
  it.each(userGroups.map((group) => group.id))('%s has an icon in public/groups', (id) => {
    expect(existsSync(`public/groups/${id}.avif`)).toBe(true);
  });
});
