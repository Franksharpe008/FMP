# First Motion Protocol (FMP)

**Created by Frank Sharpe · MIT · Version 0.8.0-rc.52.dev.28 · Blood development build**

## Choose a task

Use `fmp resume` for current work. Search with `fmp find invoice`, inspect a command with `fmp help status`, or pipe a short task to `fmp suggest` for read-only guidance. [Start here](skills/fmp/SKILL.md) · [Full workflow guide](skills/fmp/references/workflows.md).

FMP helps an AI agent carry a verified fix into the next matching task. It keeps a short project handoff, tests corrections and can switch to a better method after a miss. The checks run locally. Connecting your agent is optional.

## Start with your own work

- [Verify and route a queue with Blood](skills/fmp/references/readiness.md). Keep verified proposals, correct mismatched destinations and hold stale evidence.

- [Coordinate a coding team](skills/fmp/references/team.md). Assign independent tasks, capture separate reviews and verify the final branch. The optional host connector is exported to a new directory.

- [Generate or improve a multi-stage schedule](skills/fmp/references/shop.md). Recheck it against the current assignment before review.
- [Review your existing spreadsheet exports](skills/fmp/references/onboard.md). Keep the original headers. Check missing deliveries, obsolete versions, duplicate records and protected values.
- [Walk through a development change](skills/fmp/references/development.md). Run `fmp dev checkup` with Git installed. A local example reproduces a price error, fixes it, retests and shows what happens if a verified file changes.
- [Track a public dependency](skills/fmp/references/current.md). Choose the sources to watch. Compare an update with a working baseline on your own cases before deciding. Only explicit refreshes or opt-in entry checks contact public registries.

This is a release candidate. Node 20 or later is required. From an uninstalled package, replace `fmp` with `node skills/fmp/scripts/fmp.mjs`. No configuration or account access is needed for the local walkthrough. The guide catalog now uses locally authored FMP procedures. Legacy topic keys are aliases. See [isolated repair](skills/fmp/references/conduct.md) for the optional Python workflow.

## A verified schedule or a hold

[Check competing jobs and closures](skills/fmp/references/shift.md). Supply your own current constraints or run a bundled example. An agent can ask for a local plan if the model does not answer. A second process checks the receipt. No dispatch is authorized.

~~~sh
node skills/fmp/scripts/fmp.mjs shift < examples/shift/request.json
~~~

## Hand off a check

[Exchange a task and verify the result](skills/fmp/references/exchange.md) between independent agents. Start with a trusted reference. The receiver compares the receipt to its own current request before it uses the answer.

## One improvement cycle

[Everything RSI](skills/fmp/references/cycle.md) connects a creative brief, coverage audit, field repairs and measured comparisons. FMP uses Blood compiled to WebAssembly for core decisions. A host can carry a short checkpoint between sessions. The software can flag repeated ideas. People decide whether a design works.

~~~sh
node skills/fmp/scripts/fmp.mjs cycle < examples/resolve/cycle.json
node skills/fmp/scripts/fmp.mjs adapt examples/adapt/lookup.json
~~~

[Inspect code and compare approaches](skills/fmp/references/adapt.md) · [Roll Call](skills/fmp/companions/roll-call/GUIDE.md) · [Scratch That](skills/fmp/companions/scratch-that/GUIDE.md) · [Blender curve trial](examples/blender/curves.py) · [Orbit export trial](examples/forge/race.py)

The two bundled document tools retain their original MIT terms and use Python 3.10+. See the cycle guide for optional dependencies. The agent and human still decide what to create, which change to implement and when to stop.

## See it recover locally

Run `fmp checkup` after installation, or `node skills/fmp/scripts/fmp.mjs checkup` from source. The command catches a missed filename, checks a fresh task in a new process and confirms that a separate project keeps its own defaults. It also catches a stale run and an equal-count batch error. It uses temporary storage and makes no model calls.

## Check your own work

With Node.js 20 or newer, run the following commands from a source copy. The first checks four expected rows against four returns. A duplicate hides a missing job. A third row is stale, and a protected value changed. The first command reports all four issues and exits with status 2. The second checks a separate corrected file and exits with status 0.

