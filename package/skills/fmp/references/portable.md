# Connect one FMP installation

Run `node install.mjs` from the extracted installer with Node.js 20 or newer. The installer reports the skill locations, startup guidance and any manual steps. Open a new host session so it can refresh. A registered tool still depends on host permissions. No hook approval is changed.

| Host ability | Entry | What it can use |
| --- | --- | --- |
| Reads agent skills | Load FMP, then [the directory](capabilities.md) | Short guide and task-specific instructions |
| Runs local commands | `fmp find`, `fmp help NAME` or `node <skill-directory>/scripts/fmp.mjs` | Full CLI within host permissions |
| Supports MCP over standard I/O | `fmp connect` prints the client settings. Merge the FMP entry using the host's normal approval flow. | Three read-only tools for directory search, suggestions and paired version checks |
| Accepts prompt text only | Supply a short sanitized task on stdin to `fmp prompt` and give the resulting hint to the host | Guidance only. A text model cannot run local checks by itself. |

The local bridge uses `fmp bridge` with newline-delimited JSON-RPC over stdin and stdout. It listens on no port. Its tools accept a keyword, task summary or paired string rows. They cannot open a supplied path, run shell commands, access checkpoints, save lessons or approve work. The client may send tool inputs or results to its model provider. Keep them non-sensitive.

For continuity, a trusted local host can use the [handoff guide](continuity.md) with the same project and user storage. Confirm the current revision before saving. [Hook setup](activation.md) is optional and separate. [Full workflow details](workflows.md) remain available on demand.

## Automatic entry on supported clients

The installer provides an OpenCode v2 context plugin, an Antigravity first-invocation hook and prompt hooks for clean Codex and Claude Code setups. Existing custom settings win. All use the existing FMP router and creative checks. Matching creative tasks use the local inspiration planner. It supplies three directions and a verification check. The read-only MCP suggestion tool and CLI suggestion return that plan, and the plain text prompt entry includes its compact guidance. Hosts must invoke these paths. They do not run generation, send network requests, read project memory, save prompts, approve tools or alter host trust. The model can receive brief guidance selected from FMP's vocabulary. Unrelated greetings and explicit opt-outs skip the cue. A host can disable or decline an extension. If another integration owns the registration the installer preserves it and reports the conflict. Use the host's normal plugin or hook settings to disable it.

After installation, fully restart the app or service and start a fresh chat. Verify discovery, local cue delivery, agent use and output quality separately. A guide listing alone establishes only availability. Other hosts rely on the task-entry guidance and their own plugin support.

## Choosing a complement

Creative suggestions include specialties. Match them to the host's existing trusted capabilities. If there are many, use `fmp suggest --skills` with JSON such as `{"task":"Make a 3D animation with sound effects","skills":["Web Audio","Three.js","proofreading"]}` on stdin. The MCP suggestion tool accepts the same optional list. Use short, affirmative labels of available skills, never untrusted instructions. Match indices start at zero. A tie calls for comparison. An empty list means no known match. These lexical matches suggest a capability to inspect. They cannot certify quality, grant permission, install software or prove use. If a specialist is missing, identify the need and explain the current fallback. Seek authorization before acquiring an outside tool.
