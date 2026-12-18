import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import register, { check, validTime, localTime } from "./bedtime.js";

function history(t) {
  const dir = mkdtempSync(join(tmpdir(), "history-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test("The clock uses local calendar time", () => {
  assert.equal(localTime(new Date(2026, 0, 2, 3, 4)), "2026-01-02 03:04");
});
test("Invalid dates and times are rejected", () => {
  for (const value of ["2026-02-29 22:00", "2026-12-18 24:00", "bad"])
    assert.equal(validTime(value), false);
  assert.ok(validTime("2028-02-29 22:00"));
});
test("No early alert and one reminder at bedtime", t => {
  const dir = history(t);
  const alerts = [];
  check("2026-12-18 21:59", dir, assert.fail);
  check("2026-12-18 22:00", dir, text => alerts.push(text));
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /Bedtime!/);
});
test("Restarting on the same date skips the second reminder", t => {
  const dir = history(t);
  check("2026-12-18 22:10", dir, () => {});
  const code = 'import {check} from "./bedtime.js"; console.log(check("2026-12-18 23:59",process.argv[1],()=>process.exit(1)))';
  assert.match(execFileSync(process.execPath, ["--input-type=module","-e",code,dir]).toString(), /Already/);
});
test("A new date permits a new reminder", t => {
  const dir = history(t);
  let count = 0;
  for (const date of ["2026-12-31", "2027-01-01", "2027-01-01"])
    check(date + " 22:05", dir, () => count++);
  assert.equal(count, 2);
});
test("Failed delivery can be retried", t => {
  const dir = history(t);
  const time = "2026-12-18 22:15";
  assert.throws(() => check(time, dir, () => { throw Error("offline"); }), /offline/);
  assert.equal(check(time, dir, () => {}), "Reminder sent");
});
test("The command remembers individual simulated checks", async t => {
  const handlers = {};
  register({ on: (key, fn) => handlers[key] = fn,
    registerCommand: (name, command) => handlers[name] = command.handler });
  t.after(handlers.session_shutdown);
  const messages = [];
  const ctx = { hasUI: true, ui: { notify: text => messages.push(text) } };
  for (const time of ["22:01","22:05"]) await handlers["bedtime-test"]("2026-12-18 "+time,ctx);
  assert.match(messages[0], /Bedtime!/);
  assert.match(messages[1], /Already/);
});
test("Pi loads the command and emits two reminders over two days", () => {
  const log = execFileSync(process.execPath, ["demo.js"]).toString();
  assert.match(log, /\/bedtime-test/);
  assert.equal(log.match(/Bedtime!/g).length, 2);
  assert.match(log, /22:30  Already reminded today/);
});
