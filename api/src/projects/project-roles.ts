import type { ProjectMember, ProjectRole } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';

/** Works with the service itself and with a transaction client. */
type Db = Pick<PrismaService, 'projectMember' | 'projectTeam'>;

const RANK: Record<ProjectRole, number> = { VIEWER: 0, MEMBER: 1, ADMIN: 2 };

/**
 * Each person's role in a project: the one they were given directly, otherwise the highest role of
 * any team of theirs that was added to the project. People with neither are left out. The rows look
 * like ordinary `ProjectMember` rows so every access check can use them the same way.
 */
export async function projectMemberRows(db: Db, projectId: string, userIds: string[]): Promise<ProjectMember[]> {
  if (userIds.length === 0) return [];
  const [direct, teams] = await Promise.all([
    db.projectMember.findMany({ where: { projectId, userId: { in: userIds } } }),
    db.projectTeam.findMany({
      where: { projectId, team: { members: { some: { userId: { in: userIds } } } } },
      include: { team: { include: { members: { where: { userId: { in: userIds } } } } } },
    }),
  ]);
  const byUser = new Map<string, ProjectMember>(direct.map((r) => [r.userId, r]));
  const viaTeam = new Map<string, ProjectMember>();
  for (const pt of teams) {
    for (const tm of pt.team.members) {
      const best = viaTeam.get(tm.userId);
      if (!best || RANK[pt.role] > RANK[best.role]) {
        viaTeam.set(tm.userId, { projectId, userId: tm.userId, role: pt.role, createdAt: pt.createdAt });
      }
    }
  }
  for (const [userId, row] of viaTeam) if (!byUser.has(userId)) byUser.set(userId, row);
  return [...byUser.values()];
}
