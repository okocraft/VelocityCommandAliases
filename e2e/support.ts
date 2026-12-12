import type { ProxyEnv } from "@okocraft/paper-e2e";

export const ALIASES_FILE = "plugins/velocitycommandaliases/commands.yml";

/** The alias most scenarios use: `go <player>` sends the player to `game`. */
export const GO_ALIAS = `aliases:
  go:
  - send $$1 game
`;

/** How long the proxy gets to move a player after a `send`. */
const MOVE_TIMEOUT_MS = 15_000;

/** Waits until the player is on the backend; returns whether they got there in time. */
export async function movedTo(env: ProxyEnv, player: string, backend: string): Promise<boolean> {
  return await env.waitUntil(
    async () => (await env.serverOf(player, 500)) === backend,
    MOVE_TIMEOUT_MS,
    500,
  );
}
