# Game Test Guidelines

## Scope

These tests cover what VelocityCommandAliases promises to the people on a Velocity proxy: aliases defined in `commands.yml` run their child commands with the typed arguments, and the plugin can be reloaded. Pure parsing of `commands.yml` is not repeated here.

The operations are automated in [`e2e/`](e2e) (one scenario file per `OP`), on a real Velocity proxy with plain Paper backends and bot players, using [`paper-e2e`](https://github.com/okocraft/public-ops/tree/main/paper-e2e). Run them with `./gradlew build` and then `paper-e2e run` (the [README of `paper-e2e`](https://github.com/okocraft/public-ops/tree/main/paper-e2e) shows how to start it), or start the `E2E` workflow before a release.

Not covered, so a manual check: tab completion of alias arguments (the bots' completion requests get no answer from the proxy); the optional `$1` and `$1-` arguments; the 10-second registration delay and that aliases are registered once; skipping an alias whose child command does not exist (with a warning); and the "not loaded yet" answer of `reloadaliases` before the aliases are registered.

## Core Behaviors

### CB-001: An alias runs its child command with the typed arguments

**Description:** An alias in `commands.yml` runs each child command, replacing `$1`, `$$1` (required) and `$1-` with the typed arguments. A missing required argument is reported to the sender with `Missing required argument <n>` and nothing is run.

**Importance:** This is the plugin's purpose.

**Related code:** `src/main/java/net/okocraft/velocitycommandaliases/command/CommandAlias.java`

### CB-002: The child command runs with the permissions of the sender

**Description:** The child command is executed as the sender of the alias. A player who may not use a command cannot use it through an alias.

**Importance:** Aliases must not elevate permissions.

**Related code:** `CommandAlias#execute` (`executeImmediatelyAsync(sender, child)`).

### CB-003: `/reloadaliases` applies a changed `commands.yml`

**Description:** After editing `commands.yml`, `reloadaliases` (permission `velocitycommandaliases.reload`) reloads it: new aliases work, and the reply says so. Before the aliases are loaded the command answers that they are not loaded yet.

**Importance:** Without it, every change of an alias needs a proxy restart.

**Related code:** `command/ReloadAliases.java`, `Main#onEnable` / `Main#onDisable`.

### CB-004: Aliases are registered after a delay, once

**Description:** Aliases are registered 10 seconds after the proxy starts (so that they win over commands of other plugins), and an alias whose child command does not exist is skipped with a warning.

**Importance:** An operator who types an alias right after the start gets "This command does not exist"; this is the expected behavior and the tests have to wait for it.

**Related code:** `Main#onEnable`.

## Platform Dependency Points

### DP-001: Velocity's command manager

**Platform:** Velocity API.

**Usage:** `CommandManager#register`, `unregister`, `getAliases`, `executeImmediatelyAsync`, `SimpleCommand`.

**Affected behaviors:** CB-001, CB-002, CB-003, CB-004.

**Regression risks:** An alias is not registered, a child command is not found, a conflicting command of another plugin is not replaced.

### DP-002: Velocity's internal Brigadier dispatcher (reflection)

**Platform:** Velocity internals.

**Usage:** The plugin reads the private field `dispatcher` of the proxy's `CommandManager` by reflection (`Main#getDispatcherFromCommandManager`), in its constructor.

**Affected behaviors:** all (the plugin fails to load), CB-004 (conflicting commands).

**Regression risks:** A Velocity update renames or removes the field: the plugin does not load at all. This is the first thing a Velocity update can break, and `OP-000` (the plugin loads) is its check.

### DP-003: Proxy scheduler and plugin data directory

**Platform:** Velocity API.

**Usage:** `Scheduler#buildTask(...).delay(10s)`, `@DataDirectory`.

**Affected behaviors:** CB-003, CB-004.

## Viewpoints and Operations

### OP-000: The plugin loads

**Purpose:** DP-002 and the basic start-up: the plugin is loaded without errors and a player can join through the proxy.

**Verify:** The log has `Loaded plugin velocitycommandaliases` once, none of its lines is an error, and a bot that joins is on the first backend server.

**Covers:** DP-002, DP-001

### OP-001: An alias moves a player

**Purpose:** CB-001. **Setup:** two backends (`lobby`, `game`), `go: ["send $$1 game"]`, one bot on `lobby`.

**Operation:** Wait until `go` is registered, then run `go Alice` on the console.

**Verify:** The proxy reports Alice on `game`. **Control:** the run without the plugin does not have the command.

**Covers:** CB-001, DP-001

### OP-002: An alias does not elevate permissions

**Purpose:** CB-002. **Setup:** LuckPerms on the proxy. **Operation:** Alice (no permission for `send`) runs `go Alice`; then `velocity.command.send` is granted to everyone and Alice runs `go Alice` again.

**Verify:** Alice stays on `lobby` after her first try; after the grant the same alias moves her to `game` (the control: with the permission it works for a player, so the first result is the missing permission).

**Covers:** CB-002

### OP-003: A missing argument and a reload

**Purpose:** CB-001 (the message, and that nothing runs) and CB-003. **Setup:** `both` has two children, `send Alice game` and `send $$1 game`. **Operation:** run `both` without an argument; run `both Alice`; add the alias `there` (`send $$1 lobby`) to `commands.yml` and run `reloadaliases`; run `there Alice`.

**Verify:** `Missing required argument 1` and Alice is not moved by the child that needs no argument; `both Alice` moves her to `game` (the control); `there` does not exist before the reload; the reload reply says it succeeded, `go` is still registered and `there Alice` moves Alice to `lobby`.

**Covers:** CB-001, CB-003, DP-003

## Conditional Test Areas

### CT-001: Velocity internals

**Trigger:** A Velocity update (especially a major one, as to 4.x).

**Related dependency points:** DP-002, DP-001

**Possible regressions:** The plugin does not load (field `dispatcher` gone), aliases are not registered, or the conflict handling breaks.

**Recommended verification:** Run `OP-000` and `OP-001` against the new Velocity (the version comes from `gradle/libs.versions.toml`).
