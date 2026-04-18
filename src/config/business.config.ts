import { registerAs } from '@nestjs/config';
import { getEnvironment } from './app.config';

export default registerAs('business', () => {
  const environment = getEnvironment();

  return {
    timezone: environment.timezone,
  };
});
