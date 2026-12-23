import { parseEnvironment } from './configuration/environment.js';
import application from './index.js';

const { PORT } = parseEnvironment(process.env);

application.listen(PORT, () => {
  process.stdout.write(`Sidequest API is running on http://localhost:${PORT}\n`);
});
