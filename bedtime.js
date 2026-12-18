import { mkdirSync, rmdirSync, mkdtempSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const bedtime = "22:00";
const pad = n => String(n).padStart(2, "0");

export function localTime(now) {
  const date = [now.getFullYear(), pad(now.getMonth()+1), pad(now.getDate())].join("-");
  return date + " " + pad(now.getHours()) + ":" + pad(now.getMinutes());
}

export function validTime(value) {
  if (!/^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/.test(value)) return false;
  const iso = value.replace(" ", "T") + ":00.000Z";
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) && date.toISOString() === iso;
}

export function check(time, directory, notify) {
  if (!validTime(time)) throw new Error("Expected YYYY-MM-DD HH:mm");
  if (time.slice(11) < bedtime) return "Before bedtime";
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const marker = join(directory, time.slice(0,10));
  // Atomic creation prevents two running sessions claiming the same date.
  try {
    mkdirSync(marker, { mode: 0o700 });
  } catch (error) {
    if (error.code === "EEXIST") return "Already reminded today";
    throw error;
  }
  try {
    notify("Bedtime! Save your work and get some rest.");
  } catch (error) {
    rmdirSync(marker);
    throw error;
  }
  return "Reminder sent";
}

export default function register(pi) {
  const history = join(homedir(), ".pi", "agent", "bedtime-history");
  let timer;
  function stop() {
    clearInterval(timer);
    timer = undefined;
  }
  pi.on("session_start", (_, ctx) => {
    stop();
    if (!ctx.hasUI) return;
    function tick() {
      try {
        check(localTime(new Date()), history, text => ctx.ui.notify(text, "info"));
      } catch (error) {
        stop();
        ctx.ui.notify("Reminder paused: " + error.message, "error");
      }
    }
    timer = setInterval(tick, 30000);
    timer.unref();
    tick();
  });
  let simulation;
  pi.registerCommand("bedtime-test", {
    description: "Simulate local time with YYYY-MM-DD HH:mm or run the full example",
    async handler(args, ctx) {
      if (!ctx.hasUI) return;
      const input = args.trim();
      if (input && !validTime(input)) {
        ctx.ui.notify("Usage: /bedtime-test YYYY-MM-DD HH:mm", "error");
        return;
      }
      if (!input && simulation) {
        rmSync(simulation, { recursive: true, force: true });
        simulation = undefined;
      }
      simulation ??= mkdtempSync(join(tmpdir(), "pi-bedtime-"));
      const times = input ? [input] : ["2026-12-18 21:59", "2026-12-18 22:00",
        "2026-12-18 22:30", "2026-12-19 22:00"];
      const log = [];
      for (const time of times) {
        let message;
        const status = check(time, simulation, text => { message = text; });
        log.push(time + "  " + (message ?? status));
      }
      ctx.ui.notify(log.join("\n"), "info");
    }
  });
  pi.on("session_shutdown", () => {
    stop();
    if (simulation) rmSync(simulation, { recursive: true, force: true });
    simulation = undefined;
  });
}
