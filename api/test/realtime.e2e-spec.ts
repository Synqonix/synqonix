import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { io, type Socket } from 'socket.io-client';
import { EventEmitter2 } from '@nestjs/event-emitter';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { uploadFile } from './files.js';
import { createTestApp, createWorkspace, signUp, type FakeMailService, type TestUser, resetDatabase } from './helpers.js';

interface Evt { type: string; taskKey: string; projectId: string; actorId: string; fields?: string[]; statusId?: string }

describe('Realtime (e2e)', () => {
  let app: NestExpressApplication;
  let mail: FakeMailService;
  let prisma: PrismaService;
  let url: string;
  let alice: TestUser, bob: TestUser, eve: TestUser;
  let ws: string;
  let project: { id: string; statuses: { id: string; name: string }[] };
  let sockets: Socket[] = [];
  const http = () => request(app.getHttpServer());
  const api = (p: string) => `/api/v1/workspaces/${ws}${p}`;

  beforeAll(async () => {
    ({ app, mail, prisma } = await createTestApp());
    url = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  });
  afterAll(() => app.close());
  beforeEach(async () => {
    await resetDatabase(prisma);
    [alice, bob, eve] = [await signUp(app, 'Alice'), await signUp(app, 'Bob'), await signUp(app, 'Eve')];
    ws = await createWorkspace(app, mail, alice, [[bob, 'MEMBER']]);
    project = (await http().post(api('/projects')).set(alice.auth).send({ name: 'Synqonix', key: 'SYN', template: 'SCRUM' }).expect(201)).body;
  });
  afterEach(() => { sockets.forEach((s) => s.close()); sockets = []; });

  /** Connects and collects `task` events. */
  async function connect(token: string | undefined) {
    const s = io(url, { auth: token === undefined ? {} : { token }, transports: ['websocket'], reconnection: false });
    sockets.push(s);
    const events: Evt[] = [];
    s.on('task', (e: Evt) => events.push(e));
    await new Promise<void>((resolve, reject) => {
      s.on('connect', resolve);
      s.on('connect_error', (err) => reject(err));
    });
    return { s, events };
  }
  const subscribe = (s: Socket, projectId: string) => new Promise<{ ok: boolean; error?: string }>((res) => s.emit('subscribe', { projectId }, res));
  const waitFor = async (events: Evt[], pred: (e: Evt) => boolean, ms = 3000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const hit = events.find(pred);
      if (hit) return hit;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error(`timed out; got ${JSON.stringify(events)}`);
  };
  const quiet = (ms = 250) => new Promise((r) => setTimeout(r, ms));
  const mk = (title: string, body: Record<string, unknown> = {}, pid = project.id) =>
    http().post(api(`/projects/${pid}/tasks`)).set(alice.auth).send({ title, ...body }).expect(201).then((r) => r.body as { id: string; key: string });

  it('rejects connections without valid credentials', async () => {
    await expect(connect(undefined)).rejects.toThrow(/unauthorized/);
    await expect(connect('garbage')).rejects.toThrow(/unauthorized/);
    await expect(connect(alice.token)).resolves.toBeTruthy();
  });

  it('accepts personal API tokens', async () => {
    const t = (await http().post('/api/v1/api-tokens').set(alice.auth).send({ name: 'vscode' }).expect(201)).body.token as string;
    const { s } = await connect(t);
    expect(await subscribe(s, project.id)).toEqual({ ok: true });
  });

  it('keeps a workspace-bound API token out of other workspaces', async () => {
    const otherWs = (await http().post('/api/v1/workspaces').set(alice.auth).send({ name: 'Elsewhere' }).expect(201)).body.id;
    const t = (await http().post('/api/v1/api-tokens').set(alice.auth).send({ name: 'bound', workspaceId: otherWs }).expect(201)).body.token as string;
    const { s } = await connect(t);
    expect(await subscribe(s, project.id)).toEqual({ ok: false, error: 'not_found' });
    expect(await new Promise((res) => s.emit('presence:subscribe', { workspaceId: ws }, res))).toEqual({ ok: false, error: 'not_found' });
    const general = (await prisma.channel.findFirst({ where: { workspaceId: ws } }))!;
    expect(await new Promise((res) => s.emit('channel:subscribe', { workspaceId: ws, channelId: general.id }, res))).toEqual({ ok: false, error: 'not_found' });
  });

  it('only lets people who can see a project subscribe to it', async () => {
    const priv = (await http().post(api('/projects')).set(alice.auth).send({ name: 'Secret', key: 'SEC', visibility: 'PRIVATE' })).body;
    const { s: bobSock } = await connect(bob.token);
    expect(await subscribe(bobSock, project.id)).toEqual({ ok: true });
    expect(await subscribe(bobSock, priv.id)).toEqual({ ok: false, error: 'not_found' });
    expect(await subscribe(bobSock, 'missing')).toEqual({ ok: false, error: 'not_found' });
    const { s: eveSock } = await connect(eve.token); // not in the workspace at all
    expect(await subscribe(eveSock, project.id)).toEqual({ ok: false, error: 'not_found' });
    expect(await new Promise((res) => bobSock.emit('subscribe', { projectId: 42 }, res))).toEqual({ ok: false, error: 'bad_request' });
    const { s: aliceSock } = await connect(alice.token);
    expect(await subscribe(aliceSock, priv.id)).toEqual({ ok: true });
  });

  it('streams created, updated, ranked, commented, deleted and moved events', async () => {
    const { s, events } = await connect(bob.token);
    await subscribe(s, project.id);

    const a = await mk('A');
    const created = await waitFor(events, (e) => e.type === 'created');
    expect(created).toMatchObject({ taskKey: 'SYN-1', projectId: project.id, actorId: alice.id });

    await http().patch(api('/tasks/SYN-1')).set(alice.auth).send({ priority: 'HIGH' }).expect(200);
    expect(await waitFor(events, (e) => e.type === 'updated' && !!e.fields?.includes('priority'))).toMatchObject({ taskKey: 'SYN-1' });

    await mk('B');
    const doing = project.statuses.find((x) => x.name === 'In Progress')!.id;
    await http().post(api('/tasks/SYN-2/rank')).set(alice.auth).send({ statusId: doing }).expect(200);
    expect(await waitFor(events, (e) => e.type === 'ranked')).toMatchObject({ taskKey: 'SYN-2', statusId: doing });

    await http().post(api('/tasks/SYN-1/comments')).set(alice.auth).send({ body: 'hi' }).expect(201);
    await waitFor(events, (e) => e.type === 'commented');

    await http().delete(api(`/tasks/${a.key}`)).set(alice.auth).expect(204);
    expect(await waitFor(events, (e) => e.type === 'deleted')).toMatchObject({ taskKey: 'SYN-1' });

    const ops = (await http().post(api('/projects')).set(alice.auth).send({ name: 'Ops', key: 'OPS' })).body;
    await http().post(api('/tasks/SYN-2/move')).set(alice.auth).send({ projectId: ops.id }).expect(200);
    // The old project hears the old key, not the destination's.
    expect(await waitFor(events, (e) => e.type === 'moved_out')).toMatchObject({ projectId: project.id, actorId: alice.id, taskKey: 'SYN-2' });
  });

  it('delivers events only to the project room that was subscribed', async () => {
    const ops = (await http().post(api('/projects')).set(alice.auth).send({ name: 'Ops', key: 'OPS' })).body;
    const { s: a, events: aEvents } = await connect(alice.token);
    const { s: b, events: bEvents } = await connect(bob.token);
    await subscribe(a, project.id);
    await subscribe(b, ops.id);
    await mk('In SYN');
    await waitFor(aEvents, (e) => e.type === 'created' && e.projectId === project.id);
    await quiet();
    expect(bEvents.filter((e) => e.projectId === project.id)).toEqual([]);

    await mk('In OPS', {}, ops.id);
    await waitFor(bEvents, (e) => e.type === 'created' && e.projectId === ops.id);
    await quiet();
    expect(aEvents.filter((e) => e.projectId === ops.id)).toEqual([]);

    // unsubscribing stops the flow
    await new Promise((res) => a.emit('unsubscribe', { projectId: project.id }, res));
    const before = aEvents.length;
    await mk('Again');
    await quiet(400);
    expect(aEvents.length).toBe(before);
  });

  it('drops sockets whose access token expires', async () => {
    // a JWT that is valid right now but expires in ~1 second
    const { JwtService } = await import('@nestjs/jwt');
    const session = await prisma.session.findFirstOrThrow({ where: { userId: alice.id } });
    const short = await new JwtService({}).signAsync(
      { sub: alice.id, sid: session.id }, { secret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me', expiresIn: 1 },
    );
    const { s } = await connect(short);
    const closed = new Promise<string>((res) => s.on('disconnect', res));
    expect(await Promise.race([closed, quiet(4000).then(() => 'still open')])).toBe('io server disconnect');
  }, 15_000);

  describe('losing access while connected', () => {
    /** Alice (owner) always hears the new task; afterwards Bob must not have heard it. */
    async function expectOnlyAliceHears(aliceEvents: Evt[], bobEvents: Evt[], pid = project.id) {
      const task = await mk('After access changed', {}, pid);
      await waitFor(aliceEvents, (e) => e.taskKey === task.key);
      await quiet();
      expect(bobEvents.filter((e) => e.taskKey === task.key)).toEqual([]);
    }
    async function watch(pid: string) {
      const a = await connect(alice.token);
      const b = await connect(bob.token);
      expect(await subscribe(a.s, pid)).toEqual({ ok: true });
      expect(await subscribe(b.s, pid)).toEqual({ ok: true });
      return { aliceEvents: a.events, bob: b };
    }
    const privateProject = async () =>
      (await http().post(api('/projects')).set(alice.auth).send({ name: 'Secret', key: 'SEC', visibility: 'PRIVATE' }).expect(201)).body as { id: string };

    it('when the project turns private', async () => {
      const { aliceEvents, bob: b } = await watch(project.id);
      await http().patch(api(`/projects/${project.id}`)).set(alice.auth).send({ visibility: 'PRIVATE' }).expect(200);
      await expectOnlyAliceHears(aliceEvents, b.events);
    });

    it('when removed from a private project', async () => {
      const priv = await privateProject();
      await http().put(api(`/projects/${priv.id}/members`)).set(alice.auth).send({ userId: bob.id, role: 'MEMBER' }).expect(200);
      const { aliceEvents, bob: b } = await watch(priv.id);
      await http().delete(api(`/projects/${priv.id}/members/${bob.id}`)).set(alice.auth).expect(204);
      await expectOnlyAliceHears(aliceEvents, b.events, priv.id);
    });

    it('when an admin is demoted and the project is private', async () => {
      await http().patch(`/api/v1/workspaces/${ws}/members/${bob.id}`).set(alice.auth).send({ role: 'ADMIN' }).expect(200);
      const priv = await privateProject();
      const { aliceEvents, bob: b } = await watch(priv.id);
      await http().patch(`/api/v1/workspaces/${ws}/members/${bob.id}`).set(alice.auth).send({ role: 'MEMBER' }).expect(200);
      await expectOnlyAliceHears(aliceEvents, b.events, priv.id);
    });

    it('when removed from the workspace, including presence', async () => {
      const { aliceEvents, bob: b } = await watch(project.id);
      const presence: unknown[] = [];
      b.s.on('presence', (e: unknown) => presence.push(e));
      expect(await new Promise<{ ok: boolean }>((res) => b.s.emit('presence:subscribe', { workspaceId: ws }, res))).toMatchObject({ ok: true });
      await http().delete(`/api/v1/workspaces/${ws}/members/${bob.id}`).set(alice.auth).expect(204);
      await expectOnlyAliceHears(aliceEvents, b.events);

      presence.length = 0;
      const { s: aliceTab } = await connect(alice.token);
      await new Promise((res) => aliceTab.emit('presence:subscribe', { workspaceId: ws }, res));
      await quiet();
      expect(presence).toEqual([]);
    });

    it('keeps delivering to people who can still see the project', async () => {
      const { aliceEvents, bob: b } = await watch(project.id);
      await http().patch(api(`/projects/${project.id}`)).set(alice.auth).send({ name: 'Renamed' }).expect(200);
      const task = await mk('Still visible');
      await waitFor(aliceEvents, (e) => e.taskKey === task.key);
      await waitFor(b.events, (e) => e.taskKey === task.key);
    });
  });

  describe('changes inside a task', () => {
    it('tells watchers when checklists, links, comments, files and time change, and only those who can see the project', async () => {
      const a = await mk('Alpha');
      const b = await mk('Beta');
      const { s: watcher, events } = await connect(bob.token);
      await subscribe(watcher, project.id);
      const { s: outsider, events: outsiderEvents } = await connect(eve.token);
      expect((await subscribe(outsider, project.id)).ok).toBe(false);
      const touched = (key: string, field: string) => waitFor(events, (e) => e.type === 'touched' && e.taskKey === key && !!e.fields?.includes(field));

      const cl = (await http().post(api(`/tasks/${a.key}/checklists`)).set(alice.auth).send({ title: 'DoD' }).expect(201)).body;
      await touched(a.key, 'checklists');
      events.length = 0;
      const item = (await http().post(api(`/tasks/${a.key}/checklists/${cl.id}/items`)).set(alice.auth).send({ text: 'x' }).expect(201)).body.items[0];
      await touched(a.key, 'checklists');
      events.length = 0;
      await http().patch(api(`/tasks/${a.key}/checklists/${cl.id}/items/${item.id}`)).set(alice.auth).send({ done: true }).expect(200);
      await touched(a.key, 'checklists');

      await http().post(api(`/tasks/${a.key}/relations`)).set(alice.auth)
      .send({ type: 'RELATES', targetTask: b.key }).expect(204);
      await touched(a.key, 'relations');
      await touched(b.key, 'relations'); // the other end changes too

      const c = (await http().post(api(`/tasks/${a.key}/comments`)).set(alice.auth).send({ body: 'first' }).expect(201)).body;
      events.length = 0;
      await http().patch(api(`/tasks/${a.key}/comments/${c.id}`)).set(alice.auth).send({ body: 'edited' }).expect(200);
      await touched(a.key, 'comments');
      events.length = 0;
      await http().delete(api(`/tasks/${a.key}/comments/${c.id}`)).set(alice.auth).expect(204);
      await touched(a.key, 'comments');

      const { confirm } = await uploadFile(app, api(`/tasks/${a.key}/attachments`), alice.auth, Buffer.from('data'), 'd.txt');
      const att = (await confirm().expect(201)).body;
      await touched(a.key, 'attachments');
      events.length = 0;
      await http().delete(api(`/tasks/${a.key}/attachments/${att.id}`)).set(alice.auth).expect(204);
      await touched(a.key, 'attachments');

      await http().post(api(`/tasks/${a.key}/time`)).set(alice.auth).send({ minutes: 30 }).expect(201);
      await touched(a.key, 'time');
      await quiet();
      expect(outsiderEvents).toEqual([]);
    });

    it('does not trigger automation or webhooks for those changes (they only reach live clients)', async () => {
      const a = await mk('Quiet');
      const sent: string[] = [];
      app.get(EventEmitter2).onAny((name) => sent.push(String(name)));
      await http().post(api(`/tasks/${a.key}/checklists`)).set(alice.auth).send({ title: 'DoD' }).expect(201);
      await quiet(100);
      expect(sent).toContain('task.touched');
      expect(sent).not.toContain('task.updated');
    });
  });

  describe('the timer, across devices', () => {
    const listen = async (token: string) => {
      const { s } = await connect(token);
      const heard: { workspaceId: string }[] = [];
      s.on('timer', (e: { workspaceId: string }) => heard.push(e));
      return heard;
    };
    const until = async (heard: unknown[], n: number) => { for (let i = 0; i < 80 && heard.length < n; i++) await quiet(25); };

    it('reaches the person\'s other windows when it starts, switches and stops, and nobody else', async () => {
      const a = await mk('Alpha');
      const b = await mk('Beta');
      const mine = await listen(alice.token);
      const other = await listen(alice.token); // another editor, same person
      const theirs = await listen(bob.token);
      await http().post(api('/time/timer/start')).set(alice.auth).send({ taskRef: a.key }).expect(200);
      await until(mine, 1);
      await until(other, 1);
      expect(mine.length).toBeGreaterThanOrEqual(1);
      expect(other.length).toBeGreaterThanOrEqual(1);
      expect(mine[0]).toEqual({ workspaceId: ws });
      const before = mine.length;
      await http().post(api('/time/timer/start')).set(alice.auth).send({ taskRef: b.key }).expect(200); // switch
      await until(mine, before + 1);
      expect(mine.length).toBeGreaterThan(before);
      const afterSwitch = mine.length;
      await http().post(api('/time/timer/stop')).set(alice.auth).expect(200);
      await until(mine, afterSwitch + 1);
      expect(mine.length).toBeGreaterThan(afterSwitch);
      await quiet();
      expect(theirs).toEqual([]);
    });

    it('is not sent to a token limited to another workspace', async () => {
      const other = (await http().post('/api/v1/workspaces').set(alice.auth).send({ name: 'Other' }).expect(201)).body.id as string;
      const bound = (await http().post('/api/v1/api-tokens').set(alice.auth).send({ name: 'bound', workspaceId: other }).expect(201)).body.token as string;
      const heard = await listen(bound);
      const a = await mk('Alpha');
      await http().post(api('/time/timer/start')).set(alice.auth).send({ taskRef: a.key }).expect(200);
      await quiet(400);
      expect(heard).toEqual([]);
    });

    it('tells the other window even when a timer under a minute leaves no entry', async () => {
      const a = await mk('Alpha');
      await http().post(api('/time/timer/start')).set(alice.auth).send({ taskRef: a.key }).expect(200);
      const heard = await listen(alice.token);
      await http().post(api('/time/timer/stop')).set(alice.auth).expect(200);
      await until(heard, 1);
      expect(heard).toHaveLength(1);
    });
  });
});