```sh
node skills/fmp/scripts/fmp.mjs reconcile examples/field/expected.csv examples/field/returned.csv
node skills/fmp/scripts/fmp.mjs reconcile examples/field/expected.csv examples/field/corrected.csv
```

Replace the two paths with your own [expected and returned CSV files](skills/fmp/references/batches.md). The checker leaves both originals alone. To see how FMP learns a method, try [discovery from labeled examples](skills/fmp/references/discovery.md).

## Recheck revisions without losing exceptions

A running JavaScript application can [open a protected price review](skills/fmp/references/live.md). The [example](examples/live/prices.mjs) loads the local module, changes which IDs are protected, and audits the answer. The JSON Lines interface handles independent edits from other languages. Persistent learning is opt-in.

~~~sh
node examples/live/prices.mjs
~~~

## Run independent checks together

FMP includes a [read-only batch mode and strict gain check](skills/fmp/references/gains.md). Try these from the source directory with Node 20 or later.

~~~sh
node skills/fmp/scripts/fmp.mjs cycle --batch < examples/gains/batch.json
node skills/fmp/scripts/fmp.mjs gains < examples/gains/illustration.json
~~~

The second file illustrates the evidence format using made-up numbers. A measured win applies to the registered scope only. In a running host use the existing direct call by default.

## Keep the correct fields

Run `node skills/fmp/scripts/fmp.mjs resolve examples/resolve/review.json` from the repository root. In the [sample input](examples/resolve/review.json), the proposal misses a stale job and changes a protected price. The checker preserves the correct filenames and frame count and identifies which fields it repaired. [Use your own input](skills/fmp/references/resolve.md). Use direct local verification first when the rule is already explicit. This avoids asking a model to perform these calculations.

## Discover a method and test it on new work

Version 0.7.0 can infer a sequence of approved operations from labeled text lists. It looks for remaining ambiguities after a pass, checks new examples before reuse across profiles and can retire a failing method. An optional one-shot background worker runs locally. [Discovery, constraints and reproduction](skills/fmp/references/discovery.md) · [Example data](examples/discovery/labels.json) · [Timing experiment](examples/discovery/benchmark.mjs) · [Local model comparison](examples/discovery/models.mjs).

## Connect an agent and check its next move

[Host setup and task examples](skills/fmp/references/activation.md) cover the OpenCode adapter, Claude Code hooks and explicit handoff into Codex. The new `fmp ready` command checks prerequisites, blocked work and exclusive resources before returning the next batch. `fmp verify-pending` detects a wrong exact echo of the pending action and restores it only from the current revision. The [local queue experiment](examples/continuity/dispatch.mjs) runs fresh processes and separates model responses from software corrections. Host configuration and consent are required. Installing the package leaves the existing host settings intact.

## Resume work across agents

FMP keeps a private timestamped checkpoint with stale-write protection. Use `fmp resume` for the current project and `fmp checkpoint` with a short structured summary on standard input. Use `fmp recent` only to find an intended project. [Setup, record format and deletion](skills/fmp/references/continuity.md). Hosts must be connected to the same local store. Installing the package does not read chat history or activate background hooks.

## Try automatic recovery

With the CLI on your path, run these commands in the same directory. The optional practice command runs four synthetic local checks. No account is required.

```sh
printf '%s\n' '["part.csv","PART.CSV","other.txt"]' | fmp files
printf '%s\n' '["report.CsV","report.csv.bak"]' | fmp files
fmp practice
```

A fresh store first tries a literal match. The independent check rejects a missed uppercase suffix. The next process prioritizes the verified alternative and checks it again. A verified shortcut can change method order, never permissions. For the [optional three-session local test](examples/continuity/replay.mjs), start Ollama with Qwen3 4B available locally and run `node examples/continuity/replay.mjs` from the package root. This uses synthetic examples and a temporary store. The method chosen depends on the actual model output. Check the recorded attempts as well as the answer. A model that succeeds immediately has no correction to carry forward.

Use the same installed skill directory across compatible hosts, through each host's skill discovery directory or the shared CLI. Keep the same private store and project identity. The [continuity guide](skills/fmp/references/continuity.md) explains how to scope, verify and reset learned preferences. This version needs a connected host. It does not control unrelated apps, retrain a model or promise a speed multiplier.

## Faster revisions

