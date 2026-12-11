import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators.js';
import { ApiTokensService } from './api-tokens.service.js';
import { CreatedApiTokenDto, ExchangeExtensionCodeDto } from './dto/api-token.dto.js';

const STRICT = { default: { limit: 10, ttl: 60_000 } };

/** The last step of signing an editor in: the one-time code and the editor's secret become an API token. */
@ApiTags('auth')
@Controller('auth/extension')
export class ExtensionAuthController {
  constructor(private readonly tokens: ApiTokensService) {}

  @Public() @Throttle(STRICT) @Post('exchange') @HttpCode(200)
  @ApiCreatedResponse({ type: CreatedApiTokenDto })
  exchange(@Body() dto: ExchangeExtensionCodeDto) {
    return this.tokens.exchangeHandoff(dto.code, dto.verifier);
  }
}
