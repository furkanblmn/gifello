import { Throttle } from '@nestjs/throttler';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  AuthHealthResponseDto,
  AuthResponseDto,
  AuthUserResponseDto,
  PasswordResetRequestedResponseDto,
  PasswordResetVerifiedResponseDto,
  RefreshResponseDto,
  SessionListItemResponseDto,
  VerificationCodeSentResponseDto,
} from '../dto/auth-response.dto';
import { SuccessResponseDto } from '../../../common/dto/common-response.dto';
import type { Request } from 'express';
import { AuthService } from '../auth.service';
import { Public } from '../decorators/public.decorator';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import type { AuthUser } from '../types/auth-user.type';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { RequestPasswordResetDto } from '../dto/request-password-reset.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { VerifyEmailDto } from '../dto/verify-email.dto';
import { VerifyResetCodeDto } from '../dto/verify-reset-code.dto';
import { RevokeSessionDto } from '../dto/revoke-session.dto';

@ApiTags('Auth')
@Controller({
  path: 'auth',
  version: '1',
})
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @ApiOkResponse({ type: AuthHealthResponseDto })
  @Get('health')
  @ApiOperation({ summary: 'Auth module health check' })
  getHealth() {
    return this.authService.getHealth();
  }

  @Public()
  @ApiCreatedResponse({ type: AuthResponseDto })
  @Post('register')
  @ApiOperation({ summary: 'Register a new user and create a session' })
  @ApiBody({ type: RegisterDto })
  register(@Body() dto: RegisterDto, @Req() request: Request) {
    return this.authService.register(dto, request);
  }

  @Public()
  @ApiCreatedResponse({ type: AuthResponseDto })
  @Post('login')
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiBody({ type: LoginDto })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials.' })
  login(@Body() dto: LoginDto, @Req() request: Request) {
    return this.authService.login(dto, request);
  }

  @Public()
  @ApiCreatedResponse({ type: RefreshResponseDto })
  @Post('refresh')
  @ApiOperation({ summary: 'Rotate refresh token and get a new access token' })
  @ApiBody({ type: RefreshTokenDto })
  @ApiUnauthorizedResponse({ description: 'Invalid refresh token.' })
  refresh(@Body() dto: RefreshTokenDto, @Req() request: Request) {
    return this.authService.refreshTokens(dto, request);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: AuthUserResponseDto })
  @Get('me')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Get the currently authenticated user' })
  getMe(@CurrentUser() user: AuthUser) {
    return this.authService.getMe(user);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: SessionListItemResponseDto, isArray: true })
  @Get('sessions')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'List sessions for the current user' })
  getSessions(@CurrentUser() user: AuthUser) {
    return this.authService.listSessions(user);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: SuccessResponseDto })
  @Delete('sessions/:sessionId')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Revoke a specific session' })
  @ApiParam({ name: 'sessionId', type: Number, example: 12 })
  revokeSession(
    @CurrentUser() user: AuthUser,
    @Param('sessionId', ParseIntPipe) sessionId: number,
  ) {
    return this.authService.revokeUserSession(user, sessionId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: SuccessResponseDto })
  @Post('logout')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Logout the current session' })
  @ApiBody({ type: RevokeSessionDto, required: false })
  logout(@CurrentUser() user: AuthUser, @Body() dto?: RevokeSessionDto) {
    return this.authService.logout(user, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: SuccessResponseDto })
  @Post('logout-all')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Logout every active session for the current user' })
  logoutAll(@CurrentUser() user: AuthUser) {
    return this.authService.logoutAll(user);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: VerificationCodeSentResponseDto })
  @Post('verify-email/request')
  @ApiBearerAuth('bearer')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'E-mail a new 6-digit verification code' })
  requestEmailVerification(@CurrentUser() user: AuthUser) {
    return this.authService.createEmailVerificationToken(user);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiCreatedResponse({ type: SuccessResponseDto })
  @Post('verify-email/confirm')
  @ApiOperation({
    summary:
      'Verify email with the 6-digit code (email + token) or a legacy token',
  })
  @ApiBody({ type: VerifyEmailDto })
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiCreatedResponse({ type: PasswordResetRequestedResponseDto })
  @Post('password-reset/request')
  @ApiOperation({ summary: 'E-mail a 6-digit password reset code' })
  @ApiBody({ type: RequestPasswordResetDto })
  requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    return this.authService.requestPasswordReset(dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiCreatedResponse({ type: PasswordResetVerifiedResponseDto })
  @Post('password-reset/verify')
  @ApiOperation({
    summary:
      'Check the 6-digit code and get a resetToken for the new-password step',
  })
  @ApiBody({ type: VerifyResetCodeDto })
  verifyPasswordResetCode(@Body() dto: VerifyResetCodeDto) {
    return this.authService.verifyPasswordResetCode(dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiCreatedResponse({ type: SuccessResponseDto })
  @Post('password-reset/confirm')
  @ApiOperation({
    summary: 'Set a new password with resetToken, or with email + 6-digit code',
  })
  @ApiBody({ type: ResetPasswordDto })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }
}
