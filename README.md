[![FMP · First Motion Protocol. Keep your idea yours. Built with Blood by Frank Sharpe.](docs/assets/fmp-banner.jpg?v=51)](https://franksharpe008.github.io/FMP/)

# FMP · First Motion Protocol

[**Download ZIP**](https://github.com/Franksharpe008/FMP/raw/main/docs/downloads/FMP-0.8.0-rc.51.zip) · [**Install with Git**](#install) · [**ZIP setup**](#prefer-a-download) · [**Setup & undo**](START.md) · [**Verify the ZIP**](docs/downloads/SHA256.txt)

If FMP helps you, use **Star** at the top of this page to save the project for later.

**An open-source skill for AI agents, built with [Blood](https://github.com/anomalyco/blood).** It helps your agent explore different ideas, respect the parts you want to keep and check the work before handing it back.

[**Open AI Studio**](https://franksharpe008.github.io/FMP/#chat) · [**Run the Blood check**](https://franksharpe008.github.io/FMP/#blood) · [**Read the engine**](package/engine/main.blood)

### Blood development build `0.8.0-rc.52.dev.28`

After a worker finishes a job, FMP can propose the next unclaimed assignment. It checks each job’s own evidence and sends an unresolved failure to the coordinator while other workers continue. Blood accounts for **70.02% of whole-project source bytes**. Run `node launch.mjs --version` from this checkout to identify it. The [public download](https://github.com/Franksharpe008/FMP/releases/tag/v0.8.0-rc.51) stays at `0.8.0-rc.51`. [What changed and what passed](BLOOD.md#development-builds).

Start in [the page builder](website/page.blood) and follow a frame through [the opening waves](website/first_light.blood) and [the moving chip](website/instrument.blood). The same Blood engine powers [idea comparisons](package/engine/originality.blood), [record checks](package/engine/records.blood), [factory shifts](package/engine/shift.blood) and [workshop scheduling](package/engine/shop.blood). Try [a native command](package/engine/cli.blood) without Node.

Try [brainstorming in Blood](package/agent/brainstorm.blood). Give it a decision and a constraint. Compare three approaches, see what each would cost, and pick one check to run before committing. [See the 20 repositories we studied](STUDY.md).

[Build this branch](BUILD.md) · [See the measurements](BLOOD.md) · [Repeat the checks](tools/verify-blood.mjs)

The migration is in progress. The website and ZIP links above serve the stable release. JavaScript still connects the engine to the browser and runs much of the skill and CLI. The project also uses HTML, CSS, Python, shell scripts, an optional C helper and third-party runtimes.

[**Field tests**](BENCHMARKS.md) · The FMP development build finished first in 46 of 46 six-worker coordination trials against Superpowers’ helpers, with a median speed ratio of **1.65×**. See the separate guide tests for brainstorming, creative briefs, teamwork and verification, including every miss.

## I asked for three ideas. I got the same idea in three different outfits.

Then I’d finally get one I liked, ask for a small change and watch my agent rewrite the part I wanted to keep.

I make music. I think in scenes. Sometimes I know exactly how the first four seconds should feel and have no idea what happens in the fifth. **That fifth second is where I want help.**

So I built FMP. When my wife asked what I wanted to do for my birthday, I told her I wanted to launch it. She told me to get it off the shelf. Here it is.

— Frank Sharpe

## Keep the opening. Change the ending.

Bring a real question to [AI Studio](https://franksharpe008.github.io/FMP/#chat). Type or tap the mic. Press Send while speaking to finish and send in one tap. Tap the square to edit first, or Cancel to keep your earlier text. Ask a follow-up, copy the answer or turn it into a brief. [Try a few examples](https://franksharpe008.github.io/FMP/#ideas) for work, creative projects and everyday life.

Try [Explore an idea](https://franksharpe008.github.io/FMP/#angles). Say your idea once and press Send. FMP fills the form and shows three directions. Choose **Ask only** for follow-ups, or **Explore reply** to put an answer back into the tool.

In [Compare ideas](https://franksharpe008.github.io/FMP/#blood), tell FMP what to compare. **Build two ideas** drafts both versions, then Blood checks them. You can edit any field and run the check again. [Find a method](https://franksharpe008.github.io/FMP/#teach) and [Check two CSVs](https://franksharpe008.github.io/FMP/#batch) offer shuffled practice sets and help with your own examples. The CSV checker shares a summary with the assistant. Uploaded rows stay in the checker.

This is one live example of FMP with a small edge model running in your browser. The full skill works with your own agent and its tools, including handoffs and checks across sessions.

In the [draft editor](https://franksharpe008.github.io/FMP/#studio) you can work on a scene, a sound design or a small business experiment.

1. Choose a direction from FMP. The studio drafts three editable parts on your device.
2. Change a line yourself and lock it. Ask for a different ending. The locked line stays exactly as you left it.
3. Read the new take. Blood checks the unlocked parts for repeated wording. Copy the draft, save it as text or go back to the previous take.

On eligible connections, Quick (about 245 MB) and voice (about 36 MB) load in the background on first use. The mic only listens when you tap it. Your browser transcribes up to 45 seconds at a time on your device. Stop loading from the FMP chip or turn off auto-load in AI Studio. Detailed is optional and downloads about 745 MB. Reloading clears your chats and drafts. A small model can repeat itself or miss details. Check the result. [Explore an idea without a model](https://franksharpe008.github.io/FMP/#angles) at any time.

## Five seconds. One bakery. No moon, no clock, no loaf of bread.

That was the challenge I gave two agents for a bakery that only opens after midnight. Here’s one of the ideas that came back.

| Opening | Movement | Payoff |
| --- | --- | --- |
| One amber window fills the screen. | The camera pulls back. Upstairs lights go dark one by one. | In the last lit window, a hand flips the sign to **OPEN**. |

What I loved was how easy it was to direct the next take. I could keep the camera move, keep the rhythm and ask for a different ending.

Try this in a fresh chat with your agent after setup.

```text
Keep the amber window, the pullback and the lights going out one by one. Change only the last second. How can we tell the bakery just opened without a sign, a spoken word or a cut? Give me two different endings.
```

On a supported host, FMP can ask the agent what one movement communicates with the sound off, then prompt it to check the opening, transition and last frame. The agent creates the scene. You decide which take to keep.

## Built with Blood

**What if the second idea is the first one with different props?** [Compare two ideas right now](https://franksharpe008.github.io/FMP/#blood). Change a window to a doorway and run the check. Then change what makes the ending happen and run it again. No account, model or installation needed.

FMP compares the words you use to describe the idea, the sequence and the cause of the reveal. Its [Blood function](package/engine/main.blood#L113) flags a revision when two of those three match. It can miss paraphrases. You still get the final call.

The same engine can [stop an outdated handoff](package/engine/main.blood#L247) and [compare a proposed improvement against earlier results](package/engine/main.blood#L5). It compiles to WebAssembly, so you can run the included build without a Blood compiler.

[Blood source](package/engine/main.blood) · [Engine exports](package/engine/package.blood) · [Rebuild and test](BUILD.md) · [The Blood language](https://github.com/anomalyco/blood)

## Install

Use **[Node.js 20 or newer](https://nodejs.org/)**. The installer adds a local command, a shared skill and guidance for supported agents it detects in your account. [See what changes and how to undo it](START.md). You choose which integrations to trust.

### Copy one command

With Git installed, open a terminal where there’s room for a new `FMP` folder. Use macOS Terminal, a Linux shell or Windows Command Prompt.

```sh
git clone --depth 1 --branch v0.8.0-rc.51 https://github.com/Franksharpe008/FMP.git FMP && node FMP/install.mjs
```

### Prefer a download?

[Get the installer and source](https://github.com/Franksharpe008/FMP/raw/main/docs/downloads/FMP-0.8.0-rc.51.zip). Extract the ZIP. Open **Install.command** on Mac or **Install.cmd** on Windows, or run the following from inside the extracted folder. Git is optional on this path.

```sh
node install.mjs
```

<details>
<summary>Ask an agent to help you install it</summary>

Paste this into an agent that can read GitHub and use your terminal.

```text
Help me install Franksharpe008/FMP from GitHub at tag v0.8.0-rc.51. Read START.md, check Node.js and run node install.mjs --plan from a fresh checkout. Show me what would change in my account before installing. Keep my other skills and approval settings intact. After I approve, install it and run the included booking example. Tell me what actually worked.
```

</details>

### See it work

A shop raises its price to $95. Someone already booked at $80. Can your agent keep that promise? Run this from the same terminal after the one-line install. If you’re inside the extracted folder, use `node launch.mjs resolve examples/booking.json`.

```sh
node FMP/launch.mjs resolve FMP/examples/booking.json
```

Look for **95, 80, 80**. The new price sticks, the existing booking stays at $80 and the other region stays untouched. Change the proposed prices in [a copy of the example](examples/booking.json) to those amounts and run it again. Look for `agreed`.

### Connect your agent

Restart the app and start a new chat. The installer reports what it found. [Check whether FMP actually ran](package/skills/fmp/references/activation.md).

| What you use | How FMP gets there |
| --- | --- |
| OpenCode v2 or Antigravity | A plugin or hook can deliver guidance before the first answer on matching tasks. |
| Codex or Claude Code | Setup can add a prompt hook to a clean configuration. Existing custom settings take priority. |
| LM Studio and other local model hosts | A [read-only connection](package/skills/fmp/references/portable.md) can suggest a starting point. The host chooses when to call it. |
| Other agents | Open [the skill guide](package/skills/fmp/SKILL.md), use the command line or browse [the directory](package/skills/fmp/references/capabilities.md). |

## Bring your own work

| Your question | Try this |
| --- | --- |
| How could a song feel different if one sound disappeared? | [Explore a creative direction](https://franksharpe008.github.io/FMP/#lab) |
| Does my second idea actually change what happens? | [Compare ideas with Blood](https://franksharpe008.github.io/FMP/#blood) |
| Will this correction hold up on new examples? | [Find a method](https://franksharpe008.github.io/FMP/#teach) · [Evidence and reuse](package/skills/fmp/references/evidence.md) |
| Did every order come back exactly once? | [Check two CSVs](https://franksharpe008.github.io/FMP/#batch) · [Roll Call](package/skills/fmp/companions/roll-call/GUIDE.md) |
| Did a price change break a promise on an invoice? | [Scratch That](package/skills/fmp/companions/scratch-that/GUIDE.md) |
| Can the next agent pick up where I left off? | [Project continuity](package/skills/fmp/references/continuity.md) · [Handoffs](package/skills/fmp/references/exchange.md) |
| Can I repair a bug, plan a shift or split work across agents? | [Development](package/skills/fmp/references/development.md) · [Scheduling](package/skills/fmp/references/shift.md) · [Team checks](package/skills/fmp/references/team.md) |

## Help shape the next version

Bring one real task. **What did you ask your agent to keep, and did it keep it?** [Tell me what happened](https://github.com/Franksharpe008/FMP/issues/new) with a fictional example, [contribute a change](CONTRIBUTING.md) or [join the launch conversation](https://www.linkedin.com/feed/update/urn:li:activity:7544439380443222017/).

[0.8.0-rc.51](https://github.com/Franksharpe008/FMP/releases/tag/v0.8.0-rc.51) · Install and rollback tested on Mac and Linux. Windows launcher included, native test pending. Some optional tasks require Git, Python or an independent reviewer.

[Technical guide](package/README.md) · [All capabilities](package/skills/fmp/references/capabilities.md) · [MIT license](LICENSE) · [Credits](NOTICE) · [Third-party terms](THIRD-PARTY)

The optional studio uses [wllama](https://github.com/ngxson/wllama) for on-device inference. The [model license](docs/assets/model-license.txt) is separate from FMP’s MIT license. The installer contains no model weights.

Created by Frank Sharpe.
