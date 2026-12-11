import { Body, Controller, Delete, Get, HttpCode, Param, Post, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, REQUIRES_SESSION, RequiresSession } from '../common/decorators.js';
import type { AuthUser } from '../common/decorators.js';
import type { Authenticated } from './auth-token.service.js';
import { ApiTokensService } from './api-tokens.service.js';
import { ApiTokenDto, CreateApiTokenDto, CreatedApiTokenDto, CreateExtensionHandoffDto, ExtensionHandoffDto } from './dto/api-token.dto.js';

@ApiTags('api-tokens')
@ApiBearerAuth()
@RequiresSession()
@Controller('api-tokens')
export class ApiTokensController {
  constructor(private readonly tokens: ApiTokensService) {}

  @Get()
  @ApiOkResponse({ type: [ApiTokenDto] })
  list(@CurrentUser() user: AuthUser) {
    return this.tokens.list(user.id);
  }

  @Post()
  @ApiCreatedResponse({ type: CreatedApiTokenDto })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateApiTokenDto) {
    return this.tokens.create(user.id, dto.name, dto.expiresAt, { scopes: dto.scopes, workspaceId: dto.workspaceId });
  }

  /** The web app asks for a one-time code for an editor that is signing in (see `POST /auth/extension/exchange`). */
  @Post('handoff') @HttpCode(200)
  @ApiOkResponse({ type: ExtensionHandoffDto })
  handoff(@CurrentUser() user: AuthUser, @Body() dto: CreateExtensionHandoffDto) {
    return this.tokens.createHandoff(user.id, dto.challenge, dto.name);
  }

  /** Revokes the API token making the request, so an editor can sign itself out. Declared before `:id`. */
  @Delete('current') @HttpCode(204) @SetMetadata(REQUIRES_SESSION, false)
  revokeCurrent(@CurrentUser() user: Authenticated) {
    return this.tokens.revokeCurrent(user.id, user.credentialId);
  }

  @Delete(':id') @HttpCode(204)
  revoke(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.tokens.revoke(user.id, id);
  }
}
