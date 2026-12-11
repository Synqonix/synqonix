import type { PrismaService } from '../prisma/prisma.service.js';

const MENTION = /\[@[^\]\n]{1,100}\]\(mention:([A-Za-z0-9-]{8,64})\)/g;
const TEAM_MENTION = /\[@[^\]\n]{1,100}\]\(team:([A-Za-z0-9-]{8,64})\)/g;

/** User ids mentioned in markdown via `[@Name](mention:<userId>)`, de-duplicated, in order. */
export function extractMentionedUserIds(markdown: string | null | undefined): string[] {
  if (!markdown) return [];
  const ids = new Set<string>();
  for (const m of markdown.matchAll(MENTION)) ids.add(m[1]);
  return [...ids];
}

/** Team ids mentioned via `[@Team](team:<teamId>)`, de-duplicated, in order. */
export function extractMentionedTeamIds(markdown: string | null | undefined): string[] {
  if (!markdown) return [];
  const ids = new Set<string>();
  for (const m of markdown.matchAll(TEAM_MENTION)) ids.add(m[1]);
  return [...ids];
}

/**
 * Everyone a text mentions: the people named directly plus the current members of each mentioned team
 * (teams of other workspaces are ignored). Callers still filter by who may see the task or channel.
 */
export async function resolveMentionedUserIds(
  db: Pick<PrismaService, 'team'>, workspaceId: string, markdown: string | null | undefined,
): Promise<string[]> {
  const direct = extractMentionedUserIds(markdown);
  const teamIds = extractMentionedTeamIds(markdown);
  if (teamIds.length === 0) return direct;
  const teams = await db.team.findMany({ where: { id: { in: teamIds }, workspaceId }, select: { members: { select: { userId: true } } } });
  return [...new Set([...direct, ...teams.flatMap((t) => t.members.map((x) => x.userId))])];
}
