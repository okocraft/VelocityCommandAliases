import { proxyScenario } from "@okocraft/paper-e2e";

/** A failure of the plugin after its load line would be logged within this time. */
const LATE_ERROR_WINDOW_MS = 1_000;

export default proxyScenario({
  id: "OP-000",
  title: "VelocityCommandAliases loads and a player can join",
  bots: ["Alice"],
  async run(env, t) {
    const pluginLines = () =>
      env.proxy.lines.filter((line) => line.toLowerCase().includes("velocitycommandaliases"));
    const loaded = pluginLines().filter((line) => line.includes("Loaded plugin"));
    const server = await env.serverOf("Alice");
    t.check({
      key: "joined",
      title: "VelocityCommandAliases is loaded, and Alice joins through the proxy",
      observed: { loadLines: loaded, aliceOn: server },
      expect: {
        "the plugin was loaded once": loaded.length === 1,
        "Alice is on the first backend": server === "lobby",
      },
    });
    await t.checkAbsent({
      key: "no-error",
      title: "The plugin logs no error",
      control: "joined",
      window: { ms: LATE_ERROR_WINDOW_MS, reason: "an error of the plugin would be logged by now" },
      observe: () => ({ pluginLines: pluginLines() }),
      expect: ({ pluginLines: lines }) => ({
        "no line of the plugin is an error": lines.every((line) => !/\b(ERROR|FATAL)\b/.test(line)),
      }),
    });
  },
});