Start with your own project, a successful case and a change. The [efficiency guide](skills/fmp/references/efficiency.md) explains how to keep unaffected work, test the changed parts and compare against the current method.  Everything runs locally. Plug the library into an existing workflow to reuse work. The CLI can plan and review evidence without running user code.

## Run locally

Use Node.js 20 or later. The package includes the Blood engine compiled to WebAssembly. The CLI has no npm runtime dependencies. Commands below use a POSIX shell. From a source copy, run the following.

```sh
npm test
node skills/fmp/scripts/fmp.mjs scan .
printf '%s\n' 'Check the final extension of files in this CSV import' |
  node skills/fmp/scripts/fmp.mjs start
```

A fresh installation has no active lessons. A null match means that FMP only supplies general checks and any file-type hints. To install from a local archive, start in a disposable directory containing the tarball. Use a stable installation location before configuring any hooks.

```sh
npm install --offline --ignore-scripts --no-audit --no-fund \
  ./franksharpe008-first-move-protocol-0.8.0-rc.52.dev.28.tgz
export PATH="$PWD/node_modules/.bin:$PATH"
fmp --help
```

To create that archive yourself, run `npm pack` in the source directory. Installation does not register hooks or contact model providers. Run `fmp demo` to replay synthetic cases in a temporary project. The demo uses deterministic functions and removes its temporary history.

## Review your own work

Run commands in the intended Git checkout. Outside a checkout, use the same directory for each step. Pick a short profile name and use it consistently. FMP reads the proposed profile from the evidence file. The environment selects which saved profile to recall, retire or revert.

1. Freeze the expected results and reserve an unseen case before making a change. Compare both versions on identical inputs, including a failure, a passing control and a boundary.
2. Save the observations as JSON using the [paired evidence format](skills/fmp/references/evidence.md). The following is a small *synthetic* file for testing the steps. Replace the example before making a claim about your own tool.
3. Check the grade and the exact lesson. Review can succeed as a command even if the grade is a rejection. Only adopt when the outputs, profile, scope and fresh case all check out.

```json
{
  "id": "csv-import",
  "profile": "default",
  "tags": ["csv", "files", "import"],
  "lesson": "For a CSV import, check the final extension without regard to case. Skip backups.",
  "cases": [
    {"id":"miss","input":["a.CSV"],"expected":1,"runs":[{"before":0,"after":1}]},
    {"id":"control","input":["b.csv"],"expected":1,"runs":[{"before":1,"after":1}]},
    {"id":"edge","input":["c.csv.tmp"],"expected":0,"runs":[{"before":0,"after":0}]}
  ],
  "fresh": {"id":"new","input":["d.csV","e.csv.bak"],"expected":1,"runs":[{"before":0,"after":1}]}
}
```

Save the file as `evidence.json`. For an isolated trial, set `FMP_HOME` to a new absolute directory outside your checkout.

```sh
export FMP_HOME="$(mktemp -d)"
export FMP_PROFILE=default
fmp review evidence.json
```

The receipt shows the lesson, profile, matched and corrected counts, losses, decision, eligibility and an approval code. The code is a short digest of the normalized JSON. It detects edits between review and adoption. It cannot authenticate a reviewer or independently establish that measurements are true. Replace `CODE` below with the reviewed value.

```sh
fmp adopt evidence.json CODE
printf '%s\n' 'Check CSV files before import' | fmp start
fmp list
fmp retire csv-import
printf '%s\n' 'Check CSV files before import' | fmp start
fmp revert csv-import
```

Expect a match, then no match after retirement. Reverting restores the previous state. To use your usual history again after an isolated trial, unset the temporary environment variables. Without the override, records live under `~/.fmp` in a directory keyed by the resolved Git root or working directory. A project retains up to 512 records including changes and retirements. Only the lesson, keywords, metadata, score summary and approval code go into history. Keep sensitive information out of the lesson itself.

## How a decision works

