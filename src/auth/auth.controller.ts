import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import {
  CurrentUser,
  type JwtAuthenticatedUser,
} from '../common/decorators/current-user.decorator';
import { JwtRefreshGuard } from '../common/guards/jwt-refresh.guard';
import { AuthService } from './auth.service';
import {
  AuthTokensResponseDto,
  OtpRequestResponseDto,
  PasswordResetVerificationResponseDto,
  SignupResponseDto,
} from './dto/auth-response.dto';
import { ForgotPasswordRequestOtpDto } from './dto/forgot-password-request-otp.dto';
import { ForgotPasswordResetDto } from './dto/forgot-password-reset.dto';
import { ForgotPasswordVerifyOtpDto } from './dto/forgot-password-verify-otp.dto';
import { SigninDto } from './dto/signin.dto';
import { SignupDto } from './dto/signup.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { SuccessMessageResponseDto } from '../common/dto/success-response.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @ApiOperation({
    summary: 'Create a pending user account and issue a registration OTP.',
  })
  @ApiBody({ type: SignupDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'User was created and registration OTP was generated.',
    type: SignupResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Payload validation failed.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Email already exists.',
  })
  async signup(@Body() dto: SignupDto): Promise<SignupResponseDto> {
    return this.authService.signup(dto);
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Resend registration OTP for an unverified account.',
  })
  @ApiBody({ type: ResendOtpDto })
  @ApiOkResponse({
    description: 'New registration OTP was generated.',
    type: OtpRequestResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'User is already verified.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'User was not found.',
  })
  async resendOtp(@Body() dto: ResendOtpDto): Promise<OtpRequestResponseDto> {
    return this.authService.resendRegistrationOtp(dto);
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify registration OTP and issue access and refresh tokens.',
  })
  @ApiBody({ type: VerifyOtpDto })
  @ApiOkResponse({
    description: 'OTP verified successfully and tokens were issued.',
    type: AuthTokensResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'OTP is invalid or expired.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'User or OTP was not found.',
  })
  async verifyOtp(@Body() dto: VerifyOtpDto): Promise<AuthTokensResponseDto> {
    return this.authService.verifyRegistrationOtp(dto);
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Authenticate a verified user with email and password.',
  })
  @ApiBody({ type: SigninDto })
  @ApiOkResponse({
    description: 'Authentication succeeded and fresh tokens were issued.',
    type: AuthTokensResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Payload validation failed.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description:
      'Credentials are invalid, account is blocked, or account is not verified.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'User was not found.',
  })
  async signin(@Body() dto: SigninDto): Promise<AuthTokensResponseDto> {
    return this.authService.signin(dto);
  }

  @Post('refresh')
  @UseGuards(JwtRefreshGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Refresh access and refresh tokens using a valid refresh token.',
  })
  @ApiOkResponse({
    description: 'Token pair was refreshed successfully.',
    type: AuthTokensResponseDto,
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Refresh token is invalid or no longer valid.',
  })
  async refresh(
    @CurrentUser() user: JwtAuthenticatedUser,
  ): Promise<AuthTokensResponseDto> {
    return this.authService.refreshTokens(user);
  }

  @Post('forgot-password/request-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate a password-reset OTP for an existing account.',
  })
  @ApiBody({ type: ForgotPasswordRequestOtpDto })
  @ApiOkResponse({
    description: 'Password reset OTP was generated.',
    type: OtpRequestResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Payload validation failed.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'User was not found.',
  })
  async requestPasswordResetOtp(
    @Body() dto: ForgotPasswordRequestOtpDto,
  ): Promise<OtpRequestResponseDto> {
    return this.authService.requestPasswordResetOtp(dto);
  }

  @Post('forgot-password/verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify password-reset OTP and issue an opaque reset token.',
  })
  @ApiBody({ type: ForgotPasswordVerifyOtpDto })
  @ApiOkResponse({
    description: 'OTP verified and password reset token issued.',
    type: PasswordResetVerificationResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'OTP is invalid or expired.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'User or OTP was not found.',
  })
  async verifyPasswordResetOtp(
    @Body() dto: ForgotPasswordVerifyOtpDto,
  ): Promise<PasswordResetVerificationResponseDto> {
    return this.authService.verifyPasswordResetOtp(dto);
  }

  @Post('forgot-password/reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset the account password with a valid reset token.',
  })
  @ApiBody({ type: ForgotPasswordResetDto })
  @ApiOkResponse({
    description: 'Password was reset successfully.',
    type: SuccessMessageResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Reset token is invalid, expired, or already used.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Reset token was not found.',
  })
  async resetPassword(
    @Body() dto: ForgotPasswordResetDto,
  ): Promise<SuccessMessageResponseDto> {
    return this.authService.resetPassword(dto);
  }
}
