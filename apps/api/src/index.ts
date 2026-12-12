import { createApp } from './app.js';
import { env } from './config/env.js';
import { startExpireReservationsJob } from './jobs/expireReservations.js';

const app = createApp();

// Express 5 passes listen errors (e.g. EADDRINUSE) to this callback instead of
// throwing; without this check the process printed "listening" and exited 0.
app.listen(env.API_PORT, env.API_HOST, (error?: Error) => {
  if (error) {
    console.error(
      `Could not start the API on ${env.API_HOST}:${env.API_PORT}: ${error.message}`
    );
    process.exit(1);
  }
  console.log(`API listening on http://${env.API_HOST}:${env.API_PORT}`);
  console.log(`Health: http://localhost:${env.API_PORT}/api/health`);
});

startExpireReservationsJob();
