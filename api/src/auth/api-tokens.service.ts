import { timingSafeEqual } from 'node:crypto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomToken, sha256 } from '../common/crypto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ApiTokenDto, CreatedApiTokenDto, ExtensionHandoffDto } from './dto/api-token.dto.js';
import { AuthEvents, tokenCredentialId, type CredentialsRevokedEvent } from './events.js';
import { API_TOKEN_PREFIX } from './jwt-auth.guard.js';

/** How long the code in the link back to the editor can be exchanged. */
export const HANDOFF_MINUTES = 2;
/** Tokens issued to an editor expire after this long; signing in again replaces them. */
export const EDITOR_TOKEN_DAYS = 90;

const sameHash = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

@Injectable()
export class ApiTokensService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  async create(
    userId: string,
    name: string,
    expiresAt?: string,
    opts: { scopes?: ('read' | 'write')[]; workspaceId?: string } = {},
  ): Promise<CreatedApiTokenDto> {
    // A token outlives sessions: only someone who proved the address may create one.
    const owner = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { emailVerifiedAt: true } });
    if (!owner.emailVerifiedAt) throw new ForbiddenException('Verify your email address before creating API tokens');
    if (opts.workspaceId && !(await this.prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId: opts.workspaceId, userId } } }))) {
      throw new BadRequestException('You are not a member of that workspace');
    }
    // Writing implies reading.
    const scopes = opts.scopes?.includes('write') || !opts.scopes ? ['read', 'write'] : ['read'];
    const token = `${API_TOKEN_PREFIX}${randomToken(32)}`;
    const row = await this.prisma.apiToken.create({
      data: {
        userId,
        name: name.trim(),
        tokenHash: sha256(token),
        prefix: token.slice(0, 12),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        scopes,
        workspaceId: opts.workspaceId ?? null,
      },
    });
    return { ...this.toDto(row), token };
  }

  /**
   * Step one of signing an editor in: the web app (a signed-in session) asks for a code on behalf of
   * the editor, which proved it started the request by sending the hash of a secret it keeps.
   */
  async createHandoff(userId: string, challenge: string, name?: string, now = new Date()): Promise<ExtensionHandoffDto> {
    const owner = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { emailVerifiedAt: true } });
    if (!owner.emailVerifiedAt) throw new ForbiddenException('Verify your email address before connecting an editor');
    // Spent and expired codes only matter for a moment; clear the old ones as new ones are made.
    await this.prisma.extensionHandoff.deleteMany({ where: { expiresAt: { lt: new Date(now.getTime() - 24 * 3_600_000) } } });
    const code = randomToken(24);
    const expiresAt = new Date(now.getTime() + HANDOFF_MINUTES * 60_000);
    await this.prisma.extensionHandoff.create({
      data: { userId, name: (name?.trim() || 'Editor').slice(0, 60), codeHash: sha256(code), challenge, expiresAt },
    });
    return { code, expiresAt };
  }

  /**
   * Step two, called by the editor without a login: the code plus the original secret become an API
   * token that expires. Every failure looks the same, and a wrong secret uses the code up.
   */
  async exchangeHandoff(code: string, verifier: string, now = new Date()): Promise<CreatedApiTokenDto> {
    const fail = () => new BadRequestException('This sign-in code is not valid. Start again from the editor.');
    const row = await this.prisma.extensionHandoff.findUnique({ where: { codeHash: sha256(code) } });
    if (!row || row.usedAt || row.expiresAt <= now) throw fail();
    // Claim it first, so two requests cannot both succeed.
    const claimed = await this.prisma.extensionHandoff.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: now } });
    if (claimed.count === 0) throw fail();
    if (!sameHash(sha256(verifier), row.challenge)) throw fail();
    const expiresAt = new Date(now.getTime() + EDITOR_TOKEN_DAYS * 86_400_000).toISOString();
    return this.create(row.userId, row.name, expiresAt, { scopes: ['read', 'write'] });
  }

  /** Lets a token end itself (the editor signing out), without needing a login session. */
  async revokeCurrent(userId: string, credentialId: string | undefined) {
    const id = credentialId?.startsWith('token:') ? credentialId.slice('token:'.length) : undefined;
    if (!id) throw new BadRequestException('Only an API token can revoke itself; sign out of your session instead');
    return this.revoke(userId, id);
  }

  async list(userId: string): Promise<ApiTokenDto[]> {
    const rows = await this.prisma.apiToken.findMany({
      where: { userId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.toDto(r));
  }

  async revoke(userId: string, id: string) {
    const res = await this.prisma.apiToken.updateMany({
      where: { id, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (res.count === 0) throw new NotFoundException('Token not found');
    this.events.emit(AuthEvents.credentialsRevoked, { credentialId: tokenCredentialId(id) } satisfies CredentialsRevokedEvent);
  }

  private toDto(r: {
    id: string; name: string; prefix: string;
    lastUsedAt: Date | null; expiresAt: Date | null; createdAt: Date; scopes: string[]; workspaceId: string | null;
  }): ApiTokenDto {
    return {
      id: r.id, name: r.name, prefix: r.prefix,
      lastUsedAt: r.lastUsedAt, expiresAt: r.expiresAt, createdAt: r.createdAt,
      scopes: r.scopes.filter((x): x is 'read' | 'write' => x === 'read' || x === 'write'), workspaceId: r.workspaceId,
    };
  }
}
