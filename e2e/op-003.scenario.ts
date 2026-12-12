import { proxyScenario } from "@okocraft/paper-e2e";
import { ALIASES_FILE, GO_ALIAS, movedTo } from "./support.ts";

const WITH_THERE_ALIAS = `${GO_ALIAS}  there:
  - send $$1 game
`;

export default proxyScenario({
  id: "OP-003",
  title: "A missing argument is reported and reloadaliases applies a new alias",
  backends: ["lobby", "game"],
  bots: ["Alice"],
  files: { [ALIASES_FILE]: GO_ALIAS },
  async run(env, t) {
    await env.waitForCommand("go");

    await t.step("The console types `go` without its argument", async () => {
      const lines = await env.proxy.runUntil("go", /Missing required argument/, 3000);
      const on = await env.serverOf("Alice", 500);
      t.check({
        key: "missing",
        title: "`go` without its required $$1 says which argument is missing and sends nobody",
        observed: { lines, aliceOn: on },
        expect: {
          "the missing argument 1 is named": lines.some((line) =>
            line.includes("Missing required argument 1"),
          ),
          "Alice stays on lobby": on === "lobby",
        },
      });
    });

    await t.step(
      "The console adds the alias `there` to commands.yml and runs reloadaliases",
      async () => {
        const existedBefore = await env.waitForCommand("there", 500);
        env.proxy.writeFiles({ [ALIASES_FILE]: WITH_THERE_ALIAS });
        const reload = await env.proxy.runUntil("reloadaliases", /reloaded|not loaded/, 5000);
        const registered = await env.waitForCommand("there", 10_000);
        env.proxy.command("there Alice");
        const moved = await movedTo(env, "Alice", "game");
        t.check({
          key: "reload",
          title: "After editing commands.yml, reloadaliases registers the new alias and it works",
          observed: { existedBefore, reload, registered, moved },
          expect: {
            "the alias did not exist before": !existedBefore,
            "the reload was reported": reload.some((line) =>
              line.includes("successfully reloaded"),
            ),
            "the new alias is registered": registered,
            "the new alias moves Alice": moved,
          },
        });
      },
    );
  },
});
