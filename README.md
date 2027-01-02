[![FMP · First Motion Protocol. Keep your idea yours. Built with Blood by Frank Sharpe.](docs/assets/fmp-banner.jpg?v=51)](https://franksharpe008.github.io/FMP/)

# FMP · First Motion Protocol

[**Download ZIP**](https://github.com/Franksharpe008/FMP/raw/main/docs/downloads/FMP-0.8.0-rc.51.zip) · [**Install with Git**](#install) · [**Codex plugin**](#codex-plugin) · [**ZIP setup**](#prefer-a-download) · [**Setup & undo**](START.md) · [**Verify the ZIP**](docs/downloads/SHA256.txt)

If FMP helps you, use **Star** at the top of this page to save the project for later.

**Catch errors before they ship.** FMP is an open-source skill by Frank Sharpe that helps AI agents divide work, check results and carry decisions into the next session. [Blood](https://github.com/anomalyco/blood) is the programming language behind FMP’s checking engine. The engine comes with FMP.

[AI Studio](https://franksharpe008.github.io/FMP/#chat) uses FMP’s Blood engine to guide each request. Ask about the sample delivery to get the actual check results. For open questions, an optional on-device model suggests ideas that still need your review.

[**Inspect all 46 trials**](https://franksharpe008.github.io/FMP/#timings) · [**Check an order file**](https://franksharpe008.github.io/FMP/#batch) · [**Plan a handoff**](https://franksharpe008.github.io/FMP/#planner) · [**Develop an idea**](https://franksharpe008.github.io/FMP/#ideas) · [**Work with Frank**](https://www.linkedin.com/in/therelentlessconnoisseur/)

Four orders went out. Four records came back. One order is missing and another appears twice. Run the sample check to find all four issues, then fix the sample and recheck. The browser tools work without installing FMP.

[**Coordination performance**](BENCHMARKS.md#six-workers-on-the-blood-work-board) · FMP’s development build finished first in **46 of 46 paired coordination trials** against Superpowers’ helpers, with a **1.65× median speed ratio**. Six workers on one Mac received the same edits in advance. Both sides returned matching results.

[**What changed after testing**](BENCHMARKS.md#workflow-replay) · With the guides alone, both tools missed all eight storyboard formats. [FMP dev.29](https://github.com/Franksharpe008/FMP/blob/57093dfa70230b3aa512dd6fb96848fdaa9ca7ee/BLOOD.md#development-build-29) now checks the parts before assembling the answer. On those same prompts it passed five on the first try and eight after corrections. See [all four categories](https://franksharpe008.github.io/FMP/#workflow), including the tie on business briefs. The download above is still rc.51.

## I asked for three ideas. I got the same idea in three different outfits.

Then I’d finally get one I liked, ask for a small change and watch my agent rewrite the part I wanted to keep.

I make music. I think in scenes. Sometimes I know exactly how the first four seconds should feel and have no idea what happens in the fifth. **That fifth second is where I want help.**

So I built FMP. When my wife asked what I wanted to do for my birthday, I told her I wanted to launch it. She told me to get it off the shelf. Here it is.

— Frank Sharpe

## Keep the opening. Change the ending.

Bring a real question to [AI Studio (experimental)](https://franksharpe008.github.io/FMP/#chat). Type or tap the mic. Press Send while speaking to finish and send in one tap. Tap the square to edit first, or Cancel to keep your earlier text. Ask a follow-up, copy the answer or turn it into a brief. [Try a few examples](https://franksharpe008.github.io/FMP/#ideas) for work, creative projects and everyday life.

Try [Explore an idea](https://franksharpe008.github.io/FMP/#angles). Say your idea once and press Send. FMP fills the form and shows three directions. Choose **Ask only** for follow-ups, or **Explore reply** to put an answer back into the tool.

In [Compare scenes](https://franksharpe008.github.io/FMP/#blood), tell FMP what to compare. **Build two ideas** drafts both versions, then Blood checks them. You can edit any field and run the check again. [Clean a list](https://franksharpe008.github.io/FMP/#teach) and [Compare CSVs](https://franksharpe008.github.io/FMP/#batch) offer shuffled practice sets and help with your own examples. The CSV checker shares a summary with the assistant. Uploaded rows stay in the checker.

This is one live example of FMP with a small edge model running in your browser. The full skill works with your own agent and its tools, including handoffs and checks across sessions.

In the [draft editor](https://franksharpe008.github.io/FMP/#studio) you can work on a scene, a sound design or a small business experiment.

1. Choose a direction from FMP. The studio drafts three editable parts on your device.
2. Change a line yourself and lock it. Ask for a different ending. The locked line stays exactly as you left it.
3. Read the new take. Blood checks the unlocked parts for repeated wording. Copy the draft, save it as text or go back to the previous take.

Quick (about 245 MB) and voice (about 36 MB) load when you use them unless you enable Auto-load in AI Studio. The mic only listens when you tap it. Your browser transcribes up to 45 seconds at a time on your device. Stop loading from the FMP chip or turn off auto-load in AI Studio. Detailed is optional and downloads about 745 MB. Reloading clears your chats and drafts. A small model can repeat itself or miss details. Check the result. [Explore an idea without a model](https://franksharpe008.github.io/FMP/#angles) at any time.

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

The same engine can [stop an outdated handoff](package/engine/main.blood#L243) and [compare a proposed improvement against earlier results](package/engine/main.blood#L5). It compiles to WebAssembly, so you can run the included build without a Blood compiler.

[Blood source](package/engine/main.blood) · [All 14 exported functions](package/engine/package.blood) · [Rebuild and test](BUILD.md) · [The Blood language](https://github.com/anomalyco/blood)

## Codex plugin

**Can two agents start together? Does the review still match the latest edit?** The community plugin checks those decisions inside Codex. It also catches price changes that break a promise to an existing customer.

Install from Frank Sharpe’s GitHub marketplace with a recent Codex CLI, Git and Node.js 20 or newer. This is an independent distribution. No OpenAI directory approval is implied.

```sh
codex plugin marketplace add Franksharpe008/FMP --ref main
codex plugin add first-motion-protocol@fmp-community
```

Start a fresh Codex session, choose **First Motion Protocol** and ask it to run the booking example. The proposed result charges everyone in the North region $95. FMP should keep the existing booking at $80 and report agreement when you check the corrected prices.

The plugin packages selected checks from the public **0.8.0-rc.51** release. The Blood engine verifies handoff evidence. JavaScript checks prices and plans eligible jobs. The plugin uses local execution and launches no workers. For cross-session history and other agent integrations, use the [full install](#install).

[Source and examples](plugins/first-motion-protocol/skills/fmp-handoff) · [Privacy](https://franksharpe008.github.io/FMP/codex-privacy.html) · [Discuss the booking test](https://github.com/openai/codex/discussions/72170)

<details>
<summary>Check the source or remove the plugin</summary>

From the main branch of this repository, run the [independent checks](tools/check-codex-plugin.mjs).

```sh
node tools/check-codex-plugin.mjs plugins/first-motion-protocol/skills/fmp-handoff/scripts/fmp.mjs
```

To uninstall the plugin and its marketplace, run these commands.

```sh
codex plugin remove first-motion-protocol@fmp-community
codex plugin marketplace remove fmp-community
```

</details>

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
| Will this correction hold up on new examples? | [Clean a list](https://franksharpe008.github.io/FMP/#teach) · [Evidence and reuse](package/skills/fmp/references/evidence.md) |
| Did every order come back exactly once? | [Compare CSVs](https://franksharpe008.github.io/FMP/#batch) · [Roll Call](package/skills/fmp/companions/roll-call/GUIDE.md) |
| Did a price change break a promise on an invoice? | [Scratch That](package/skills/fmp/companions/scratch-that/GUIDE.md) |
| Can the next agent pick up where I left off? | [Project continuity](package/skills/fmp/references/continuity.md) · [Handoffs](package/skills/fmp/references/exchange.md) |
| Can I repair a bug, plan a shift or split work across agents? | [Development](package/skills/fmp/references/development.md) · [Scheduling](package/skills/fmp/references/shift.md) · [Team checks](package/skills/fmp/references/team.md) |

## Help shape the next version

Bring one real task. **What did you ask your agent to keep, and did it keep it?** [Tell me what happened](https://github.com/Franksharpe008/FMP/issues/new) with a fictional example, [contribute a change](CONTRIBUTING.md) or join the launch conversation on [X](https://x.com/FrankSharpe008/status/2138795507992719634) or [LinkedIn](https://www.linkedin.com/feed/update/urn:li:activity:7544439380443222017/).

[0.8.0-rc.51](https://github.com/Franksharpe008/FMP/releases/tag/v0.8.0-rc.51) · Install and rollback tested on Mac and Linux. Windows launcher included, native test pending. Some optional tasks require Git, Python or an independent reviewer.

[Technical guide](package/README.md) · [All capabilities](package/skills/fmp/references/capabilities.md) · [MIT license](LICENSE) · [Credits](NOTICE) · [Third-party terms](THIRD-PARTY)

The optional studio uses [wllama](https://github.com/ngxson/wllama) for on-device inference. The [model license](docs/assets/model-license.txt) is separate from FMP’s MIT license. The installer contains no model weights.

Created by Frank Sharpe.
