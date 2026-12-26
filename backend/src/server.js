import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => console.log(`Vmitr backend is listening on port ${env.port}`));

export default app;
