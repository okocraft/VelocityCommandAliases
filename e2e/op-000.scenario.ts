import { proxyScenario } from "@okocraft/paper-e2e";

export default proxyScenario({
  id: "OP-000",
  title: "VelocityCommandAliases loads and a player can join",
  bots: ["Alice"],
  async run(env, t) {
    const loaded = env.proxy.lines.filter(
      (line) =>
        line.includes("Loaded plugin") && line.toLowerCase().includes("velocitycommandaliases"),
    );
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
  },
});