- **Quality first.** The Blood core compares exact JSON outcomes represented by integer IDs. A minimum of three distinct cases is required. Any lost passing result or unresolved candidate error disqualifies the change. One or more fixes can qualify even with slower timings. Report that cost.
- **Speed alone.** With unchanged correctness, use at least three pairs per case. At least 80% of all pairs must save 15% or more. A missing time or a candidate above twice the original duration blocks a speed win. Times are entered in milliseconds and rounded to microseconds. The core supports up to 100 seconds per measurement.
- **Fresh input.** The Node adapter separately checks a supplied `fresh` case. It can veto the result. It never adds to the scoring totals. If omitted, the CLI allows manual verification. Treat an unverified grade as preliminary.
- **Recall.** The Blood ranker requires at least two distinct matching terms and at least half the distinct tag concepts. Node normalizes case and simple English plurals. A project match takes priority over the optional library. The exact profile must match. The CLI does not infer the model, translate synonyms, train a model or generate optimization code.
- **Repository hints.** `fmp scan [directory]` inspects a bounded set of directory entries. It can suggest languages and signs of tests or benchmarks. Inspect the source and permissions separately before executing anything.

## Optional agent hooks

The [skill folder](skills/fmp/) can be copied intact to the host's skill directory. For automatic prompt and tool checks, inspect the actual command first. Use only one scope per host to avoid duplicate runs.

```sh
fmp config codex
fmp attach codex --project
# Undo from the same project and installation
fmp detach codex --project
```

Codex also supports `--user` for this installer. For Claude, use `fmp config claude` and `fmp attach claude --project`. Automatic file creation is limited to non-Windows systems. Attach refuses existing settings files. Merge only the desired entries manually if needed. Detach removes only an unchanged FMP configuration. Regenerate command paths when Node or FMP moves.

