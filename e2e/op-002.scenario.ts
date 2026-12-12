import { proxyScenario } from "@okocraft/paper-e2e";
import { ALIASES_FILE, GO_ALIAS } from "./support.ts";

/** How long a `send` that did work would take to move a player; the no-elevation check waits this long. */
const WOULD_HAVE_MOVED_MS = 3_000;

export default proxyScenario({
  id: "OP-002",
  title: "An alias does not give a player the permissions of its child command",
  backends: ["lobby", "game"],
  bots: ["Alice"],
  files: { [ALIASES_FILE]: GO_ALIAS },
  async run(env, t) {
    await env.waitForCommand("go");
    const before = await env.serverOf("Alice");

    await t.step("Alice, who may not use `send`, types the alias `go Alice`", async () => {
      const handled = await env.execute("Alice", "go Alice");
      await t.checkAbsent({
        key: "no-elevation",
        title: "`go Alice` typed by Alice (who may not use `send`) does not move her",
        control: "control",
        window: {
          ms: WOULD_HAVE_MOVED_MS,
          reason: "the child command would have moved her by now",
        },
        observe: async () => ({
          before,
          aliasHandled: handled,
          after: await env.serverOf("Alice", 500),
        }),
        expect: (o) => ({
          "Alice started on lobby": o.before === "lobby",
          "the alias was handled": o.aliasHandled,
          "Alice is still on lobby": o.after === "lobby",
        }),
      });
    });

    await t.step("The console types the same alias", async () => {
      env.proxy.command("go Alice");
      const moved = await env.waitForServer("Alice", "game");
      t.check({
        key: "control",
        title: "The same alias typed by the console moves her (the observation works)",
        observed: { aliceOnGame: moved },
        expect: { "Alice moved to game": moved },
      });
    });
  },
});
