import { describe, expect, it } from 'vitest';
import { extractMentionedTeamIds, resolveMentionedUserIds } from './mentions.js';

type Db = Parameters<typeof resolveMentionedUserIds>[0];

/** A tiny stand-in for the database: teams of workspace `w1` only. */
const db = (teams: Record<string, string[]>): Db => ({
  team: {
    findMany: async ({ where }: { where: { id: { in: string[] }; workspaceId: string } }) =>
      where.workspaceId !== 'w1' ? [] : where.id.in.filter((id) => teams[id]).map((id) => ({ members: teams[id].map((userId) => ({ userId })) })),
  },
}) as unknown as Db;

describe('team mentions', () => {
  it('finds unique team links in order and ignores person links', () => {
    const md = 'ping [@Backend](team:aaaaaaaa-1111) and [@Ann](mention:bbbbbbbb-2222) and [@Backend](team:aaaaaaaa-1111) and [@Web](team:cccccccc-3333)';
    expect(extractMentionedTeamIds(md)).toEqual(['aaaaaaaa-1111', 'cccccccc-3333']);
  });

  it('expands a team into its members next to the people named directly, without duplicates', async () => {
    const md = '[@Backend](team:aaaaaaaa-1111) [@Ann](mention:u-ann-0001)';
    const ids = await resolveMentionedUserIds(db({ 'aaaaaaaa-1111': ['u-ann-0001', 'u-bob-0002'] }), 'w1', md);
    expect(ids.sort()).toEqual(['u-ann-0001', 'u-bob-0002']);
  });

  it('ignores teams of other workspaces and unknown teams', async () => {
    const md = '[@Backend](team:aaaaaaaa-1111) [@Nope](team:dddddddd-4444)';
    expect(await resolveMentionedUserIds(db({ 'aaaaaaaa-1111': ['u1'] }), 'other', md)).toEqual([]);
    expect(await resolveMentionedUserIds(db({}), 'w1', md)).toEqual([]);
  });

  it('does not touch the database when no team is mentioned', async () => {
    const boom = { team: { findMany: () => { throw new Error('should not be called'); } } } as unknown as Db;
    expect(await resolveMentionedUserIds(boom, 'w1', '[@Ann](mention:u-ann-0001)')).toEqual(['u-ann-0001']);
  });
});
