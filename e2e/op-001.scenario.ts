import { proxyScenario } from "@okocraft/paper-e2e";
import { ALIASES_FILE, GO_ALIAS, PROBE_MS } from "./support.ts";

export default proxyScenario({
  id: "OP-001",
  title: "An alias runs its child command with the typed arguments",
  backends: ["lobby", "game"],
  bots: ["Alice"],
  files: { [ALIASES_FILE]: GO_ALIAS },
  async run(env, t) {
    // The plugin registers its aliases 10 seconds after the proxy starts.
    const registered = await env.waitForCommand("go");
    const before = await env.serverOf("Alice");

    await t.step("The console types the alias `go Alice`", async () => {
      env.proxy.command("go Alice");
      const moved = await env.waitForServer("Alice", "game");
      const after = await env.serverOf("Alice", PROBE_MS);
      t.check({
        key: "send",
        title: "`go Alice` runs `send Alice game`: Alice moves from lobby to game",
        observed: { registered, before, moved, after },
        expect: {
          "the alias is registered": registered,
          "Alice started on lobby": before === "lobby",
          "Alice ends up on game": moved && after === "game",
        },
      });
    });
  },
});
