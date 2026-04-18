import { registerAs } from '@nestjs/config';
import { getEnvironment } from './app.config';

export default registerAs('auth', () => {
  const environment = getEnvironment();

  return {
    accessSecret: environment.jwtAccessSecret,
    accessTtl: environment.jwtAccessTtl,
    refreshSecret: environment.jwtRefreshSecret,
    refreshTtl: environment.jwtRefreshTtl,
    otpTtlMinutes: environment.otpTtlMinutes,
    otpMaxAttempts: environment.otpMaxAttempts,
    passwordResetTokenTtlMinutes: environment.passwordResetTokenTtlMinutes,
  };
});
