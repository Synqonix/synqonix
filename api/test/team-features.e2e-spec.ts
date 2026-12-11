import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, createWorkspace, signUp, type FakeMailService, type TestUser, resetDatabase } from './helpers.js';

interface Item { type: string; title: string }

describe('Team features (e2e)', () => {
  let app: NestExpressApplication;
  let mail: FakeMailService;
  let prisma: PrismaService;
  let alice: TestUser, bob: TestUser, carol: TestUser, dave: TestUser, viv: TestUser;
  let ws: string;
  let team: { id: string };
  let project: { id: string };
  const http = () => request(app.getHttpServer());
  const api = (p: string) => `/api/v1/workspaces/${ws}${p}`;
  const inbox = async (u: TestUser) => (await http().get('/api/v1/notifications').set(u.auth).expect(200)).body.items as Item[];
  const until = async (check: () => Promise<boolean>, ms = 3000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await check()) return; await new Promise((r) => setTimeout(r, 30)); }
    throw new Error('timed out');
  };
  const quiet = (ms = 250) => new Promise((r) => setTimeout(r, ms));

  beforeAll(async () => ({ app, mail, prisma } = await createTestApp()));
  afterAll(() => app.close());
  beforeEach(async () => {
    await resetDatabase(prisma);
    [alice, bob, carol, dave, viv] = [await signUp(app, 'Alice'), await signUp(app, 'Bob'), await signUp(app, 'Carol'), await signUp(app, 'Dave'), await signUp(app, 'Viv')];
    ws = await createWorkspace(app, mail, alice, [[bob, 'MEMBER'], [carol, 'MEMBER'], [dave, 'MEMBER'], [viv, 'VIEWER']]);
    team = (await http().post(api('/teams')).set(alice.auth).send({ name: 'Backend' }).expect(201)).body;
    for (const u of [bob, carol]) await http().post(api(`/teams/${team.id}/members`)).set(alice.auth).send({ userId: u.id }).expect(201);
    project = (await http().post(api('/projects')).set(alice.auth).send({ name: 'Secret', key: 'SEC', visibility: 'PRIVATE' }).expect(201)).body;
  });

  describe('team access to a private project', () => {
    it('opens the project to the members of a team, and only to them', async () => {
      await http().get(api(`/projects/${project.id}`)).set(bob.auth).expect(404);
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(200);
      await http().get(api(`/projects/${project.id}`)).set(bob.auth).expect(200);
      await http().get(api(`/projects/${project.id}`)).set(carol.auth).expect(200);
      await http().get(api(`/projects/${project.id}`)).set(dave.auth).expect(404);
      expect((await http().get(api('/projects')).set(bob.auth)).body).toHaveLength(1);
      expect((await http().get(api('/projects')).set(dave.auth)).body).toHaveLength(0);
      expect((await http().get(api(`/projects/${project.id}/teams`)).set(bob.auth).expect(200)).body).toEqual([{ teamId: team.id, name: 'Backend', memberCount: 2, role: 'MEMBER' }]);
    });

    it('follows the team: a new member gets in, a removed one is out', async () => {
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(200);
      await http().post(api(`/teams/${team.id}/members`)).set(alice.auth).send({ userId: dave.id }).expect(201);
      await http().get(api(`/projects/${project.id}`)).set(dave.auth).expect(200);
      await http().delete(api(`/teams/${team.id}/members/${dave.id}`)).set(alice.auth).expect(204);
      await http().get(api(`/projects/${project.id}`)).set(dave.auth).expect(404);
    });

    it('gives the team its role: a viewer team cannot create tasks, a member team can', async () => {
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'VIEWER' }).expect(200);
      await http().post(api(`/projects/${project.id}/tasks`)).set(bob.auth).send({ title: 'x' }).expect(403);
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(200);
      await http().post(api(`/projects/${project.id}/tasks`)).set(bob.auth).send({ title: 'x' }).expect(201);
    });

    it('lets a person with a direct role keep it over the team role', async () => {
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'ADMIN' }).expect(200);
      await http().put(api(`/projects/${project.id}/members`)).set(alice.auth).send({ userId: bob.id, role: 'VIEWER' }).expect(200);
      await http().post(api(`/projects/${project.id}/tasks`)).set(bob.auth).send({ title: 'x' }).expect(403);
      await http().post(api(`/projects/${project.id}/tasks`)).set(carol.auth).send({ title: 'x' }).expect(201);
    });

    it('closes the project again when the team is removed or deleted', async () => {
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(200);
      await http().delete(api(`/projects/${project.id}/teams/${team.id}`)).set(alice.auth).expect(204);
      await http().get(api(`/projects/${project.id}`)).set(bob.auth).expect(404);
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(200);
      await http().delete(api(`/teams/${team.id}`)).set(alice.auth).expect(204);
      await http().get(api(`/projects/${project.id}`)).set(carol.auth).expect(404);
    });

    it('is managed only by people who manage the project, with teams of this workspace only', async () => {
      await http().put(api(`/projects/${project.id}/teams`)).set(bob.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(404); // cannot even see it
      await http().put(api(`/projects/${project.id}/members`)).set(alice.auth).send({ userId: bob.id, role: 'MEMBER' }).expect(200);
      await http().put(api(`/projects/${project.id}/teams`)).set(bob.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(403);
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: '00000000-0000-4000-8000-000000000000', role: 'MEMBER' }).expect(400);
    });

    it('lets team members be assigned tasks and hear about them', async () => {
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(200);
      await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'x', assigneeIds: [bob.id] }).expect(201);
      await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'x', assigneeIds: [dave.id] }).expect(400);
    });
  });

  describe('assigning a task to a team', () => {
    beforeEach(async () => {
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(200);
    });

    it('stores the team, filters by it, and tells the team', async () => {
      const t = (await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'Index the table', teamId: team.id }).expect(201)).body;
      expect(t.team).toEqual({ id: team.id, name: 'Backend' });
      await until(async () => (await inbox(bob)).some((n) => n.type === 'ASSIGNED'));
      expect((await inbox(bob))[0].title).toBe(`Alice assigned SEC-1 to your team Backend`);
      await until(async () => (await inbox(carol)).some((n) => n.type === 'ASSIGNED'));
      await quiet();
      expect(await inbox(alice)).toEqual([]);

      await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'Other' }).expect(201);
      const mine = (await http().get(api('/tasks')).set(alice.auth).query({ teamId: team.id })).body;
      expect(mine.items.map((i: { key: string }) => i.key)).toEqual(['SEC-1']);
      expect((await http().get(api('/tasks')).set(alice.auth).query({ teamId: 'none' })).body.items.map((i: { key: string }) => i.key)).toEqual(['SEC-2']);
    });

    it('changes and clears the team on update, with an activity entry', async () => {
      const t = (await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'x' }).expect(201)).body;
      const set = (await http().patch(api(`/tasks/${t.key}`)).set(alice.auth).send({ teamId: team.id }).expect(200)).body;
      expect(set.team).toEqual({ id: team.id, name: 'Backend' });
      const cleared = (await http().patch(api(`/tasks/${t.key}`)).set(alice.auth).send({ teamId: null }).expect(200)).body;
      expect(cleared.team).toBeNull();
      const act = (await http().get(api(`/tasks/${t.key}/activity`)).set(alice.auth)).body;
      expect(JSON.stringify(act)).toContain('team');
    });

    it('rejects teams of other workspaces and unknown ids', async () => {
      const otherWs = (await http().post('/api/v1/workspaces').set(viv.auth).send({ name: 'Other' }).expect(201)).body.id;
      const foreign = (await http().post(`/api/v1/workspaces/${otherWs}/teams`).set(viv.auth).send({ name: 'Foreign' }).expect(201)).body;
      await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'x', teamId: foreign.id }).expect(400);
      await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'x', teamId: '00000000-0000-4000-8000-000000000000' }).expect(400);
    });

    it('drops the team from the task when the team is deleted', async () => {
      const t = (await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'x', teamId: team.id }).expect(201)).body;
      await http().delete(api(`/teams/${team.id}`)).set(alice.auth).expect(204);
      expect((await http().get(api(`/tasks/${t.key}`)).set(alice.auth).expect(200)).body.team).toBeNull();
    });

    it('shows team workload in the project and workspace insights', async () => {
      await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'a', teamId: team.id, estimate: 3 }).expect(201);
      await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'b', teamId: team.id, estimate: 2 }).expect(201);
      const w = (await http().get(api(`/projects/${project.id}/insights/workload`)).set(alice.auth).expect(200)).body;
      expect(w.teams).toEqual([expect.objectContaining({ teamId: team.id, name: 'Backend', openTasks: 2, openPoints: 5 })]);
      const o = (await http().get(api('/insights/overview')).set(alice.auth).expect(200)).body;
      expect(o.teamWorkload).toEqual([expect.objectContaining({ teamId: team.id, openTasks: 2 })]);
    });
  });

  describe('mentioning a team', () => {
    beforeEach(async () => {
      await http().put(api(`/projects/${project.id}/teams`)).set(alice.auth).send({ teamId: team.id, role: 'MEMBER' }).expect(200);
    });

    it('notifies every member of the team who can see the task, once', async () => {
      const t = (await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'x' }).expect(201)).body;
      await http().post(api(`/tasks/${t.key}/comments`)).set(alice.auth).send({ body: `[@Backend](team:${team.id}) and [@Bob](mention:${bob.id}) please look` }).expect(201);
      await until(async () => (await inbox(bob)).some((n) => n.type === 'MENTIONED') && (await inbox(carol)).some((n) => n.type === 'MENTIONED'));
      await quiet();
      expect((await inbox(bob)).filter((n) => n.type === 'MENTIONED')).toHaveLength(1);
      expect((await inbox(dave)).filter((n) => n.type === 'MENTIONED')).toHaveLength(0);
      expect((await inbox(alice)).filter((n) => n.type === 'MENTIONED')).toHaveLength(0);
    });

    it('does not reach team members who cannot see a private project', async () => {
      await http().delete(api(`/projects/${project.id}/teams/${team.id}`)).set(alice.auth).expect(204);
      await http().put(api(`/projects/${project.id}/members`)).set(alice.auth).send({ userId: bob.id, role: 'MEMBER' }).expect(200);
      const t = (await http().post(api(`/projects/${project.id}/tasks`)).set(alice.auth).send({ title: 'x' }).expect(201)).body;
      await http().post(api(`/tasks/${t.key}/comments`)).set(alice.auth).send({ body: `[@Backend](team:${team.id}) hi` }).expect(201);
      await until(async () => (await inbox(bob)).some((n) => n.type === 'MENTIONED'));
      await quiet();
      expect((await inbox(carol)).filter((n) => n.type === 'MENTIONED')).toHaveLength(0);
    });

    it('works in chat messages too, and ignores teams of other workspaces', async () => {
      const ch = (await http().post(api('/channels')).set(alice.auth).send({ name: 'dev', type: 'PUBLIC' }).expect(201)).body;
      await http().post(api(`/channels/${ch.id}/messages`)).set(alice.auth).send({ body: `deploy at five [@Backend](team:${team.id})` }).expect(201);
      await until(async () => (await inbox(bob)).some((n) => n.type === 'CHAT_MENTION' || /mention/i.test(n.type)));
      await until(async () => (await inbox(carol)).length > 0);
      await quiet();
      expect((await inbox(dave)).length).toBe(0);

      const otherWs = (await http().post('/api/v1/workspaces').set(viv.auth).send({ name: 'Other' }).expect(201)).body.id;
      const foreign = (await http().post(`/api/v1/workspaces/${otherWs}/teams`).set(viv.auth).send({ name: 'Foreign' }).expect(201)).body;
      await http().post(api(`/channels/${ch.id}/messages`)).set(alice.auth).send({ body: `hi [@Foreign](team:${foreign.id})` }).expect(201);
      await quiet();
      expect((await inbox(viv)).length).toBe(0);
    });
  });
});
