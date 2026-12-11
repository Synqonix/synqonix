import { ArrayNotEmpty, IsArray, IsDateString, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateApiTokenDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  /** Default `["read", "write"]`. `read` alone only allows GET requests. */
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(['read', 'write'], { each: true })
  scopes?: ('read' | 'write')[];

  /** Limit the token to one workspace you belong to. */
  @IsOptional()
  @IsString()
  workspaceId?: string;
}

export class ApiTokenDto {
  id: string;
  name: string;
  /** First characters of the token, to help identify it. */
  prefix: string;
  lastUsedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  scopes: ('read' | 'write')[];
  /** The workspace the token is limited to, if any. */
  workspaceId: string | null;
}

export class CreatedApiTokenDto extends ApiTokenDto {
  /** The full token. Shown once. */
  token: string;
}

export class CreateExtensionHandoffDto {
  /** sha256 (hex) of a random secret the editor keeps; it must send the secret itself to exchange the code. */
  @Matches(/^[a-f0-9]{64}$/, { message: 'challenge must be a sha256 hash in hex' })
  challenge: string;

  /** Label for the token the editor will receive, such as "VS Code (laptop)". */
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name?: string;
}

export class ExtensionHandoffDto {
  /** Give this to the editor (in the link back to it). It works once and expires quickly. */
  code: string;
  expiresAt: Date;
}

export class ExchangeExtensionCodeDto {
  @IsString()
  @MinLength(16)
  @MaxLength(200)
  code: string;

  /** The secret whose hash was sent as `challenge`. */
  @IsString()
  @MinLength(16)
  @MaxLength(200)
  verifier: string;
}
