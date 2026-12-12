export const ALIASES_FILE = "plugins/velocitycommandaliases/commands.yml";

/** The alias most scenarios use: `go <player>` sends the player to `game`. */
export const GO_ALIAS = `aliases:
  go:
  - send $$1 game
`;

/** A single status probe (where is the player, does the command exist) gives up after this long. */
export const PROBE_MS = 500;

/** A `send` that did work moves a player within this time; a "nothing moved" check waits this long. */
export const WOULD_HAVE_MOVED_MS = 3_000;

/** The plugin registers its aliases this long after the proxy starts (10 s), plus a margin. */
export const REGISTRATION_MS = 12_000;

/** A reload registers the aliases at once; this is the margin for the proxy to answer. */
export const RELOAD_REGISTRATION_MS = 3_000;

/** A permission granted through LuckPerms reaches the proxy within this time. */
export const GRANT_PROPAGATION_MS = 10_000;
