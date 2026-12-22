import "dotenv/config";
import { createApp } from "./app.js";
import { prisma } from "./db.js";

const port = Number(process.env.PORT || 4000);
const app = createApp();
const server = app.listen(port, () => console.log(`PowerStudent API listening on http://localhost:${port}`));

async function stop() {
  server.close(async () => { await prisma.$disconnect(); process.exit(0); });
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
