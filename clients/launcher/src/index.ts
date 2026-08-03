import { createLauncherServer } from "./server.js";

const server = createLauncherServer();
await server.listen();
