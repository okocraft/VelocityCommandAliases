import { proxyScenario } from "@okocraft/paper-e2e";
import {
  ALIASES_FILE,
  GO_ALIAS,
  PROBE_MS,
  RELOAD_REGISTRATION_MS,
  WOULD_HAVE_MOVED_MS,
} from "./support.ts";

/** `both` has two children; the first needs no argument, so it would run (and move Alice) if the second one's missing argument did not stop everything. */
const WITH_BOTH_ALIAS = `${GO_ALIAS}  both:
  - send Alice game
  - send $$1 game
`;

const WITH_THERE_ALIAS = `${WITH_BOTH_ALIAS}  there:
  - send $$1 lobby
`;

/** The proxy answers a console command within this time. */
const REPLY_MS = 3_000;
const RELOAD_REPLY_MS = 5_000;

export default proxyScenario({
  id: "OP-003",
  title: "A missing argument stops the alias and reloadaliases applies a new alias",
  backends: ["lobby", "game"],
  bots: ["Alice"],
  files: { [ALIASES_FILE]: WITH_BOTH_ALIAS },
  async run(env, t) {
    await env.waitForCommand("both");

    await t.step("The console types `both` without its argument", async () => {
      const lines = await env.proxy.runUntil("both", /Missing required argument/, REPLY_MS);
      t.check({
        key: "missing",
        title: "`both` without its required $$1 says which argument is missing",
        observed: { lines },
        expect: {
          "the missing argument 1 is named": lines.some((line) =>
            line.includes("Missing required argument 1"),
          ),
        },
      });
      await t.checkAbsent({
        key: "nothing-ran",
        title: "The child that needs no argument did not run either: nobody moved",
        control: "both-works",
        window: {
          ms: WOULD_HAVE_MOVED_MS,
          reason: "`send Alice game` would have moved her by now",
        },
        observe: async () => ({ aliceOn: await env.serverOf("Alice", PROBE_MS) }),
        expect: ({ aliceOn }) => ({ "Alice stays on lobby": aliceOn === "lobby" }),
      });
    });

    await t.step("The console types `both Alice`", async () => {
      env.proxy.command("both Alice");
      const moved = await env.waitForServer("Alice", "game");
      t.check({
        key: "both-works",
        title: "With the argument, `both Alice` runs its children and Alice moves to game",
        observed: { aliceOnGame: moved },
        expect: { "Alice moved to game": moved },
      });
    });

    await t.step("The console adds the alias `there` to commands.yml", async () => {
      await t.checkAbsent({
        key: "not-before",
        title: "The alias `there` does not exist before the reload",
        control: "reload",
        window: { ms: PROBE_MS, reason: "a registered command is found within this time" },
        observe: async () => ({ existed: await env.waitForCommand("there", PROBE_MS) }),
        expect: ({ existed }) => ({ "`there` is not registered": !existed }),
      });
      env.proxy.writeFiles({ [ALIASES_FILE]: WITH_THERE_ALIAS });
      const reload = await env.proxy.runUntil(
        "reloadaliases",
        /reloaded|not loaded/,
        RELOAD_REPLY_MS,
      );
      const registered = await env.waitForCommand("there", RELOAD_REGISTRATION_MS);
      const keptGo = await env.waitForCommand("go", PROBE_MS);
      const keptBoth = await env.waitForCommand("both", PROBE_MS);
      const before = await env.serverOf("Alice");
      env.proxy.command("there Alice");
      const moved = await env.waitForServer("Alice", "lobby");
      t.check({
        key: "reload",
        title:
          "After editing commands.yml, reloadaliases registers the new alias, keeps the old ones, and it works",
        observed: { reload, registered, keptGo, keptBoth, before, aliceOnLobby: moved },
        expect: {
          "the reload was reported": reload.some((line) => line.includes("successfully reloaded")),
          "the new alias is registered": registered,
          "the old aliases are still registered": keptGo && keptBoth,
          "Alice was on game before": before === "game",
          "the new alias moves Alice back to lobby": moved,
        },
      });
    });
  },
});
