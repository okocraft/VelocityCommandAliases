import { defineProxyScenario } from "@okocraft/paper-e2e";

const COMMANDS = `aliases:
  go:
  - send $$1 game
`;

/** OP-001: an alias runs its child command with the arguments substituted. */
export default defineProxyScenario({
  id: "OP-001",
  title: "An alias runs its child command with the typed arguments",
  covers: ["CB-001"],
  backends: ["lobby", "game"],
  bots: ["Alice"],
  files: { "plugins/velocitycommandaliases/commands.yml": COMMANDS },
  async run(env, recorder) {
    // The plugin registers its aliases 10 seconds after the proxy starts.
    const registered = await env.waitForCommand("go");
    const before = await env.serverOf("Alice");
    // The console types the alias: the child `send Alice game` moves the player.
    env.proxy.command("go Alice");
    const moved = await env.waitUntil(async () => (await env.serverOf("Alice", 500)) === "game", 15_000, 500);
    const after = await env.serverOf("Alice", 500);
    recorder.check(
      "OP-001:send",
      "`go Alice` runs `send Alice game`: Alice moves from lobby to game",
      registered && before === "lobby" && moved && after === "game",
      `registered=${registered} before=${String(before)} after=${String(after)}`,
      ["CB-001"],
    );

    const errors = env.proxy.errors();
    recorder.check("OP-001:errors", "No errors in the proxy log", errors.length === 0, errors.join("\n") || "none", ["CB-001"]);
  },
});
