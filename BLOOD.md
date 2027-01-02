# What runs in Blood

## Development builds

The next release candidate is in development. Each tested checkpoint gets a new development number. For a report, include the result of `node launch.mjs --version` and the commit from `git rev-parse HEAD`. The release ZIP has its own number.

| Development build | What changed | Evidence |
| --- | --- | --- |
| `0.8.0-rc.52.dev.29` | [Structured drafts](package/agent/forms.blood), [two-job plans](package/agent/decision_draft.blood) and [completion checks](package/agent/completion_screen.blood). | [Build notes](#development-build-29) · [Comparison record](https://github.com/Franksharpe008/FMP/blob/main/BENCHMARKS.md) |
| `0.8.0-rc.52.dev.28` | [Follow-up assignments](package/agent/next_assignment.blood), [worktree limits](package/engine/workspace_limits.blood) and [creative comparisons](package/engine/projections28_directions.blood). | Check each follow-up against its own proof. Compare command responses and creative revisions with earlier builds. |
| `0.8.0-rc.52.dev.27` | [Team observation](package/agent/observe_assignments.blood), [assignment ownership](package/agent/pace.blood) and [repository reads](package/engine/native/reader/reader.blood). | Check a local retry, an unresolved failure and a passing batch against both command paths. Compare the optional reader with its previous build. |
| `0.8.0-rc.52.dev.26` | [Startup](package/agent/startup.blood), [repair](package/agent/repair_navigation.blood) and [correction decisions](package/agent/corrections.blood). | Compare commands, edit refusals and document reports with earlier builds. |
| [`0.8.0-rc.52.dev.25`](https://github.com/Franksharpe008/FMP/tree/8c8862bda1d60e648087952ea09c5cdfaa810f4c) | [Test registration](package/test/contracts/registry.blood). | Check names and positions against build 24. |
| [`0.8.0-rc.52.dev.24`](https://github.com/Franksharpe008/FMP/tree/ad657a7afd453efaa54f5cb8d5764cd7b89789f4) | [Offline delivery](website/offline_blocks.blood). | Rechecks both modules against their original bytes. |
| [`0.8.0-rc.52.dev.23`](https://github.com/Franksharpe008/FMP/tree/c16a2fabd19c45d6b4f2fce5072080dccedf4f0f) | [Repair intake](package/agent/repair_conductor.blood) and [source ownership](package/agent/worker_graph.blood). | Checks review evidence and follows calls to the relevant definitions. |
| [`0.8.0-rc.52.dev.22`](https://github.com/Franksharpe008/FMP/tree/260a739a91495aeb787e70da5e634c21d8b7a471) | [Setup](package/agent/install_registry.blood) and [repair](package/agent/scratch_structural.blood). | Verifies client settings, review boundaries and repair decisions. |
| [`0.8.0-rc.52.dev.21`](https://github.com/Franksharpe008/FMP/tree/3ae5b75f2169cd71814c682db345d161e4deb2d8) | [Repair reviews](package/agent/conductor_flow.blood), [workspace checks](package/agent/workspace_checks.blood) and [Studio](website/editor/). | Checks what goes to a reviewer, where private records go and what stays locked in a draft. |
| [`0.8.0-rc.52.dev.20`](https://github.com/Franksharpe008/FMP/tree/50a0239cb4eb87badb612e32a94eb6b67fb93a7c) | [Record validation](package/engine/batch.blood) and [offline website](website/browser.blood). | Checks field limits, duplicate IDs, stale records and offline delivery. |
| [`0.8.0-rc.52.dev.19`](https://github.com/Franksharpe008/FMP/tree/e07c4961f87a1ace7af88ff31a71601b06022050) | [Assistant controls](website/guide.blood), [method checks](package/engine/methods.blood), [session checks](package/test/contracts/continuity_guards.blood) and [paired measurements](tools/verification/timing.blood). | Matched 2,586 method cases in each of two environments, 432 medians and all six measurement schedules. |
| [`0.8.0-rc.52.dev.18`](https://github.com/Franksharpe008/FMP/tree/72e70146165a323d80effe98511e35ba88b2972c) | [Repair sites](package/agent/repair_syntax.blood), [proposed changes](package/agent/repair_replacement.blood), [installer](package/agent/install_plan.blood) and [chat context](website/editor/worker.blood). | Tested interrupted installs, rollback, live chat, follow-up and drafting with the on-device model. |
| [`0.8.0-rc.52.dev.17`](https://github.com/Franksharpe008/FMP/tree/b40b8c358116dc2766f1af9267bf65d8c73afa1a) | [Trace evidence](package/agent/repair_trace.blood), [repair coordination](package/agent/repair_conductor.blood) and [review tests](package/test/contracts/appeal.blood). | Matched the previous build across 157 comparisons of source excerpts, trace locations and recurring calls. |
| [`0.8.0-rc.52.dev.16`](https://github.com/Franksharpe008/FMP/tree/e17be43233d8fa30aa8fef8cbdea85ce92d60b59) | [Draft decisions](website/editor/composition.blood) and [event names](website/editor/invitation.blood). | Checked locked lines, revisions and visitor-supplied details. |
| [`0.8.0-rc.52.dev.15`](https://github.com/Franksharpe008/FMP/tree/b0cbd09e8ee9ba7d7b1320c1684ff63551a94fcf) | [Dynamic methods](package/agent/repair_links.blood), [structural checks](package/agent/repair_structure.blood) and [independent observations](package/agent/repair_witness.blood). | Checked ambiguous owners, withheld answers and preservation of working cases. |
| [`0.8.0-rc.52.dev.14`](https://github.com/Franksharpe008/FMP/tree/7281626d8eb77286a5e683600654ce9b6104df7c) | [Repair file selection](package/agent/repair_rank.blood), [worker instructions](package/agent/repair_worker.blood) and [repair decisions](package/agent/repair_observation.blood). | Checked source ordering, review limits, failure reasons and recovery choices. |
| [`0.8.0-rc.52.dev.13`](https://github.com/Franksharpe008/FMP/tree/0fee0d1e154ea15726a4dd072c507e4611584836) | [Chip animation](website/chip.blood), [record guidance](website/record_help.blood), [workflow transitions](package/agent/development.blood) and [command input](package/agent/toolkit_input.blood). | Checked the order of protected changes, offline examples, command errors and workflow history. |
| [`0.8.0-rc.52.dev.12`](https://github.com/Franksharpe008/FMP/tree/b8c9f8dad3d3a82592af51bde765fb01c87f7409) | [Installer decisions](package/agent/installation.blood), [record handling](package/engine/batch.blood), [chat context](website/editor/assistant.blood) and [test inputs](tools/verification). | Compared CSV decisions and errors, assistant requests and historical test inputs with the prior implementations. |
| [`0.8.0-rc.52.dev.11`](https://github.com/Franksharpe008/FMP/tree/8f2c9b04a9d3ab97ec32b71ff3c810815bbeac98) | [Method selection](package/engine/methods.blood), [list help](website/list_help.blood) and [browser build](website/browser.blood). | Checked offline decisions against the prior build, including failure and correction. |
| [`0.8.0-rc.52.dev.10`](https://github.com/Franksharpe008/FMP/tree/e16ae1d8156164d1b35f49e7ab90c7781f53bcbd) | [Benchmark records](package/test/contracts/archive.blood), [prior work](package/test/contracts/continuity.blood) and [command tests](package/test/contracts/fmp.blood). | Reconstructed the recorded comparisons and checked that changing each set failed its original test. |
| [`0.8.0-rc.52.dev.9`](https://github.com/Franksharpe008/FMP/tree/5742aee1a4161df7b57e3ca01069d77713c0fc50) | [File-handling strategies](package/agent/toolkit_adaptive.blood), [task decisions](package/agent/toolkit_tasks.blood) and [team checks](package/test/contracts/teams.blood). | Ran real worker processes, interrupted checks and compared outcomes. |
| [`0.8.0-rc.52.dev.8`](https://github.com/Franksharpe008/FMP/tree/1ec7d23b4470ea03dd468c222a5c4afa61f8099e) | [Workflow steps](package/agent/prep_workflow.blood), [saved work](package/agent/toolkit_history.blood), [development checks](package/agent/conduct_checks.blood) and [independent tests](package/test/contracts). | Compared command output and checked that deliberate errors still fail. |
| [`0.8.0-rc.52.dev.7`](https://github.com/Franksharpe008/FMP/tree/e65783bd2734f5281435188640a8e1ef61732098) | [Editor](website/editor), [batch planning](package/agent/run_batch.blood), [evidence](package/agent/eval_priority.blood) and [saved methods](package/agent/setup_next_methods.blood). | Compared each change with the prior behavior. |
| [`0.8.0-rc.52.dev.6`](https://github.com/Franksharpe008/FMP/tree/a3af4d207e906fec202d35b80853206939587807) | [Lesson choices](package/agent/runtime_lessons.blood), [session checks](package/agent/session_controller.blood), [reserved examples](package/agent/evolution_pool.blood) and [report validation](package/examples/field/fixtures/replay.blood). | Reproduced the earlier report from all five saved record sets. |
| [`0.8.0-rc.52.dev.5`](https://github.com/Franksharpe008/FMP/tree/cc03b8a99675284514bcfbf475a76a1389077ddf) | [Editor and gallery](website/catalog.blood), [commands](package/agent/front_command.blood), [source selection](package/agent/check_focus.blood), [improvement](package/agent/progress_trials.blood) and [independent test cases](package/examples/field/fixtures/cases.blood). | Matched 4,528 command plans, 814 source selections and 1,250 improvement decisions in separate comparisons. |
| [`0.8.0-rc.52.dev.4`](https://github.com/Franksharpe008/FMP/tree/401a0da8e7143cff4bc47b547d4ceb30e999050a) | [Installation](package/agent/setup.blood), [saved work](package/agent/memory_port.blood), [team coordination](package/agent/worktree.blood) and [improvement decisions](package/agent/campaign.blood). | Matched 5,670 source review cases, 168 cross-session checks and 712 task evidence decisions in isolated comparisons. |
| [`0.8.0-rc.52.dev.3`](https://github.com/Franksharpe008/FMP/tree/8070e763503db69b2efc74d1402104364bc65584) | [Page components](website/page.blood), [workflow](package/agent/workflow.blood), [learned methods](package/agent/method_search.blood) and [evidence ranking](package/agent/retro.blood). | The new page matched all 834 elements of the previous layout, including attributes, copy and form values. |
| [`0.8.0-rc.52.dev.2`](https://github.com/Franksharpe008/FMP/tree/cb7cca62f14eb2335f7b5a4dd031280120942994) | [Version checks](package/agent/watch.blood) verify package names, schedule refreshes and match evidence to the selected version and registered plan. The host keeps network access, file operations and the final choice. | Matched the previous build on 2,030 address checks and 383 operations with 151 simulated lookups. |
| [`0.8.0-rc.52.dev.1`](https://github.com/Franksharpe008/FMP/tree/004903c56c56b26f08964cf7af376af16b1a1311) | Shared command, bridge and native version reporting. First numbered build after the [30% checkpoint](https://github.com/Franksharpe008/FMP/commit/4bfbbd3254ab0c91e66f2abbf5ad8ba5acbdf631). | 100 agent checks, 383 package checks and 31 startup checks passed. Of 296 command comparisons, 295 stayed identical and the version answer changed as intended. |

A clean install of release candidate 51 upgraded to the first development build and rolled back, then installed again. The command and bridge agreed on each version. A deliberately mismatched package number failed the build check. [Earlier timings and command results](BENCHMARKS.md) remain tied to the builds tested.

## Migration record

The native [page builder](website/page.blood) assembles the landing page from [typed components](website/html.blood). It pairs each tool button with its panel, generates both sets of fields in the comparison form, and binds the three chip controls to their instructions. The [animation module](website/first_light.blood) computes frame geometry and timing. The [browser adapter](website/canvas.js) draws it.

The [engine](package/engine/package.blood) compiles to WebAssembly. The website and CLI use the same build for the comparison of ideas and the indexed check of returned work. The host normalizes text, assigns exact word or record IDs and performs a second independent merge for records. The [native command](package/engine/cli.blood) handles run and version checks directly in Blood, including reading JSON and writing the receipt.

The [agent](package/agent/main.blood) runs the task router, capability search, brainstorming, skill matching, queue checks, team recommendation, evidence assessment and receiving policy. The local command and the host adapter call the same functions. A suggestion is advisory. It never launches a worker or approves the result. Read [the repository study](STUDY.md) for how we select methods.

The full command line, host integrations, installers, browser event handlers, styling and local model runtimes still have dependencies outside Blood. The stable download and live website are separate from this development branch.

## Whole-project measurement

The starting point at [1cdf100](https://github.com/Franksharpe008/FMP/tree/1cdf100) was 51,037 Blood bytes among 1,520,735 source bytes, or 3.36%. The first agent checkpoint measured 173,296 of 1,634,911 bytes, or 10.60%. The target is 100% Blood. The 90% mark is an intermediate checkpoint. Run the [source counter](package/agent/measure.blood) on the same revision as the software under test.

Every tracked path with a source suffix listed in the counter counts at its full Git blob size. That includes the tests, site, source templates, generated browser code and third-party sources. Installed packages outside the tree, compiled binaries, archives, documentation and data files are outside the source metric. The numerator counts only Blood source. Milestones use integer byte counts before rounding.

## Repeat the comparison

Follow [the build instructions](BUILD.md) first. From the root of a clone with the baseline commit available, run the following in a POSIX shell. The comparison imports and executes code from both checkouts. Use a trusted baseline. Omit the final binary argument to skip the native command checks.

```sh
work="$(mktemp -d)"
git worktree add --detach "$work/base" bd183ed97d0eef89baa0af9a204e2d83ee8b03fe
(cd package/engine && blood build firstmove.main --dev --opt 3 --lto off -o "$work/fmp-blood")
node tools/verify-blood.mjs "$work/base" "$work/fmp-blood"
(cd package/agent && blood build agent.main --dev --opt 3 --lto off -o "$work/fmp-agent")
git ls-tree -rlz HEAD | "$work/fmp-agent" measure
node tools/verify-agent.mjs "$work/base" "$work/fmp-agent"
git worktree remove "$work/base"
```

## One local run

Apple silicon, macOS, Node 24.21.0, Blood 0.0.30 and Zig 0.14.1. The [comparison script](tools/verify-blood.mjs) alternates run order, skips warm-up samples and reports medians. It compared 9,123 shift results, 1,200 workshop results, 2,419 idea comparisons, 1,001 batches and 46 command inputs, including expected errors. All matched the baseline on this run.

| Timed work | Baseline | Blood branch |
| --- | ---: | ---: |
| Six reference shift problems, repeated 20 times | 28.73 ms | 2.37 ms |
| 400 mixed shift problems | 3.48 ms | 1.65 ms |
| 400 workshop jobs | 27.76 ms | 21.88 ms |
| 150 fresh idea comparisons | 13.44 ms | 13.22 ms |
| 10,000 expected and 10,000 unrelated returned IDs | 23.08 ms | 22.09 ms |
| Start a process and check four run pairs | 49.64 ms | 3.81 ms |

The last row compares launching the full Node CLI with launching the dedicated native executable. The other rows exercise functions in a running Node process. Small timing differences may be noise. These numbers describe those workloads on one computer. They do not measure model speed or end-to-end agent performance.

The first CSV port took 25.41 ms against 22.61 ms on the mismatch case. Comparing sorted pairs directly removed the cost of serializing two complete reports while keeping both checks. Run the tests again before promoting changes.

## Agent checkpoint, January 1, 2027

The full application suite passed 383 checks. Blood passed 26 agent tests, 27 engine tests and six site tests. The [agent comparison](tools/verify-agent.mjs) matched the baseline directory on 505 queries, routing on 47 prompts, job selection on 800 queues and receiving decisions on 500 batches. Five new brainstorming cases matched between the executable and the host. These checks measure compatibility. They cannot tell us whether a person prefers a proposal.

One regression remains. Routing 47 short requests inside a running process rose from 0.24 ms to 1.00 ms per batch. Avoiding repeated text allocation and looking up individual entries cut the first port's 1.76 ms. This path still takes longer than the baseline.

The same 13,789 earlier comparisons passed again. The repeated reference factories took 32.76 vs 2.40 ms and the mixed shift cases took 3.91 vs 1.26 ms. Workshop jobs took 30.72 vs 25.17 ms, fresh creative comparisons 15.61 vs 15.60 ms, unrelated returned IDs 24.28 vs 23.37 ms and startup with four run pairs 55.69 vs 4.30 ms. These repeat measurements compare with the earlier FMP. See [Superpowers comparisons](BENCHMARKS.md) for the separate tests on matched tasks.

## Check what a visitor sees

Serve `docs` locally. Open each of the five tools on phone and desktop layouts. In Compare ideas, submit two descriptions with the same sequence and cause, change the second cause, and run it again. Pass the preferred result into the draft editor. In Check two CSVs, change one run label and one value, confirm two issues, then correct both and recheck. Test skip, replay, animation pause and resume, and reduced motion.

## Creative planner and field tests · January 1, 2027

The [Blood planner](package/agent/inspiration.blood) selects a field, constraints and creative checks. The agent and the hosted website use identical compiled planner bytes. Direct file previews retain the offline fallback. The test run compared 2,080 earlier plans, 255 practice selections and 144 browser results. All matched. A failed browser fetch and retry were also tested, alongside the 383 existing package checks.

The two whole-tree counters agree on **240,899 Blood bytes out of 1,694,892 (14.21%)** including tests, utilities, page templates, generated scripts and vendor source. The earlier checkpoint was 173,296 of 1,634,911 (10.60%). The new total includes the comparison runner, reporting and site checks. These are repository counts, not a runtime percentage or a performance measure. For repeated comparisons see [the full results and limitations](BENCHMARKS.md) and [the guide runner](benchmark).

## Team and factory scheduling · January 1, 2027

The [entry adapter](package/agent/entry.blood) now generates the automatic guidance for both host plugins. The [wave planner](package/agent/swarm.blood) checks shared reads, writes, prerequisite order, active work and handoff costs before proposing owners. See [all twelve structured examples](docs/downloads/team-plans.json) and [the plugin comparison](BENCHMARKS.md). A direct planner success and a model choosing to follow guidance are different measurements.

The native shop command and the embedded scheduler now share [plan generation](package/engine/production.blood), [revision, comparison and receipt checks](package/engine/change.blood). The compatibility run caught a failure when a prior receipt listed its fields in a different order. The corrected comparison preserves exact values and list order while accepting reordered object fields. All 700 results matched earlier plans, including 60 also run natively. Tests passed for 383 package cases, 43 agent cases, 30 engine cases, seven site cases and six comparison cases.

The inclusive source count at this checkpoint is 295,873 of 1,747,025 bytes (16.94%). This measures the project, including tests, page templates and the guide benchmark itself.

## Shift planning, record checks and measured gains · January 1, 2027

The [shift reader](package/engine/shift_request.blood) binds the input, proposal, revision and closures to a checked plan. The comparison covered 1,818 complete receipts, including 306 plans and 1,512 holds. Reordering fields preserved the result. Changing the revision invalidated the receipt. The earlier, separate search replay covered 9,123 inputs and budget combinations.

These local timings compare **FMP with FMP**. The baseline is the packaged command at [bd183ed](https://github.com/Franksharpe008/FMP/tree/bd183ed97d0eef89baa0af9a204e2d83ee8b03fe). Each sample starts six processes, each reading a single shift from standard input. We compared the full parsed answers on every run, rotated the three entry points, skipped the first round and took the median elapsed time of nine rounds. This includes process startup.

| Six requests | Earlier packaged | New packaged | Direct Blood | Earlier time divided by direct |
| --- | ---: | ---: | ---: | ---: |
| Reference shifts | 345.30 ms | 356.31 ms | 19.86 ms | 17.39× |
| Six generated shifts | 332.35 ms | 362.20 ms | 18.34 ms | 18.12× |

The regular packaged path still loads the host and independently rechecks the exchange. It took **3.2% and 9.0% longer** on these batches. The direct command starts the compiled program and checks the plan and receipt there. The gap includes startup and different verification paths. These are local development measurements for this change, before adding the extra assessment and record commands. They do not predict agent completion time.

The first mixed in-memory search replay regressed to 0.95× when every call serialized the full request. Passing existing arrays directly to the same Blood search restored the in-memory path. A rerun measured 7.55× on 400 mixed cases and 15.12× on the six reference tasks repeated 20 times. Keep these figures separate from the command timings.

The [CSV scanner](package/engine/csv.blood) preserves quoted line breaks and exact identifiers for the site and package. The [native record reader](package/engine/reconcile.blood) checks the index against a separate ordered merge. A replay used 128 paired files up to 10,000 records, the same records as structured input and three failures. The scanner matched the prior reader on 6,000 generated edge cases. The [gains checker](package/engine/gains.blood) matched the previous reports on 240 replays and a test with 8,192 missing observations.

At the 20% checkpoint, the [two-job reader](package/agent/team_read.blood) checks dependencies, shared edits and the time needed to coordinate. The [outline reader](package/agent/structure.blood) counts explicit sections without putting private text in a startup instruction. Run `fmp team check` with a description on standard input to inspect the advice before inference. Across 1,456 two-job estimates the minutes saved matched an independent calculation. The agent can still ignore correct advice.

The first published checkpoint above 20% was 367,923 / 1,823,200 bytes (20.18%). The [direction comparison](package/engine/directions.blood) now handles repeated phrases, locked sections, evidence of fit and which earlier descriptions can be compared again. The [studio](package/engine/studio.blood) binds each check to one revision, separates missing and failed evidence, and reports whether a draft is ready for a human to judge.

Use `fmp originality` with the original brief file and `fmp studio` with the plan and observations. Both still accept the same examples and normalize user text on the host. The lower-level `compare-directions` command consumes a normalized CreativeSlate with an empty previous array. The browser uses the compact draft comparison for a single pair, without loading a receipt processor. The low-level `studio-receipt` command expects an adapter-prepared StudioReview, including the canonical scope, directions and supplied originality screen. It evaluates the supplied observations and does not independently establish that the checks ran. A complete receipt still requires human review.

We matched 1,000 comparisons against the earlier build, including modified descriptions, reordered inputs and repeated phrases. All 72 browser combinations of prior work, similarity and locks agreed. The studio agreed on 400 valid and 140 invalid inputs. These are compatibility checks. The model comparison below includes a regression on when to split work.

That checkpoint measured **404,181 / 1,855,438 bytes (21.78% Blood)**. See the separate [Superpowers comparison](BENCHMARKS.md) for matched workflow tests.

The [work board](package/agent/board.blood) calculates readiness, ownership, prerequisites and which tasks lose their evidence on reopening. We compared 2,000 generated boards with the earlier readiness rules and a separate dependency traversal. The [reply check](package/agent/reply.blood) accepts proposed team decisions and creative drafts without granting permission. Use `fmp team check --reply` and `fmp inspire --check` with a request and reply on standard input as JSON.

This checkpoint measured **432,720 / 1,884,900 bytes (22.96% Blood)**. All 383 package checks, 58 agent checks and 11 site checks passed. Six-worker timing and the saved reply review are [separate experiments](BENCHMARKS.md).

The [plan reader](package/agent/workplan.blood) checks alternatives, goal, acceptance criteria and ownership of files before a project starts. The [checkpoint rules](package/agent/checkpoint.blood) apply the review order, test requirements and shared-resource constraints. The host observes actual files, runs the permitted commands, verifies identity and binds the journal to each revision. A new unplanned file once prompted another confirmation before the change was reported. The host now reports the unplanned change first. The existing test caught the problem and passed unchanged.

The [competition](package/agent/competition.blood) and [learning](package/agent/learning.blood) routines preserve first-pass results through retries and reject an upgrade that loses a previous success. Across 240 synthetic histories, the old and new decisions agreed on 4,294 checks. All 383 package checks and 12 site checks passed. After clarifying the finish condition, all 69 agent checks passed. The [source counter](package/agent/measure.blood) now reports remaining bytes, keeps the 90% milestone and requires full coverage for completion. A rounded percentage cannot satisfy the check.

Earlier development checkpoint · **480,205 / 1,924,092 bytes (24.96% Blood)**. The remaining 1,443,887 bytes are included in the total. Functional parity and human review of the implementation are separate requirements.

## Project inspection · January 1, 2027

The native agent now supports `scan` and `scan-many`. From a trusted checkout, build the agent as above. Try `"$work/fmp-agent" scan package/agent` or `"$work/fmp-agent" scan-many package/agent package/engine website package/test benchmark`. Both paths inspect names and entry types without opening source files. The native command takes the real directory path. It rejects a link at the root, skips nested links and marks incomplete coverage as partial. The portable command retains its existing root resolution. A capped scan can visit a different subset when operating systems list entries in a different order. The native filesystem may read a whole directory before enforcing the entry limit.

The [classification rules](package/agent/navigator.blood) and [native walk](package/agent/scan.blood) passed 84 parity cases on readable directories. Five invalid invocations were rejected. The portable host now supplies filesystem events to Blood. Across 30 warmed timings on a small nested fixture the upper middle sample was 0.37 ms before and 0.42 ms after. [Fresh process measurements](BENCHMARKS.md#finding-the-right-first-check-in-a-project) include both that adapter and the native path.

## Blood checkpoint 30 · Command handling and lesson selection

The command port reached **613,863 Blood bytes out of 2,035,613 source bytes (30.16%)**. The project still contains 1,421,750 bytes to migrate. That is 18,562 fewer than the [previous build](https://github.com/Franksharpe008/FMP/tree/391290ff85d01fef7351d78f412f5045ce64b8bb). This measurement is for the command checkpoint, before later edits to the results page. Check the exact tree with the command above.

[One parser](package/agent/command.blood) now selects the operation, input, stream mode and review policy. The [native command](package/agent/terminal.blood) and the portable host use the same [guidance](package/agent/guidance.blood). The [lesson matcher](package/agent/intent.blood) checks whether a saved lesson about a specific operation applies. For example, exporting an unchanged silent clip can use an earlier shortcut. A request for narration or a new logo rules it out. The host still checks profile and eligibility and handles access to local files.

Try the [fixed-price example](BUILD.md#run-a-portable-command-directly-in-blood). Earlier FMP could treat keeping a price as a ban on exploring service ideas. It could also miss a discount written with a percent sign. The revised planner can suggest three approaches at the current price and flag a draft that gives a discount. A narrow editing request still limits what may change.

Checks on one Mac included 99 Blood agent tests, 383 package tests, 31 startup tests, 296 comparisons with the previous command and 2,340 comparisons of lesson selection. Native and portable results agreed for 195 calls. Ten invalid or unsupported native requests were rejected. The comparison page blocked empty input, flagged a repeated idea and accepted a correction at four screen widths. These checks overlap. Each count describes a separate pass.

### Page and agent workflow checkpoint

Version `0.8.0-rc.52.dev.3` contains **716,361 / 2,092,657 source bytes in Blood (34.23%)**. The same whole-tree count includes the generated page, browser libraries, bindings and tests. The remaining 1,376,296 bytes fell by 45,125 from development build 2. This includes removing the old template and the website installer controls. The rest of the increase comes from the new implementation and its tests. This percentage describes source size only.

- The [page builder](website/page.blood) shares one tool list between the sidebar, tabs and panels. The site keeps drafts open when visitors go to GitHub to get FMP. The layout retained all 834 elements from the updated page, with the same attributes, labels and default values. Five viewport sizes passed the link checks. The generated page still counts in full.
- Blood now decides which evidence to rank, whether a learned method survives new examples and which development step can run. Hosts still own file access and external actions. For an investigation, the ranker receives the approved inventory and returns indices and ranges.
- The integrated build passed 384 package tests, 113 agent tests, 19 site tests and 31 startup checks. All 296 command comparisons agreed with development build 2 after accounting for the version change. Upgrading from release candidate 51, rolling back and reinstalling preserved custom settings.
- Timing varied. In separate component trials against development build 2, five alternating evidence-ranking runs per workload gave medians of 197.71 to 132.50 ms for a dense file and 77.39 to 99.31 ms for a sparse file with a late match. Small-file and typical cases also took longer. Learning tests added about 2–3 ms per fresh process. These local comparisons describe the component trials only. [Earlier measurements and the separate Superpowers comparisons](BENCHMARKS.md) remain available.

### Setup and handoff checkpoint

Version `0.8.0-rc.52.dev.4` contains **772,921 / 2,139,899 source bytes in Blood (36.12%)**. The remaining 1,366,978 source bytes fell by 9,318 from development build 3. This count still includes generated pages, browser libraries, bindings and tests.

- The [setup checks](package/agent/setup.blood) classify existing instructions before an update. In four test accounts the plan, install, repeat install and rollback matched the previous behavior across 12 host files each. Custom settings and malformed input were included. Live file access and host approval stay with the host.
- [History](package/agent/memory_port.blood) handles resume and handoff decisions. The isolated comparison matched 5,670 source cases and 168 session and delivery checks. In a sample of 20 alternating cold pairs per command, pending work, adaptation and file checks took a median 2.30, 0.61 and 1.36 ms longer respectively. The comparison used development build 2. These measurements include startup.
- [Worktree checks](package/agent/worktree.blood) matched 2,560 read plans and 712 evidence decisions. The [repair logic](package/agent/campaign_repair.blood) matched 3,826 repair and trace cases, including character positions and size limits. Six improvement rounds produced the same 42 successful results, 38 errors and journal bytes.
- The integrated build passed 126 agent tests, 384 package tests and 31 startup checks. All 296 command comparisons matched development build 3 except for the intentional version update. An isolated upgrade from release candidate 51, rollback, and reinstall preserved the version across the command and bridge. All five tested page widths kept the GitHub path working and retained drafts.

These are compatibility results for FMP. Earlier head-to-head tests and their limitations remain in [the benchmark notes](BENCHMARKS.md).

### Studio and command checkpoint

Development build 5 contains **872,153 / 2,227,614 source bytes in Blood (39.15%)**. The whole-tree count includes the new generated catalog inside the page. Across the site the four client files shrank by 27,265 bytes while the page gained 29,795. The project as a whole has 1,355,461 source bytes left to convert, down 11,517 from development build 4.

- The site builds its [catalog](website/catalog.blood) from one set of stories, formats and assistant topics. A missing destination or broken starter stops the build. Direct-file comparisons matched 171 variations, 15 starter renders, six scenes, eight formats, nine topics and 34 sets of hints. Some local test server connections dropped on an initial pass. With all assets served, both interactive flows passed at five widths.
- [Command and bridge](package/agent/front_bridge.blood) comparisons matched 4,528 plans, 120 paired invocations, 175 messages and 58 host bindings. [Project focus](package/agent/check_focus.blood) matched 814 cases. [Progress checks](package/agent/progress_cycle.blood) matched 1,250 comparisons, including the ordered decisions and measured limits.
- In isolated tests against development build 3, the median time to rank ten scripts totaling 72,258 bytes went from 2.484 to 0.928 ms. The separate cold command sample went from 70.88 to 71.59 ms over ten alternating runs per version. These measure different operations. A second process added about 45 ms to a separate selection experiment and was left out.
- The [test data generator](package/examples/field/fixtures) is separate from the agent and the two record checkers. All 2,727 example draws and 505 stress batches matched the earlier generator. One further stress round checked 9,892 records with 4,864 expected findings.
- This build passed 384 package tests, 132 agent tests, 21 website tests, three generator tests and 31 startup checks. The 296 command comparisons agreed with development build 4 after accounting for the version answer. Upgrade, rollback and reinstall preserved the reported version and settings.

### Forty percent checkpoint

Development build 6 contains **937,949 / 2,278,417 source bytes in Blood (41.17%)**. The unchanged whole-tree measure leaves 1,340,468 bytes to replace. The previous build had 1,355,461. Of the 14,993 bytes retired, 4,466 came from retrieval and lesson selection, 2,472 from the session and team workflow, 4,217 from project and trial checks, and 3,838 from scoring saved results. Blood source grew by 65,796 bytes including tests.

- [Retrieval](package/agent/runtime_search.blood) matched 7,725 comparisons. On an isolated build, four checks over 64 lesson cards took 105 µs together versus 456 µs previously. Several short paths slowed down. The median of ten cold starts was 65.73 ms versus 64.18 ms for start, 57.96 versus 55.18 for review and 60.95 versus 58.03 for onboarding. These are local measurements against the earlier implementation.
- [Session and handoff decisions](package/agent/session_controller.blood) matched 727 cases. [Changes and reservations](package/agent/evolution_changes.blood) matched 880 comparisons including 706 expected rejections and 90 unchanged journal snapshots. The rule checks also agreed on 7,000 randomized inputs.
- [Report replay](package/examples/field/fixtures/replay.blood) reproduced the earlier report byte for byte from 208 saved records across five sets. It rejected 71 deliberately altered inputs. The check validates the observations available in each record. It cannot reconstruct missing raw answers or prove that an experiment happened.
- The integrated build passed 384 package tests, 145 agent tests, 31 startup checks, 21 website tests and seven generator and replay tests. All 296 command comparisons matched except for the expected development version. The installer upgraded a disposable home, restored release candidate 51 and reinstalled the development build. Four paths to GitHub and draft retention passed at five screen widths.

These checks measure compatibility and local cost. See the [comparison history](BENCHMARKS.md) for the separate Superpowers trials.

### Studio editor and project checks

Development build 7 contains **1,007,536 / 2,335,362 source bytes in Blood (43.14%)**. The remaining 1,327,826 bytes are down 12,642 from build 6. This includes 2,721 bytes retired from the Studio worker, 1,854 from live and team handling, 6,582 from evidence and version checks and 1,485 from discovery, storage and workspace checks. Blood source grew by 69,587 bytes including tests. The count covers the entire source tree by the same rules as before.

- The [editor](website/editor) builds requests for individual draft sections, checks for repetition and missing details, trims chat in pairs and fills in missing actions between shots. Across 422 scripted cases, the same 863 requests and visible events were observed. Sixteen redundant measurements of an identical context were eliminated. In a separate local browser test, an actual on-device response invented a start time. Another response invented a calendar date. The [invitation check](website/editor/schedule.blood) now leaves placeholders for recognizable unsupported times and dates in invitations. It cannot validate all possible facts. With cached assets, a new chat, follow-up and **Draft this** produced three sections using one editor.
- [Session planning](package/agent/run_batch.blood) matched 1,132 cases, plus 1,936 simulated worker outcomes. Across 14 paired local cold runs, median startup for a 32-job live request went from 71.79 to 73.08 ms, a cycle from 67.21 to 68.59 ms and a team hook from 52.10 to 59.20 ms. The hook loads the local advisor on first use.
- [Evidence checks](package/agent/eval_priority.blood) matched 1,741 rankings, 7,893 edit checks, 72 command cases and 103 version-watch cases. The last used simulated replies with the real local adapter. Across ten alternating cold runs, median ranking went from 72.13 to 68.89 ms. Warm ranking for 512 files went from 8.76 to 9.54 ms. A small edit check went from 2.1 to 11.3 µs and a 480 kB check from 22.3 to 27.1 µs.
- [Project discovery and history](package/agent/setup_next_methods.blood) matched 469 comparisons and 13,728 metadata and routing checks. The same 162 tests passed with the optional repository reader present and absent.
- The combined build passed 158 agent checks, 384 package tests, 31 startup checks, 21 website tests and seven editor tests. All 296 command comparisons agreed except for the expected version. Upgrade, rollback and reinstall passed. Five browser widths retained drafts and opened the GitHub repository through all four entry points.

These timings compare isolated changes with earlier FMP. The [Superpowers results](BENCHMARKS.md) have their own workloads and controls.

### Workflow checks and independent tests

Development build 8 contains **1,094,299 / 2,400,443 source bytes in Blood (45.59%)**. Remaining source fell by **21,682 bytes**, from 1,327,826 to 1,306,144. Of that reduction, 7,806 bytes came from runtime files and 13,876 from the test hosts. This measures files across the whole repository, including generated scripts and tests. It does not measure the fraction of user requests handled by Blood.

- The agent now checks dependency order, reuse and price revisions. There were 1,368 matching outcomes, including 665 shift cases and 328 pricing cases. A caller passing a sparse array with missing steps directly to the library now gets a rejection. JSON inputs cannot contain array holes.
- The CLI changes matched 495 cases. A separate verifier checked 505 directory searches, 47 briefs, 800 queue decisions, 500 evidence decisions and five brainstorming cases.
- The development workflow matched 4,358 trace checks, 880 command cases and 80 campaign cases. The 90 saved journals matched byte for byte. Reviewers in the walkthrough are simulated and cannot approve actual work.
- [Five test suites](package/test/contracts) now use an independent Blood module to call the real functions and command line through a restricted test host. The suite names and 40 named cases are preserved. Changes to schedule length, shift clearance and win counts caused six failures. Ten additional faults in pricing and document checks failed the same named cases before and after conversion. The pricing and document comparison included 2,987 observed events, with process IDs and generated identifiers normalized. [Rebuild the tests](BUILD.md#rebuild-the-tests-for-the-public-commands).

The timing record remains mixed. In isolated local runs, updating 10,000 prices went from a median of 127 to 65 microseconds, opening the book from 1.19 to 1.60 milliseconds and planning from 20 to 39 microseconds. A 1.91 MB trace went from 3.43 to 3.45 milliseconds in isolation and 13.25 to 25.42 milliseconds under concurrent load. These figures compare specific local paths against the prior implementation. They do not establish an overall speed gain or a result against Superpowers.

The combined build passed 384 package tests, 171 agent tests, 31 startup checks, 21 site checks and seven editor checks. All 296 command comparisons matched with the expected version change. Installation in a temporary account, rollback to release candidate 51 and reinstallation passed with custom settings preserved. At five screen widths, GitHub links opened the repository while the draft remained available.

### Learning, resuming a check and interrupting a team

Development build 9 contains **1,182,832 / 2,438,909 source bytes in Blood (48.50%)**. That leaves 1,256,077 bytes, down 50,067 from build 8. Most of this change is in tests. Five suites now share the same real worker setup. The whole-project count still includes every host binding and generated script counted at the baseline.

- Blood selects file-handling strategies and checks when a trial can proceed. Separate comparisons covered 104 adaptive cases, 289 resolver and focus checks, 13 local storage cases and 13 filename boundaries.
- The six learning, readiness and creative suites matched 334 recorded calls. Seventeen deliberate faults caused the expected failures. On resume, changing either the operation or its input stopped the test before repeating the work.
- Exchange, session, team and development tests matched 367 recorded calls after normalizing temporary paths and identifiers. Each of the 27 named tests failed when a fault was introduced into its result.
- All 34 group, early-start, overlap and streaming tests passed with real processes. Interruptions included changed files, approvals, permissions, branches and stop requests. A deliberately incorrect progress record failed four affected checks.

The integrated build passed 384 package tests, 175 agent checks, 31 startup checks, 21 site checks and seven editor checks. The 296 command comparisons matched with the expected version change. Installation, rollback, reinstallation and the five-width website check passed. These results cover correctness and compatibility. They make no new comparative speed claim.

### Halfway by source bytes

Development build 10 contains **1,243,302 / 2,470,854 source bytes in Blood (50.32%)**. The same whole-project count leaves 1,227,552 bytes, down 28,525 from build 9. This step replaced test code. The percentage measures the files in the tree, including generated and third-party source. It does not measure the fraction of product features finished.

The [archive checks](package/test/contracts/archive.blood) replay the project’s historical results, including failures. Both implementations rejected changes to the Orbit timings, Blender sample count, export ratio and a recent model regression. The command, continuity and discovery tests matched 1,099, 62 and 61 recorded calls respectively. File and hook checks still exercise the host.

All 384 package tests, 175 agent checks and 31 startup checks passed. The 296 command comparisons matched with the expected version change. The compiled test module rebuilt byte for byte, and the upgrade, rollback, reinstall and five-width site checks passed. The public download remains on release candidate 51.

### Finding a method and checking a list offline

Development build 11 contains **1,301,287 / 2,486,452 source bytes in Blood (52.34%)**. The remaining count fell by 42,387 bytes to 1,185,165. That reduction includes 25,004 bytes from the two generated browser bundles together. Their size change is separate from converting the method search, list guidance and tests. The full installed engine still exposes all its operations.

The [web target](website/browser.blood) builds from the engine source and exports the functions the page needs. Comparing the prior build with this one gave the same answers on 350 method cases and 74 interactions at each of two widths, including local-file use. The editor, installation links and draft preservation passed across five widths. The build passed all 384 package tests, 175 agent checks, 44 engine checks, 31 startup checks, 27 website checks and seven editor checks. The 296 commands matched with the intended version change, and upgrading, rolling back and reinstalling preserved the test settings.

### Installation, list checks and invitation drafts

Development build 12 contains **1,354,196 / 2,535,145 source bytes in Blood (53.42%)**. The remaining count fell by 4,216 bytes to 1,180,949. This includes a 9,088-byte increase in the generated offline browser bundle for the additional list checks.

The installer matched 36 isolated scenarios. Record processing matched 7,233 cases, including 4,286 errors. The browser checks included rejecting an extra column, detecting a wrong value and checking the corrected file. In a local chat, the invitation said Sunday but the assistant added a numeric date. The [calendar check](website/editor/schedule.blood) caught both saved failures before preview, passed 48 controls and kept Sunday in a fresh chat and follow-up. This check covers specific date and time formats. It cannot guarantee that a model will preserve every fact.

The build passed all 384 package tests, 177 agent checks, 46 engine checks, 31 startup checks, 27 website checks and 12 editor checks. The 296 command comparisons matched with the intended version change. The upgrade, rollback, reinstall, five-width site checks and chat-to-draft handoff also passed.

### Animated chip, command input and record review

Development build 13 contains **1,395,458 / 2,569,383 source bytes in Blood (54.31%)**. That leaves 1,173,925 bytes, down 7,024. The count includes the generated scripts. Together the two offline bundles shrank by 277 bytes after adding chip geometry and record guidance and changing how the compiled modules load. The loader packages compiled WebAssembly with Anomaly’s LZ4 library. Both modules decoded byte for byte, and 14 damaged inputs were rejected.

Blood now computes the chip’s projected shapes and circuit paths. Its drawing instructions matched 521,848 normalized Canvas calls over 202 frames. The desktop and phone checks matched ten offline renders of layer selection, rotation and charging. The [CSV assistant](website/record_help.blood) now builds practice tables and prioritizes verified findings. We matched 710 browser observations. In a separate check of all 64 combinations of issues, the words “unexpected ID” correctly changed the secondary order in 16 combinations. The first action always came from the check.

The workflow comparison matched 135 requests under a fixed test clock and 61 boundary probes. Command input matched on 125 comparisons, including rejected settings changes. All 384 package tests, 182 agent checks, 46 engine checks, 31 startup checks, 33 website checks, 12 editor checks and the decoder check passed. The 296 commands matched with the intended version change. Upgrade, rollback, reinstall, chat-to-draft, the no-script path and five site widths passed. The public download stays on release candidate 51.

### Choosing repair files and evaluating the evidence

Development build 14 contains **1,410,429 / 2,578,319 source bytes in Blood (54.70%)**. Remaining source fell by **6,035 bytes** to 1,167,890. The [ranker](package/agent/repair_rank.blood) sorts approved candidates, breaks ties in path order and admits at most 50 files within 1,550,000 bytes. The host supplies hit counts, keeps the original file contents and checks the returned indexes. All 100 earlier-vs-current file selections agreed, including a 5,000-file inventory and multibyte text near the limit.

The [worker policy](package/agent/repair_worker.blood) chooses the instructions and checks provider eligibility. The [repair report](package/agent/repair_observation.blood) separates a verified fix from missing evidence and recommends a next step. Six localized timeout cases first differed. Normalizing digits before classification restored agreement on all 756 paired observations. The 22 standalone calls and 36 offline worker plans and rejections matched too. These checks used no live model provider. The standalone repair bindings need Node on the search path. The FMP command supplies its own Node executable to the conductor.

All 384 package tests, 189 agent checks, 46 engine checks and 31 startup checks passed. The 296 commands matched apart from the intended development version. Upgrade, rollback, reinstall, chat-to-draft, five site widths and the no-script path passed. The public download stays on release candidate 51.

### Independent review, method ownership and invitation times

Development build 15 contains **1,426,776 / 2,591,460 source bytes in Blood (55.06%)**. Remaining source fell by 3,206 bytes to 1,164,684. The host still parses approved syntax and handles file access. Blood selects structural checks, ranks related methods and grades withheld observations separately for the requested change and preserved behavior. An approving reviewer cannot override a contradictory test. All 243 combinations of review answers on the three-question fixture matched the previous grader. So did 16 observation lists, seven validation cases, 72 method lookups and six diagnosis comparisons. The local repair bindings use Node. No external reviewer was called for those comparisons.

A browser run exposed a partial time in a workshop invitation. The previous editor replaced only the second hour of an unconfirmed range. The [schedule check](website/editor/schedule.blood) now recognizes a shared clock suffix. We reproduced the partial output in the previous compiled editor and verified its correction in the new one. All 192 checks covering unknown ranges, supplied ranges and unrelated text passed. The live chat, follow-up and draft handoff worked. One reply phrased the event name like a location, so the time check alone does not establish that every detail was preserved.

All 384 package tests, 193 agent tests, 46 engine checks, 31 startup checks, 33 website checks and 13 editor checks passed. All 296 command comparisons agreed with the expected version change. Five browser widths, the no-script page, upgrade, rollback and reinstall passed. Release candidate 51 remains the public download.

### Draft retries and event titles

Development build 16 contains **1,434,685 / 2,599,201 source bytes in Blood (55.20%)**. Remaining source fell by **168 bytes** to 1,164,516. Most of this increase comes from additional Blood logic. The [draft step](website/editor/composition.blood) chooses when to keep a protected line, try an alternative, use a recovery prompt or stop. The browser still runs inference and measures Unicode word and phrase matches. We replayed 240 scripted draft runs against build 15. Prompts, seeds, progress events, output and errors agreed across all eight lock combinations. These replays test the control flow, not creative quality.

The [invitation check](website/editor/invitation.blood) now distinguishes an explicitly named event from a location in a narrow English construction. The earlier editor left the workshop title in a venue phrase. The new compiled editor corrected that example and preserved the location when the visitor specified it. All 192 clock range checks still passed. A live browser run kept the title and day through chat and a follow-up, then populated the three draft fields.

All 384 package tests, 193 agent tests, 46 engine checks, 31 startup checks, 33 website checks and 15 editor checks passed. The 296 command comparisons matched with the version update. The no-script page, five browser widths, upgrade, rollback and reinstall passed. The public download stays on release candidate 51.

### Repair decisions, task ownership and tests

Development build 17 contains **1,539,602 / 2,664,973 source bytes in Blood (57.77%)**. Remaining source fell by **39,145 bytes** to 1,125,371. Of that reduction, 3,789 bytes came from the installed runtime, 31,619 from tests and 3,737 from optional examples. This is a whole-project source measurement. It does not tell you what fraction of each request executes in Blood.

Blood selects the evidence to show for a repair, checks what belongs in a review and [selects ready work](package/agent/development_host.blood) before anyone claims it. The host still reads the repository, starts processes and controls writes. Against build 16, 70 excerpt cases, 39 trace cases and 48 recurring-frame cases agreed. Another 33 development comparisons matched, including 18 refusals, with timestamps and durations set aside. Six worker packets matched byte for byte. All 41 team cases passed in isolation with both standard Git and the optional reader.

The [repair cases](package/test/contracts/repair.blood) call real project functions. Five injected defects in a temporary copy each failed the intended test. The [examples](package/examples/field/fixtures/scenarios.blood) produced matching requests in 74 simulated calls including timeout handling. That comparison tested request construction and recovery. It did not run a model or score the quality of its answers.

All 384 package tests passed under their original names. The 200 agent, 46 engine, 31 startup, 33 site, 15 editor and 10 example checks passed. The 296 command comparisons differed only in the requested version change. Upgrade, rollback and reinstall preserved personal settings in a temporary home. The site reached GitHub at five display widths, and a local model completed a chat follow-up and a three-part draft. The shipped advisor grew by 131,970 bytes. The public download is unchanged.

### Repairs, setup and on-device chat

Development build 18 contains **1,594,648 / 2,710,258 source bytes in Blood (58.84%)**. The rest fell by **9,761 bytes**, to 1,115,610. Blood grew by 55,046 bytes including tests. The compiled planner grew by 180,799 bytes and the editor by 39,410 bytes. The source measure and download sizes answer different questions.

The repair worker now checks syntax and proposes a change in Blood. It looks for one source owner and enough surrounding text to distinguish repeated lines. The host still parses the file, checks the snapshot, and requires a reproduced failure before a proposal. Across 108 structural comparisons and 122 checks of edit locations, the results matched build 17. Coverage included empty arrays, punctuation, namespace collisions, overlapping matches, duplicate owners, emoji and byte limits.

In isolated tests, 2,192 installer decisions and 37 installation checks matched, including interrupted writes. Workspace checks matched 41 pairs. The first attempt at moving checks for each file slowed down a scan, so those checks stayed at the point of reading. The lesson changes matched 210 comparisons including 33 errors. Trial identities are now numeric inside discovery, which changes an intermediate digest that discovery neither returns nor stores.

The [chat editor](website/editor/worker.blood) matched 137 simulated worker cases and 1,396 completion checks. A real on-device session produced a reply, handled a follow-up and built a three-part draft. All four repository links and draft preservation passed at five screen widths. The [field runner](package/examples/field/fixtures/fieldwork.blood) matched 2,016 scoring comparisons and reproduced the 208-record report byte for byte. These comparisons reused existing evidence. They provide no new head-to-head speed or quality result.

All 384 package tests under their original names, 212 agent checks, 46 engine checks, 31 startup checks, 33 site checks, 19 editor checks and 12 field tests passed. Across 296 command comparisons only the planned version changed. Upgrading from release candidate 51, rolling back and reinstalling passed in a temporary home. The public release files are unchanged.

### Assistant controls, method checks and repeatable measurements

Development build 19 contains **1,626,829 / 2,742,768 source bytes in Blood (59.31%)**. Blood grew by 32,181 bytes. Other source grew by 329 bytes to 1,115,939 because the generated page and embedded modules grew more than the handwritten code shrank. The percentage increase includes test conversions. This build does not reduce the total remaining byte count.

The [assistant controls](website/guide.blood) choose where to put an example, whether to ask before replacing a draft and how to handle an empty request. The isolated policy matched 1,787 checks. The page also worked with WebAssembly disabled for the supported fallback paths. On the combined build, the four routes to GitHub kept drafts intact at five screen widths. A local model handled a question, a follow-up and a three-part draft.

The [method finder](package/engine/methods.blood) supplies challenge lists and counts simultaneous faults. It matched 2,586 cases each in Node and an offline browser. The isolated four-property probe took 8.09 rather than 11.17 microseconds per call at the median. Single-property checks slowed from 2.28 to 6.83 microseconds for uniqueness and from 3.83 to 6.50 for idempotence. The offline method bundle grew by 458 bytes. The instrumented repair tests took 8.92 seconds compared with 7.75 before the change.

The [timing plan](tools/verification/timing.blood) keeps the original six run orders and warm-ups. All 432 sample medians matched. Against build 18, 9,123 scheduling checks, 1,200 workshop comparisons, 2,419 creative checks and 1,001 record checks matched. The first receipt run supplied the agent executable by mistake. All 46 checks passed with the documented engine executable. This verifies the comparison harness and makes no new claim about Superpowers.

All 384 original package tests passed under the same names. The isolated repair, method and continuity suites rejected all 15 injected faults. All 212 agent, 47 engine, 31 startup, 36 site, 19 editor and six measurement tests passed. The 296 command comparisons showed just the planned version change. Upgrade, rollback and reinstall passed in a temporary home. Release candidate 51 is unchanged.

### The 60% checkpoint

Development build 20 contains **1,631,475 / 2,718,834 source bytes in Blood (60.01%)**. Two whole-tree counts agree. Blood grew by 4,646 bytes. Other source fell by 28,580 bytes to 1,087,359. Of that decrease, 1,256 bytes came from the two copies of the shared record adapter. The rest came from smaller embedded browser modules. Counting all generated files means that changes in packaging can move the percentage independently of how many features have been rewritten.

The [record checker](package/engine/batch.blood) now validates individual fields, decides which errors take precedence and checks the findings after a callback. The browser and command line still own the objects and callbacks. Across 3,871 cases in each environment, the results matched build 19, including Unicode boundaries, stale returns and duplicate records.

The [website build](BUILD.md#link-the-two-offline-website-modules) now uses release mode for its embedded modules. The old linker could not read the release compiler output. With LLD 21.1.0 the opening script fell from 81,660 to 57,072 bytes. The comparison script fell from 24,519 to 21,783 bytes, including the new record handling. Across four screen sizes, the opening animation and chip returned the same numeric drawing instructions and state for 1,440 frames. These are file sizes and behavior checks. They do not establish a speed advantage.

All 384 package tests passed under their original names. All 212 agent, 49 engine, 36 site, one decoder and 31 startup checks passed. The 296 command comparisons differed only in the version number. Upgrade, rollback and reinstall preserved the custom settings. The four GitHub routes kept the draft intact at five widths. A real on-device chat handled a follow-up and created a three-part draft. The public download is unchanged.

## Development build 21

The project contains 1,666,125 Blood bytes out of 2,708,887 source bytes (61.51%). The remaining 1,042,762 bytes fell by 44,597. Serving the identical 30,092-byte font as a WOFF2 file accounts for 40,120 of that reduction. Code and markup account for the other 4,477. Both font paths worked from disk and over HTTP in Chrome, Firefox and WebKit. The counting rule is unchanged.

The browser now asks the same Blood planner for ideas without downloading the rest of the agent. The module shrank from 2,879,923 to 121,804 bytes. All 415 comparisons matched, including 136 rejected inputs or buffer sizes. The site entry refused ten unrelated agent actions. The file preview still has its local fallback.

Blood prepares repair instructions and review packets, checks workspace activity and chooses how Studio revises a draft. A linked directory pointing back into the worktree can no longer put the private project journal inside it. The optional repair example review starts an extra process per changed file. The standalone prediction schema has an 8,192-item limit. The supported review uses three to eight items.

All 384 package checks retained their names and passed. The 217 agent, 49 engine, 36 website, 22 editor and 31 startup tests passed. All 296 command cases matched with the expected version change. A temporary install went from release candidate 51 to this build, back to 51 and forward again. The working download stayed at 51.

Studio matched 806 scripted runs and 36 loading and failure cases. The local Quick model completed a chat, follow-up, draft, locked revision, undo and stop. The larger model was not run live. The compiled editor grew by 78,900 bytes. Scripted handling before inference rose from 134.5 to 146.5 microseconds per draft in the isolated comparison. These checks measure compatibility and delivery size.

## Development build 22

The full source tree measures 1,716,928 Blood bytes out of 2,751,147 (62.41%). The other source fell by 8,543 bytes to 1,034,219. Blood source grew by 50,803 bytes. The compiled advisor grew by 173,052 bytes.

The installer now prepares client settings in Blood. The host retains filesystem checks and rollback. A native worker command and the portable adapter share the same [allowed checks](package/agent/worker_rules.blood). They matched on 38 structural repair cases, a 10,851-node input and 74 worker and scope cases. Review now makes two extra local calls. One isolated run of 60 host tests took 23.56 seconds versus 20.49 seconds previously. Provider calls were simulated.

The [change reviewer](package/agent/retrospect_edit.blood) matched 5,799 comparisons across 21 alert categories. Scheduling matched 1,155 comparisons. The old direct timeline check also accepted two invalid machine labels, AA and XA. The new check rejects both, accepts a start at zero and checks the proposed timeline independently of the search.

All 384 original package tests, 228 agent checks, 50 engine checks, 38 website tests and 31 startup checks passed. The 296 command comparisons included the version change. The installer completed 26 test runs in disposable Mac home directories. Windows policy was checked without running a Windows install.

The nine help panels matched 3,744 scripted browser observations across Chrome, Firefox and WebKit with and without WebAssembly. The Quick model completed a separate live chat, follow-up and draft, then revised a line while preserving locked text. Undo and stop worked. These results do not measure creative preference or a new comparison against Superpowers.

## Development build 23

The whole tree contains 1,735,310 Blood bytes out of 2,764,227 (62.78%). The other source fell by 5,302 bytes to 1,028,917. Blood source grew by 18,382 bytes. The compiled advisor grew by 106,018 bytes.

[Repair intake](package/agent/repair_conductor.blood) combines the opening checks and grades a review against observations kept out of the reviewer’s request. [Source ownership](package/agent/worker_graph.blood) follows aliases, inheritance and traces. The host still parses source and applies exact replacements. Some paths need extra local calls, with a 16 MiB input boundary. The initial integration failed during edit preparation because normalization returned an extra value. After correction, all five scripted repair cases matched, including two verified changes, one veto and two withheld checks that prevented review. Another 59 source and trace comparisons matched. Workers were simulated.

[Method coaching](website/list_policy.blood) and [record checks](website/record_policy.blood) now decide when to request confirmation, which problem to show first and what examples to offer. The browser script shrank by 2,517 bytes while the page grew by 1,726. The opening animation was unchanged. In Chromium, 4,624 observations and 16 downloaded files matched the previous build across phone and desktop, local files and HTTP. The checks included browsers with WebAssembly disabled. The live on-device session passed follow-up, draft handoff, locked text, undo and stop.

The same 384 package tests passed after the fix, including the reorganized team and workspace fixtures. All 231 agent, 50 engine, 40 site, one decoder and 31 startup checks passed. All 296 command comparisons matched with the expected version change. Upgrade, rollback and reinstall passed in an isolated account. The public download stays at release candidate 51.

## Development build 24

The whole tree measures 1,759,029 Blood bytes out of 2,778,733 (63.30%). Other source shrank by 9,213 bytes to 1,019,704. Blood source grew by 23,719 bytes. The compiled advisor grew by 49,468 bytes.

Most of the reduction came from [packing the offline website](website/offline_blocks.blood). The opening and comparison scripts fell from 78,855 to 71,415 bytes. Both decoded modules and the loader matched the previous build byte for byte. Those 7,440 bytes are a delivery saving. The remaining 1,773 came from changes to the project, Roll Call and Studio, including the generated page and standalone lookup.

- [Project and session decisions](package/agent/development_flow.blood) matched the previous build on 33 command scenarios, 27 session configurations and 58 ID and path observations. File, command and Git checks stay in the host.
- [Roll Call](package/agent/roll_call.blood) matched on 33 comparisons across the previous, detached and integrated commands. The generated lookup matched 1,024 cases. The integrated check handled 400,000 observations and refused oversize input. It adds one local adapter call. The detached text and CSV path still needs only Python.
- [Studio](website/studio_rules.blood) matched 600 observations using scripted replies, including failures, locked text, stale replies, cancellation and undo. The live on-device session passed chat, follow-up, a three-part draft, locked revision, undo and stop. The opening and draft controls worked in Chromium, Firefox and WebKit on local files at phone and desktop widths. The first Firefox automation run failed with a mismatched browser driver. Retesting with the matching driver passed.

All 384 existing package tests, 236 agent checks, 50 engine checks, 44 website checks, the decoder test and 31 startup checks passed. The 296 command comparisons included the expected version change. Upgrade, rollback and reinstall passed in a temporary account. This build measures delivery size and compatibility. The previous speed and Superpowers results still apply only to their original experiments.

## Development build 25

The entire tree measures 1,791,753 Blood bytes out of 2,786,880 (64.29%). Other source fell by 24,577 bytes to 995,127. Blood source grew by 32,724 bytes. The test module grew by 48,305 compiled bytes.

This change covers test registration. The [Blood registry](package/test/contracts/registry.blood) now supplies the ordered names in 68 suites to the test host. The independent case counts remain in place. All 384 names and positions matched build 24 across 56 test files. A deliberately shortened suite was refused before calling any host operation. Its neighbor still loaded. Restoring the registration reproduced the test module byte for byte. A separate run without the optional interpreter skipped exactly the two companion checks as intended.

All 384 package tests passed with their normal dependencies. The agent passed 236 checks and the engine passed 50. All 31 startup checks and 296 command comparisons passed with the expected version update. Upgrade, rollback and reinstall passed in a temporary account. The test module is separate from the installed runtime. The change makes no new claim about speed or creative quality.

## Development builds 26 and 27

Build 26 measured 1,864,089 of 2,846,910 bytes (65.48%). It gave the coordinator a direct assignment, kept dependent jobs waiting and passed the original 384 package checks.

Build 27 measures **2,094,676 of 3,047,042 bytes (68.74%)**. The fixed count includes the site, bundled libraries, bindings and tests. Since build 25, Blood source grew by 302,923 bytes and the remaining source fell by 42,761 bytes to 952,366. New behavior and tests account for part of the percentage gain. The optional Mac repository reader grew from about 52 to 297 KiB. Building that optional component from source now requires Blood and libgit2. The standard Git path is still available.

The [team planner](package/skills/fmp/references/team.md) gives the coordinator a job, keeps a routine failure with its owner and checks unresolved requests against the current evidence. A blocked owner can request help without stopping independent work. The host still owns assignments, permissions and execution. The combined check follows independent verification.

All 384 package cases passed with their original names and order, including the 31 startup cases. The build passed 318 agent and 59 engine checks. Both command paths agreed on 47 planner checks. The 296 command comparisons and 64 stream cases matched after accounting for the version change. Upgrade, rollback and reinstall passed in a temporary account. These checks establish functional behavior. No new timing or Superpowers result is claimed here.

## Development build 28

The whole project measures **2,208,933 of 3,154,521 source bytes (70.02%)**. The count includes the website, bundled libraries, host bindings and tests. Compared with build 27, Blood grew by 114,257 bytes and other source fell by 6,778 bytes to 945,588. New features and tests contributed most of the increase. The percentage describes source composition. It does not measure a speed gain.

An owner can request another assignment after the host records a successful check. The [team workflow](package/skills/fmp/references/team.md) holds a follow-up if the prerequisite expires or another job's evidence is reused. A replacement needs a measured reduction within its original scope. The host still claims work under a lock and checks the combined result separately.

All 384 package tests passed in their original order. The compiler reported 349 passing agent checks and 67 engine checks, including cached results. The original 23 public entry points still expose the same 102 functions and values. All 296 command comparisons and 64 stream comparisons matched after the version update. Both command paths agreed on 69 planner checks covering follow-up evidence. A temporary account passed upgrade, rollback and reinstall.

The optional Mac reader passed 30 package cases. Linux execution remains unverified. The three compiled modules together grew by 362,877 bytes compared with build 27. Those binaries are measured separately from source.

## Development build 29

The whole project measures **2,228,659 of 3,174,247 source bytes (70.21%)**, including tests, site, host bindings and bundled libraries. This increase came from adding 19,726 Blood bytes. Other source stayed at 945,588 bytes.

A guide alone left the model to supply every heading and keep track of every constraint. Run `fmp inspire --layout` to see the requested fields. The host can call `fmp inspire --render` to check and assemble the draft. The author still needs to review its meaning. For two jobs, `fmp team check --draft` checks for dependencies, shared resources and handoff costs. A separate `fmp ready --screen` check can flag conflicting evidence such as a required test that was skipped. It cannot authorize a release.

All 384 package tests passed. The [comparison record](https://github.com/Franksharpe008/FMP/blob/main/BENCHMARKS.md) separates model answers from the work FMP can do directly. The packaged download remains at `0.8.0-rc.51`.
