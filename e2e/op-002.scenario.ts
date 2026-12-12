import { proxyScenario } from "@okocraft/paper-e2e";
import {
  ALIASES_FILE,
  GO_ALIAS,
  GRANT_PROPAGATION_MS,
  PROBE_MS,
  WOULD_HAVE_MOVED_MS,
} from "./support.ts";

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
        control: "permitted",
        window: {
          ms: WOULD_HAVE_MOVED_MS,
          reason: "the child command would have moved her by now",
        },
        observe: async () => ({
          before,
          aliasHandled: handled,
          after: await env.serverOf("Alice", PROBE_MS),
        }),
        expect: (o) => ({
          "Alice started on lobby": o.before === "lobby",
          "the alias was handled": o.aliasHandled,
          "Alice is still on lobby": o.after === "lobby",
        }),
      });
    });

    await t.step("`send` is granted to everyone and Alice types the same alias", async () => {
      await env.grant("velocity.command.send");
      // The grant takes a moment to reach the proxy: type until she moves.
      const moved = await env.waitUntil(
        async () => {
          await env.execute("Alice", "go Alice");
          return (await env.serverOf("Alice", PROBE_MS)) === "game";
        },
        GRANT_PROPAGATION_MS,
        500,
      );
      t.check({
        key: "permitted",
        title: "With the permission, the same alias typed by Alice moves her (the control)",
        observed: { aliceOnGame: moved },
        expect: { "Alice moved to game": moved },
      });
    });
  },
});
