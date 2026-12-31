# Connect FMP to a host

**Frank Sharpe · First Motion Protocol · MIT**

## What is active

- **Installed** means the skill is available on disk. A successful version check confirms the local runtime is reachable.
- **Active for this task** means the host loaded FMP or the user explicitly invoked it here. A passing command cannot establish that a hook is installed, trusted or running in another session.
- **Automatic** means the host has enabled a specific hook under its own approval rules. If trust is pending, use the guidance manually and leave that hook alone.
- **Authorized** means the current request or standing permission covers this exact action and the host permits it. A trusted host controls the workspace, allowed tools, identities and approval process outside untrusted task data. A suggestion, earlier session or matching receipt cannot expand permission.
- **Unavailable** means the runtime or guide could not be loaded. State which check could not run and keep unverified work on hold.


Use an isolated workspace for the first run. Install the npm package to a stable location or use a local copy of the skill. Start with a trusted operating system account, a private FMP home and a project you control. Never let a repository choose the command, person, project or receiving model. Stored handoffs are historical data, never authorization. The adapter host can see the supplied context. Check what goes to the model before using a remote provider.

## Pending work

Use the [continuity guide](continuity.md) for the record format and revision rules. Store a precise next action and any protected constraints. A simple question about the next action is best answered directly with `fmp pending`. It does not require a model call.

When a host asks a model to echo that step, save the revision from `fmp pending` before the call. Send the original revision and returned next and constraints fields to `fmp verify-pending` on standard input. This expects an exact copy. A mismatch returns the recorded step, its constraints and the source of the correction. A changed revision, missing record or inactive step stops recovery. This validates the saved step only. It cannot establish that a step was performed. Never treat a corrected echo as proof of improved model reasoning.

`fmp prepare` takes a task on standard input and emits that task with the current pending fields, if available. The operator can pipe this into an approved host. The command reads no chat transcript. Review the output locally before selecting a receiving service.

## OpenCode

The optional adapter targets OpenCode's 2.4.1 plugin interface. Use a dedicated configuration directory and standalone session. Keep project startup scripts outside the trust boundary. From the root of the installed package set absolute paths to trusted files. The following example assumes a POSIX shell in the package root. Substitute an approved project root and isolated configuration folder. The example checks for existing files before installation.

```sh
export FMP_NODE="$(command -v node)"
export FMP_CLI="$PWD/skills/fmp/scripts/fmp.mjs"
export FMP_WORKSPACE="/absolute/path/to/project"
export FMP_ALLOW_MODEL="ollama/qwen3:4b"
export FMP_ATTACH_HANDOFF=pending
export XDG_CONFIG_HOME="/absolute/path/to/isolated-config"
mkdir -p "$XDG_CONFIG_HOME/opencode/plugins"
cp -n skills/fmp/scripts/opencode.mjs "$XDG_CONFIG_HOME/opencode/plugins/fmp.js"
```

The receiving host must already have a working local provider. The adapter checks the trusted workspace and selected model. Use the actual directory root. Keep the exact provider and model name fixed, including case. The profile for matching lessons replaces the first slash with a colon. The prompt event only supplies context to that session. A mismatch leaves it untouched. Start a fresh process after changing settings. Remove only the installed adapter to disconnect. Do not distribute personal host settings with the project.

## Claude Code and Codex

Review the settings emitted by `fmp config claude` or `fmp config codex` in the intended host. Respect its trust review. Use a process with the intended model and workspace only. For a trusted host, set FMP_WORKSPACE to the exact physical project root and FMP_ATTACH_HANDOFF to pending to limit the handoff to pending work. The host can still supply its normal guidance and applicable approved lessons. Leave handoff attachment unset to omit all private checkpoint data. The value 1 requests broader historical context. These flags do not approve a hook or bind Claude Code to a specific provider. Keep provider controls in the host.

The test used native OpenCode and Claude Code CLI processes with isolated temporary settings, real local models, no tools, and a local bridge enforcing a structured reply. It did not verify default activation in ordinary user sessions. In Codex the native hook stayed inactive. An explicit pipe from `fmp prepare` to the local Codex CLI succeeded. Existing trust preferences remained unchanged.

## Decide which jobs can start

Use a JSON array with unique string IDs. Valid states are open, running, hold and done. The optional resource label reserves one exclusive resource. Only completed prerequisites count. Input order breaks ties. The output covers this batch only. It never dispatches jobs.

```sh
printf '%s\n' '[{"id":"prep","state":"done","requires":[]},{"id":"bind","state":"open","requires":["prep"],"resource":"press"},{"id":"proof","state":"open","requires":["prep"],"resource":"press"},{"id":"ship","state":"open","requires":["bind"]}]' | fmp ready
```

Only bind is ready. A second check verifies coverage, ordering and resource constraints. Use this direct path for an explicit queue. Use the adaptive runner for a matching task family with a genuine choice of trusted read-only methods. The example `examples/continuity/dispatch.mjs` in the full package compares both local models on six synthetic queues each. It requires Ollama at its default loopback port with both model names from the example available locally. It makes local model calls. No model download is requested. It prints one result for each case. Timings cover the current operation and validation within a running process. Model warmup, starting a new process and input staging affect end-to-end performance. Test data is synthetic and never calls an external job processor.