**Activation requires host review.** In Codex, review both commands in [the hook manager](https://learn.chatgpt.com/docs/hooks) with `/hooks`, then open a new session. Confirm that the host delivers both events. The host can skip untrusted or disabled hooks. Until activation, `fmp start` works directly. `UserPromptSubmit` reads the submitted prompt. `PreToolUse` checks the proposed tool and selected input fields. These handlers return advisory context only. They cannot grant permission or guarantee that a tool action will be stopped. Invalid hook requests produce empty output instead of blocking work.

## Optional Obsidian library

Use a private Markdown note per reviewed lesson. Insert the complete JSON output of `fmp review` between these markers, with no code fence inside the note. Require a successful fresh case before sharing across projects.

```text
<!-- FMP record -->
REPLACE WITH THE COMPLETE REVIEW OBJECT
<!-- end record -->
```

Calculate the SHA-256 digest of the entire saved UTF-8 note, including line endings. Use `shasum -a 256 lesson.md` on macOS or `sha256sum lesson.md` on Linux. Add one entry per approved file to an array in `$FMP_HOME/library.json` or `~/.fmp/library.json`.

```json
[{"file":"/absolute/path/to/lesson.md","digest":"REPLACE WITH 64 LOWERCASE HEX CHARACTERS"}]
```

Use `fmp library` to verify. The loader checks up to 24 pinned notes, each at most 64 KiB, with a 16 KiB index. It skips changed or missing notes. Review the note before updating its digest. Remove its index entry to disable it across projects. Retiring a project record alone leaves the shared note available. Anyone able to change both the index and a note can change that advice. Keep the index private and outside untrusted checkouts.

## Rebuild and attribution

The optional build needs Blood and a compatible WebAssembly linker. Development used Blood 0.0.30 and a wasm-ld wrapper around Zig 0.14.1. Set `BLOOD` and `BLOOD_WASM_LD` to the corresponding executables if needed. Run `npm run build` to check and test the Blood source and rebuild the packaged module, then `npm test` to check the adapter and recorded evidence.

See [LICENSE](LICENSE), [NOTICE](NOTICE) and [THIRD-PARTY](THIRD-PARTY). The optional renderers, model runtimes and weights have separate distribution terms and are outside this package.

## Originality and creative inspiration

For a creative brief, FMP suggests three ways into the work. The agent develops a subject-specific idea, translates a principle from another field, and tries reversing an assumption. Compare the resulting concepts with each other and with earlier work before deciding. Keep the user's constraints and established identity intact.

```sh
printf '%s\n' 'Create a silent animation about a duplicate order' | fmp inspire
printf '%s\n' 'Create a silent animation about a duplicate order' | fmp inspire 1
fmp originality examples/originality.json
```

Use your own brief and replace the example JSON with short descriptions of your work. The included example flags a checklist with changed color and compares three other approaches. The [guide](skills/fmp/references/originality.md) covers required brand elements, excerpt comparison and cases needing judgment. These commands work offline and store no submitted briefs. They cannot establish that an idea is unique worldwide. No prior work is pulled from accounts or vaults automatically.

On a matching request, `fmp start` and the prompt hook include a short creative check. The heuristic can miss a brief or misread its intent. Use `fmp inspire` explicitly to explore a direction. A hook requires the host's usual review. The new checks have their own tests. The recorded rendering comparisons predate this feature and measure no creative quality gain.

## Try a real revision

From the package directory, edit a copy of [the plan](examples/plan.json). Supply project, profile, environment revision, ordered dependencies and the content or a reliable content digest for each input. Every step defaults to requiring execution. Mark it pure only if its result is deterministic and free of effects. [The revised plan](examples/revision.json) changes a caption. The preview and approval need another pass. The frame calculation can be checked for reuse.

```sh
fmp plan examples/plan.json examples/revision.json
fmp route examples/routing/scope.json examples/routing/record.json
node examples/workflow.mjs
```

The planner runs no supplied code. The route command compares a current scope with recorded trials for one specific choice. Replace both files for your environment. The version should identify both implementations, the input class and the acceptance criteria. A record contains the matching project, version, environment and a [paired evidence trial](skills/fmp/references/evidence.md) with the same task ID and profile and a reserved fresh case. FMP selects the candidate only after speed and accuracy checks, with over 20 percent median savings on every case. A changed scope or missing evidence keeps the current path. Invalid evidence aborts the command. Treat any error as a reason to stay with the working method. Verify every new output.

### Connect an application

Import `createWorkflow` and `choosePath` from `@franksharpe008/first-move-protocol/workflow`. See [the executable benchmark](examples/workflow.mjs) for a complete integration with three domains and a tiny control. Make one workflow instance per session. Each call returns outputs by step ID, timing and whether each step was built or reused.

- Use the same plan shape with trusted, application-defined build and verify functions on each step. Build takes an input and dependencies keyed by ID. Verify takes a result, input and dependencies and must return true. Both may be asynchronous. Files never supply executable functions. Run steps in dependency order. Calls on one instance are sequential.
- Declare all dependencies. Change the version with implementation or validator changes. Changing a dependency invalidates descendants. The cache retains the last successful batch in memory. Reuse needs another verification and cost headroom. Use small, cloneable outputs. The optional immutable mode freezes plain JSON results, so callers must treat them as read-only. An exception stops the run. No external side effects are rolled back.
- Run expensive comparisons offline on representative cases. Choose a method once per workload. A tiny task can finish sooner than a selector or a CLI invocation. Use the direct path for those tasks. The benchmark prints both full-rebuild and hand-optimized comparisons with misses preserved. No training, network access or automatic adoption is involved.

## Compare creative work and iterate

```sh
fmp principles
fmp originality examples/originality.json examples/originality.json
fmp studio examples/studio.json
fmp studio examples/studio.json examples/studio-observations.json
fmp improve examples/rounds/1.json examples/rounds/2.json examples/rounds/3.json
```

Replace the second originality file with your next revision. Review one file or up to 24 in order. The studio example uses synthetic descriptions and reviewer observations. Results must correspond to the current attempt and artifact. No automatic originality score can replace inspection. The improvement example replays recorded Orbit timings. It tries clipped rendering, deliberately reverses that change as a losing control, then tests the direct path against the retained result. These are historical data. The three rounds are not independent new exports.


## Batch work and controlled refinement in 0.4

- `fmp scan-many DIR...` inspects up to 256 local directories in argument order. It groups the same bounded, filename-only scan in one process. Results can be partial. It does not execute any repository code.
- `fmp audit [FILE]` accepts a local JSON document or standard input. [The example](examples/audit.json) shows sanitized message features, repository names, checkouts and run metadata. The rows correspond to input positions. Only match failures to trusted history for the same repository, workflow and ref. Use one monotone order per workflow and include later results. Missing or ambiguous evidence stays unresolved. The input may be incomplete. Validate before acting. No account is accessed.
- `fmp restart examples/studio.json` returns a new attempt with fresh job identities. Repeating an old attempt ID cannot establish which physical run produced the observations. Use file revisions as well. Round comparison now checks the project, environment and evaluator when supplied.
- `fmp headroom examples/headroom.json` computes timing budgets from a fixed baseline. Supply firstGain from the first accepted round, currentMs from the retained path and optionally minimumMs for unavoidable measured work. A squared target is illustrative. Even a target within budget is unproven.
- Intent checks apply only to five specific lesson families in a verified local library. The rules look for compatible actions, objects and exclusions. They can misread unfamiliar wording. The project history keeps its normal tag ranking. Confirm the intent, constraints and profile in the actual task.

### Automatic trials for an application

Import `refine` from `@franksharpe008/first-move-protocol/refine`. See [the integration tests](test/pilot.test.mjs) for a minimal invocation. Provide a trusted baseline function, a strategy provider, three or more different cases plus a reserved case, and scope with project, profile, environment and evaluator. Each case has an input and a fixed, independently reviewed expected JSON value. Use deterministic, isolated functions without external effects. Never execute code proposed by input files or messages.

The host supplies a new named function after seeing the retained method and timing evidence. A wrong result, including on the reserved input, disqualifies a candidate. The runner uses at least three repetitions and reports the lowest ratio of original to retained medians across cases. It calculates the first accepted gain squared once. Above 10× it returns a question and stops. The host must present the question and await explicit approval. Repeated names, no more strategies, cancellation and time or round limits stop the loop. Budgets are checked between calls. The host must enforce individual operation timeouts. Results are in memory. Only the approved host can adopt or deploy changes.

Trial costs are part of totalMs. Candidate times include their own execution and comparison checks. They exclude the other strategies and building the test set. No speedup should be claimed for the entire discovery process based on a winning run. The runner verifies only the agreed outputs. Include independent assessments when creative judgment or reasoning is part of the goal.

## Run local checks and recover from an unsuccessful attempt

For an already paired set of job results, pipe a JSON array of four-string rows into `fmp check-runs`. Fields are requested run, requested version, returned run and returned version. This exact comparison preserves leading zeros and case. The result contains a boolean per pair in the same order. Validate ticket pairing and completeness separately.

```sh
printf '%s' '[["r1","04","r1","04"],["r2","04","r1","04"]]' | fmp check-runs
```

The expected flags are false and true. No model or network is involved.

A host can import `resolveTask` from the package's `./agent` export. Give it plain JSON input, a scope with project, profile, environment and evaluator, a list of trusted strategies and a separate verification function. A strategy gets fresh input and an attempt descriptor. Bind the event to the actual observed action and its input. Model text cannot attest to a tool call. Return a completed event and a JSON answer. The runner rejects mismatches, tries the next distinct method on failure, and stops at the first verified result. See [the offline tests](test/agent.test.mjs). Only supply side-effect-free or explicitly retryable work, with a host-enforced timeout on each call. The budget is checked around callbacks, and cancellation is cooperative. Host integration is required. No background service, provider calls or automatic learning are enabled by installing the package.

## Optional local development acceleration

The portable CLI works without compilation. In a **separate, trusted installation** on a Mac with a C compiler, pkg-config, Node headers and libgit2 1.8 or newer, run `sh engine/native/build.sh` from the installed package root. This creates a machine-specific reader beside the trusted CLI. No install script runs it. Reinstall in a fresh directory to start without it, or set `FMP_FORCE_GIT_CLI=1` to disable it. Exported team connectors exclude the compiled reader. Use the trusted installation’s CLI to start a development session.

Only routine intermediate checks may use the local repository reader. It opens a fresh repository handle per query, compares the initial and changed file inventories against Git, and still reads and hashes file contents. A mismatch rejects the operation and disables the shortcut for that process. Critical decisions, including baseline and final checks, branch approval, delivery and receipt verification use Git commands. The macOS controller may resolve the system Git launcher to its developer executable once. Never point the controller at untrusted projects or let a model choose commands, reviewer identities or the application installation.

The acceleration changes repository reads and leaves test execution, the Blood acceptance check, human approval and existing command restrictions in place. The choice between a supported local check, standard Git and a hold is deterministic. No remote model, private credentials or extra service is required. Scope and timings are documented in the private benchmark.

### Responsive development checks (release candidate)

The existing test-command list for `fmp dev session` still works. A trusted controller can instead supply a JSON object with three fields. Use `commands` for approved argument arrays, `readOnly` for an explicit subset safe to run together, and `parallel` for the number of workers from one through eight. Every executable must be absolute. Only use trusted tests in an isolated project. An allowlist is not a sandbox. Child processes inherit the user’s privileges. Tests must not edit files, depend on hidden shared resources or launch background jobs.

Send one JSON line with `args` equal to `["group","red"]`, `["group","green"]` or `["group","confirm"]`. Supply the current `revision` and 2–32 independent `jobs` inside `input`. Each job contains its assigned `id`, exact `argv`, and, for red only, the expected failure text in `signal`. Concurrent jobs must have disjoint ownership and resources and no dependency on each other. The command records individual evidence in a single revision. A failed green or confirmation requires investigation. Tests, approvals, final Git checks and handoffs remain distinct.

For live counts, a host can set `FMP_DEV_PROGRESS=1` and drain stderr alongside stdout. Progress counts are provisional, including the last count. Read the response on stdout for the recorded outcome. No count grants permission. A separate local controller can park an assignment at the current revision while checks run. Running children may finish before the group notices the change. The old group cannot replace the new revision. File and commit checks compare observations at boundaries, not an uninterrupted history of every transient edit.

The optional native reader is built in a trusted installation with `sh engine/native/build.sh`. It needs a local compiler, suitable Node headers, pkg-config and libgit2. The portable default uses Git. Set `FMP_FORCE_GIT_CLI=1` to disable the optional acceleration. The timed tests used the locally built reader.

### Experimental single-use Node reservations

On a trusted host, set `FMP_PRESTART_NODE=1` for one grouped development session to try the opt-in runtime scheduler. The default keeps normal launches. It accepts simple local CommonJS filenames with the current Node executable, no additional arguments, and no Node environment flags. Each reserved child starts with a trusted preload that waits for permission on its input pipe. The child runs at most one script, after the ordinary checks and exact command match. A failed reservation stops that group. Unclaimed processes close when the group or session ends. A short-lived reservation can expire after 90 seconds. The host should use this only for known short jobs that do not read stdin, inspect preload state or use external mutable resources. A new process isolates module globals. It is not a security boundary. Existing test, review, change detection, Git and handoff requirements apply. Reservation elapsed time includes the wait and may overlap other work.

### Local development experiment · concurrent verification

This preview adds an optional speed path for trusted hosts using a grouped development session. Enable FMP_PRESTART_NODE=1 and FMP_OVERLAP_CHECKS=1 together in the host. Only use explicit, reviewed commands and independent read-only checks in a disposable worktree. The controller can prepare fresh Node processes before their tests are due. Each process waits for the matching command and is consumed once. The baseline and final suite also have to pass their own worktree and revision checks. A file edit, changed commit or replaced journal can invalidate a pending result. Progress is provisional. This is cooperative local validation and does not sandbox untrusted code or authenticate a reviewer.

The optional native reader requires an explicit local build from trusted sources. The archive contains source only. Standard Git remains required for branch review and delivery. Set FMP_FORCE_GIT_CLI=1 for the standard Git reader. Unset both experiment flags to return to the regular controller. No daemon, external account or model is required for the scripted comparison.

### Optional grouped review

For short, independent tests in a trusted development session, enable FMP_FAST_GROUPS=1 alongside the two experimental flags above. The scheduler may prepare the next single-use process as a slot opens. A session can compare the complete contents and file modes of a small, flat worktree against its group snapshot. Unexpected layouts use the ordinary inventory. A matching filename alone never counts as an unchanged file. End the session and unset the three flags to return to the default path. The session does not grant release permission.

### Blood checks at delivery

For team development, the compiled Blood engine rechecks each task before accepting a signed-off branch, creating its handoff and verifying a receipt. It examines worker and reviewer labels, failing and passing checks, file identity, final confirmation and dependencies. A missing or conflicting fact stops the handoff. Old receipts retain their format. Git, approval and final verification checks still apply. Treat worker labels as data supplied by a trusted host. They cannot establish a person's identity. Passing a check never grants release permission.
