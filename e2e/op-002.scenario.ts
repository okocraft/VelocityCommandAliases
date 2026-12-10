import { defineProxyScenario, sleep } from "@okocraft/paper-e2e";

const COMMANDS = `aliases:
  go:
  - send $$1 game
`;

/** OP-002: the child command of an alias runs with the permissions of whoever typed the alias. */
export default defineProxyScenario({
  id: "OP-002",
  title: "An alias does not give a player the permissions of its child command",
  covers: ["CB-002"],
  backends: ["lobby", "game"],
  bots: ["Alice"],
  files: { "plugins/velocitycommandaliases/commands.yml": COMMANDS },
  async run(env, recorder) {
    await env.waitForCommand("go");
    const before = await env.serverOf("Alice");

    // Alice has no permission for `send`: typing the alias must not work around that.
    const handled = await env.execute("Alice", "go Alice");
    await sleep(3000);
    const afterPlayer = await env.serverOf("Alice", 500);
    recorder.check(
      "OP-002:no-elevation",
      "`go Alice` typed by Alice (who may not use `send`) does not move her",
      before === "lobby" && handled && afterPlayer === "lobby",
      `before=${String(before)} alias handled=${handled} after=${String(afterPlayer)}`,
      ["CB-002"],
    );

    // Control: the console may use `send`, through the same alias.
    env.proxy.command("go Alice");
    const moved = await env.waitUntil(async () => (await env.serverOf("Alice", 500)) === "game", 15_000, 500);
    recorder.check(
      "OP-002:control",
      "The same alias typed by the console moves her (the observation works)",
      moved,
      `on game=${moved}`,
      ["CB-002"],
    );
    const errors = env.proxy.errors();
    recorder.check("OP-002:errors", "No errors in the proxy log", errors.length === 0, errors.join("\n") || "none", ["CB-002"]);
  },
});
