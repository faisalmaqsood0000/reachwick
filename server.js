process.env.NODE_ENV = 'production';

import('./server.bundle.mjs').catch((error) => {
  console.error('Creovento startup failed:', error);
  process.exitCode = 1;
});
