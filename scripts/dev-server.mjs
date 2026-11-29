import path from 'node:path';
import { startServer, handleRequest, server } from './cms/server.mjs';

export { startServer, handleRequest, server };

const DEFAULT_PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4323;
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));

if (isMain) {
  startServer(DEFAULT_PORT);
}
