import { proxyScenario } from "@okocraft/paper-e2e";
import { ALIASES_FILE, GO_ALIAS, movedTo } from "./support.ts";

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
      await t.pause(WOULD_HAVE_MOVED_MS, "the child command would have moved her by now");
      const after = await env.serverOf("Alice", 500);
      t.check({
        key: "no-elevation",
        title: "`go Alice` typed by Alice (who may not use `send`) does not move her",
        observed: { before, aliasHandled: handled, after },
        expect: {
          "Alice started on lobby": before === "lobby",
          "the alias was handled": handled,
          "Alice is still on lobby": after === "lobby",
        },
      });
    });

    await t.step("The console types the same alias", async () => {
      env.proxy.command("go Alice");
      const moved = await movedTo(env, "Alice", "game");
      t.check({
        key: "control",
        title: "The same alias typed by the console moves her (the observation works)",
        observed: { aliceOnGame: moved },
        expect: { "Alice moved to game": moved },
      });
    });
  },
});
