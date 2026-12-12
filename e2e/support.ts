export const ALIASES_FILE = "plugins/velocitycommandaliases/commands.yml";

/** The alias most scenarios use: `go <player>` sends the player to `game`. */
export const GO_ALIAS = `aliases:
  go:
  - send $$1 game
`;
