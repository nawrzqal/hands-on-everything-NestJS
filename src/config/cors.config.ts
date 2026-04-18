import { registerAs } from '@nestjs/config';
import { getEnvironment } from './app.config';

export default registerAs('cors', () => {
  const environment = getEnvironment();

  return {
    allowedOrigins: environment.corsAllowedOrigins,
    credentials: !environment.corsAllowedOrigins.includes('*'),
  };
});
