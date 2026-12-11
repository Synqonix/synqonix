import { describe, expect, it } from 'vitest';
import { projectMemberRows } from './project-roles.js';

type Db = Parameters<typeof projectMemberRows>[0];
const at = new Date('2026-01-01');

/** Direct rows plus project-team rows (each with the team's members who were asked about). */
const db = (direct: { userId: string; role: 'ADMIN' | 'MEMBER' | 'VIEWER' }[], teams: { role: 'ADMIN' | 'MEMBER' | 'VIEWER'; members: string[] }[]): Db => ({
  projectMember: { findMany: async () => direct.map((d) => ({ projectId: 'p', createdAt: at, ...d })) },
  projectTeam: { findMany: async () => teams.map((t) => ({ projectId: 'p', teamId: 't', role: t.role, createdAt: at, team: { members: t.members.map((userId) => ({ userId })) } })) },
}) as unknown as Db;

const roles = (rows: { userId: string; role: string }[]) => Object.fromEntries(rows.map((r) => [r.userId, r.role]));

describe('projectMemberRows', () => {
  it('gives team members the role of the team', async () => {
    expect(roles(await projectMemberRows(db([], [{ role: 'MEMBER', members: ['a', 'b'] }]), 'p', ['a', 'b', 'c']))).toEqual({ a: 'MEMBER', b: 'MEMBER' });
  });

  it('a role given directly wins over the team role, even a lower one', async () => {
    expect(roles(await projectMemberRows(db([{ userId: 'a', role: 'VIEWER' }], [{ role: 'ADMIN', members: ['a'] }]), 'p', ['a']))).toEqual({ a: 'VIEWER' });
  });

  it('takes the highest role when someone is in several teams', async () => {
    const rows = await projectMemberRows(db([], [{ role: 'VIEWER', members: ['a'] }, { role: 'ADMIN', members: ['a'] }, { role: 'MEMBER', members: ['a'] }]), 'p', ['a']);
    expect(roles(rows)).toEqual({ a: 'ADMIN' });
  });

  it('asks for nobody, gets nobody', async () => {
    expect(await projectMemberRows(db([], []), 'p', [])).toEqual([]);
  });
});
