import { defineProxyScenario } from "@okocraft/paper-e2e";

const FIRST = `aliases:
  go:
  - send $$1 game
`;
const SECOND = `aliases:
  go:
  - send $$1 game
  there:
  - send $$1 game
`;

/** OP-003: a missing required argument is reported, and `/reloadaliases` applies a changed commands.yml. */
export default defineProxyScenario({
  id: "OP-003",
  title: "A missing argument is reported and reloadaliases applies a new alias",
  covers: ["CB-001", "CB-003"],
  backends: ["lobby", "game"],
  bots: ["Alice"],
  files: { "plugins/velocitycommandaliases/commands.yml": FIRST },
  async run(env, recorder) {
    await env.waitForCommand("go");
    const mark = env.proxy.mark();

    const missing = await env.proxy.runUntil("go", /Missing required argument/, 3000);
    recorder.check(
      "OP-003:missing",
      "`go` without its required $$1 says which argument is missing and sends nobody",
      missing.some((line) => line.includes("Missing required argument 1")) && (await env.serverOf("Alice", 500)) === "lobby",
      JSON.stringify(missing),
      ["CB-001"],
    );

    const before = await env.waitForCommand("there", 500);
    env.proxy.writeFiles({ "plugins/velocitycommandaliases/commands.yml": SECOND });
    const reload = await env.proxy.runUntil("reloadaliases", /reloaded|not loaded/, 5000);
    const registered = await env.waitForCommand("there", 10_000);
    env.proxy.command("there Alice");
    const moved = await env.waitUntil(async () => (await env.serverOf("Alice", 500)) === "game", 15_000, 500);
    recorder.check(
      "OP-003:reload",
      "After editing commands.yml, reloadaliases registers the new alias and it works",
      !before && reload.some((line) => line.includes("successfully reloaded")) && registered && moved,
      `existed before=${before} reload=${JSON.stringify(reload)} registered=${registered} moved=${moved}`,
      ["CB-003"],
    );
    const errors = env.proxy.errors(mark);
    recorder.check("OP-003:errors", "No errors in the proxy log", errors.length === 0, errors.join("\n") || "none", ["CB-003"]);
  },
});
