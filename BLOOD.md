# What runs in Blood

The native [page builder](website/page.blood) turns the [HTML template](website/shell.html) into the landing page. It pairs each tool button with its panel, generates both sets of fields in the comparison form, and binds the three chip controls to their instructions. The [animation module](website/first_light.blood) computes frame geometry and timing. The [browser adapter](website/canvas.js) draws it.

The [engine](package/engine/package.blood) compiles to WebAssembly. The website and CLI use the same build for the comparison of ideas and the indexed check of returned work. The host normalizes text, assigns exact word or record IDs and performs a second independent merge for records. The [native command](package/engine/cli.blood) handles run and version checks directly in Blood, including reading JSON and writing the receipt.

The [agent](package/agent/main.blood) runs the task router, capability search, brainstorming, skill matching, queue checks, team recommendation, evidence assessment and receiving policy. The local command and the host adapter call the same functions. A suggestion is advisory. It never launches a worker or approves the result. Read [the repository study](STUDY.md) for how we select methods.

The full command line, host integrations, installers, browser event handlers, styling and local model runtimes still have dependencies outside Blood. The stable download and live website are separate from this development branch.

## Whole-project measurement

The starting point at [1cdf100](https://github.com/Franksharpe008/FMP/tree/1cdf100) was 51,037 Blood bytes among 1,520,735 source bytes, or 3.36%. The first agent checkpoint measured 173,296 of 1,634,911 bytes, or 10.60%. The target is at least 90%. Run the [source counter](package/agent/measure.blood) on the same revision as the software under test.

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
