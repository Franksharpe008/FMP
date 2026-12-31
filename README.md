# FMP · First Move Protocol

**Keep your idea yours, even when your AI takes a detour.**

I built FMP because I kept seeing two things. My agent would lose track of what mattered to me, and different ideas would come back looking almost the same. I wanted room to explore, a way to check the work, and a way to carry a correction into the next task. — Frank Sharpe

[**Try FMP in your browser**](https://franksharpe008.github.io/FMP/) · [**Download FMP for Mac, Linux and Windows**](https://github.com/Franksharpe008/FMP/raw/refs/heads/main/docs/downloads/FMP-0.8.0-rc.50.zip) · [Installation](START.md) · [All capabilities](package/skills/fmp/references/capabilities.md) · [Contribute](CONTRIBUTING.md)

### Take it for a spin

FMP is a local skill and command line tool for AI agents. The same download contains the installer and source, including the Blood engine. It needs [Node.js 20 or newer](https://nodejs.org/). No model or account is required for the local checks.

1. Extract the entire ZIP. Open the extracted folder.
2. On Mac use **Install.command**, on Windows **Install.cmd**, or run `node install.mjs` from that folder on any supported platform. To preview account-level changes first, run `node install.mjs --plan`. [Review the settings and rollback steps](START.md).
3. Restart your agent and allow only integrations you trust. If a host has no startup hooks it can still read the [skill](package/skills/fmp/SKILL.md) or call the command line tool.

### Check it before you install

From the extracted folder run `node launch.mjs --version`. Then try `node launch.mjs resolve examples/booking.json`. A business is raising prices from $80 to $95 in one region. One customer already has a confirmed price. The proposed update would overcharge them. FMP returns **95, 80, 80** and reports a correction. Change the proposal in [the example](examples/booking.json) to those amounts and run it again. The result changes to **agreed**. Your input file stays untouched.

### What could you do with it?

| When you need to… | Where to begin |
| --- | --- |
| Find a fresh angle on a song, scene or business idea | [Explore three directions](package/skills/fmp/references/originality.md) and compare how each one works. Your agent develops the ideas. |
| Keep a correction across tasks | [Check the evidence](package/skills/fmp/references/evidence.md) before reusing a lesson. |
| Catch a missing order or an exception on an invoice | [Roll Call](package/skills/fmp/companions/roll-call/GUIDE.md) and [Scratch That](package/skills/fmp/companions/scratch-that/GUIDE.md) |
| Resume a project with another agent | [Check the handoff](package/skills/fmp/references/exchange.md) against the latest revision. |
| Fix code or plan a busy shift | [Development](package/skills/fmp/references/development.md) · [Scheduling](package/skills/fmp/references/shift.md) |

FMP can suggest a direction without running a tool. A suggestion never grants permission. Automatic guidance depends on your host and the wording of the task. [Check what ran](package/skills/fmp/references/activation.md).

### Build, test and contribute

Release candidate **0.8.0-rc.50**. Windows includes a launcher and still needs a native installation test. Some optional features need Python, Git or a separate reviewer. [Full technical guide](package/README.md) · [Build Blood](BUILD.md) · [Report a problem](https://github.com/Franksharpe008/FMP/issues/new) · [Contribute](CONTRIBUTING.md)

Created by Frank Sharpe with AI assistance. [MIT license](LICENSE) · [Credits](NOTICE) · [Other notices](THIRD-PARTY)
