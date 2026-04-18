import { registerAs } from '@nestjs/config';
import { getEnvironment } from './app.config';

export default registerAs('database', () => {
  const environment = getEnvironment();

  return {
    url: environment.databaseUrl,
  };
});
