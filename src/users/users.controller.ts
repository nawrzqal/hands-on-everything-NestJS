import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { GetCurrentUser } from '../common/decorators/current-user.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { SuccessMessageResponseDto } from '../common/dto/success-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CompleteUserProfileDto } from './dto/complete-user-profile.dto';
import { UserProfileResponseDto } from './dto/user-profile-response.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('user')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('complete')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete the authenticated user profile and attach preferred topics.' })
  @ApiBody({ type: CompleteUserProfileDto })
  @ApiOkResponse({
    description: 'User profile was updated successfully.',
    type: UserProfileResponseDto,
  })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Payload validation failed.' })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Access token is invalid.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'One or more topics were not found.',
  })
  async completeProfile(
    @GetCurrentUser('userId') userId: string,
    @Body() dto: CompleteUserProfileDto,
  ): Promise<UserProfileResponseDto> {
    return this.usersService.completeProfile(userId, dto);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Invalidate the authenticated user refresh token.' })
  @ApiOkResponse({
    description: 'User was logged out successfully.',
    type: SuccessMessageResponseDto,
  })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Access token is invalid.' })
  async logout(
    @GetCurrentUser('userId') userId: string,
  ): Promise<SuccessMessageResponseDto> {
    return this.usersService.logout(userId);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Change the authenticated user password and invalidate other active sessions.',
  })
  @ApiBody({ type: ChangePasswordDto })
  @ApiOkResponse({
    description: 'Password changed successfully.',
    type: SuccessMessageResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Payload validation failed or old password is incorrect.',
  })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Access token is invalid.' })
  async changePassword(
    @GetCurrentUser('userId') userId: string,
    @Body() dto: ChangePasswordDto,
  ): Promise<SuccessMessageResponseDto> {
    return this.usersService.changePassword(userId, dto);
  }
}
