import { discoverAndLoadExtensions } from "@mariozechner/pi-coding-agent";
import { fileURLToPath } from "node:url";
const cwd = fileURLToPath(new URL(".", import.meta.url));
const result = await discoverAndLoadExtensions(["./bedtime.js"], cwd, cwd + ".demo-config");
if (result.errors.length) throw new Error(result.errors[0].error);
const extension = result.extensions.find(e => e.path === cwd + "bedtime.js");
const command = extension.commands.get("bedtime-test");
console.log("Pi SDK | Registered command | Simulated local time");
console.log("/" + command.name);
try {
  await command.handler("", { hasUI: true, ui: { notify: text => console.log(text) } });
} finally {
  for (const shutdown of extension.handlers.get("session_shutdown")) await shutdown();
}
