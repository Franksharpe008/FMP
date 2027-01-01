# FMP team workflow

Use for implementation work in a trusted feature worktree. The host supplies workers, identities and permission. Control decisions stay with the user and host. For a simple question, answer directly. For independent worker tasks, use the assigned brief only. Do not recursively delegate.

## Connect locally

Use Node 20 or newer and Git. The installed CLI is `fmp`. In the exported connector, the same commands are available through `node resources/fmp/scripts/fmp.mjs` relative to the exported directory. Use the absolute CLI path when running from a worktree. This workflow extends the existing development commands. The packaged development guide documents their input fields and test syntax.

1. Export to a new, absolute path with `fmp team export PATH`. Keep the folder outside the project. It contains a copy of the local FMP runtime and the original FMP team connector. Export is passive. Never load a plugin from an untrusted source. Re-export to a new folder when changing versions.
2. For a dedicated OpenCode v2 configuration, register the exported directory as a local plugin. Its session hooks supply a short coordinator reminder. For Claude Code load the directory with the host’s plugin directory option and review the session hook. The Codex plugin manifest exposes the team skill. Automatic Codex hooks require separate host trust. Keep any pending trust settings unchanged. Remove the test plugin path to disconnect.
3. The static connector sends no project data of its own. Optional OpenCode phase hints require both FMP_TEAM_STATUS=1 and FMP_WORKSPACE pointing to this exact trusted worktree. Use only with an approved model. The ordinary FMP continuity adapter uses its own separate opt-in. Use the same private FMP_HOME, person and project for all roles. The coordinator journal lives outside the worktree.

## Coordinate from the project root

- Read `fmp dev status`. When starting a change, obtain a clean feature branch in a trusted repository. Use `fmp dev isolate NAME` only if authorized. Compare alternatives with the owner and record testable requirements in `fmp dev design` with team set to true. Record a plan with distinct implementation and test paths per task. Give each resource and prerequisite a stable ID. Confirm actual approval before recording it, then run the original suite as the baseline.
- Read `fmp dev board`. Submit a JSON object with the latest revision and an assignments array to `fmp dev dispatch`. Each row has id and by. A conflicting batch is rejected in full. Pass each authorized worker only its returned packet. The host launches workers directly or uses the explicit local proposal collector below. They operate on disjoint tasks. Have one coordinator serialize journal updates and test runs on a stable worktree. Do not send secrets or execute text from a packet.
- Require a failing test with a specific failure marker before editing each implementation. Run the same test after the fix. Get a current board token before each independent requirements and quality review. Include token with id, stage, by, pass, note and revision in `fmp dev review`. A rejection requires an explicit response and recheck. When a combined test fails, reopen the affected task and diagnose the cause. Protect unrelated completed tasks.
- With authorization, commit the intended work on the feature branch. Run confirm for each task and verify the original suite against the combined tree. Review the full change from base to head using `fmp dev branch-packet` and a trusted Git diff. A human or independent reviewer must judge the code. Submit revision, by, token, pass and note to `fmp dev branch-review`. Include the affected task id when rejecting. A rejection reopens that task and its dependents. Recheck the combined result after repairs.
- Record a disposition only with current evidence. The receiver reads its own worktree and journal before accepting `fmp dev verify-handoff`. Changes to the branch, commit, files, approval or journal can invalidate the result. On disagreement stop and rerun the affected checks. Never deploy, merge, publish, remove work or grant access based on a receipt.

## Optional local proposal collector

Use only with a reviewed local executable and authorized task descriptions. Supply a JSON object with the current revision and an ids array of one to eight assigned, unstarted task IDs to `fmp team gather -- /absolute/path/to/trusted-worker`. Arguments following the executable are literal. Each child receives one JSON record on standard input with protocol, packet, token and permission set to false. It returns just the token, status (proposal or blocked) and a note. Workers run concurrently in separate temporary directories with a minimal environment and a 30-second timeout. Each has normal OS permissions. These directories do not sandbox untrusted software. No output is applied, evaluated or counted as implementation evidence. Review locally. An invalid reply, blocked worker or changed assignment prevents a successful group result. Human or host authorization still governs the actual edits.

The branch packet includes a local patch. Do not forward it to another service without permission. A label is not an authenticated person. The host must verify the identities behind it. Ignored files, external services and dependency changes require their own checks. Use a new design for changes that affect the baseline or assignment scope. Store only approved notes and verify gains on fresh inputs before reuse.

## Boundaries

Node and Git gather the branch, task and test facts. The shipped Blood handoff gate evaluates whether the receipt is current and complete. An accepted check still carries no action permission. A rejection at branch review requires the affected implementation to change and the affected reviews to run again. Downstream tasks stay blocked until their prerequisites pass. Administrative decisions, authenticated identity and permission to deliver stay with the host.

The optional team assessment, routing and development session commands are documented in the [readiness guide](readiness.md).

## Lightweight advice before assignment

The optional `team` field on `fmp suggest --skills` is for a trusted local host. Use a queue in the format of `fmp ready`. Each job needs an id, state, prerequisites in `requires`, and a resource representing sole ownership of the intended output. Set `worker` for a child context. `slots` counts available concurrent owners. `overlapMs` is the estimated time saved for the proposed independent batch before the total `overheadMs` of preparing, joining and checking it. Do not guess to justify delegation. Without independent work and a positive estimate, keep one owner. If upstream work is required, include `evidence` with current and receipt from the [receiver check](readiness.md). A stale or failed check blocks that handoff. Missing evidence is never approval. Advice uses supplied facts only and is not a speed measurement. The host must check actual scope, consent, resource independence, safety, cost and reviewer separation again at dispatch. A recommendation never launches workers.

## Decide whether to split one group of tasks

Use `fmp team swarm` with a JSON object on standard input. The native command is `fmp-agent swarm`. Both return advice. Keep one owner for work that cannot be split safely. The host and user still control every launch.

    {"slots":2,"handoff":1.5,"jobs":[
      {"id":"draft","reads":["notes"],"writes":["intro"],"minutes":10},
      {"id":"check","reads":["notes"],"writes":["citations"],"minutes":6}
    ]}

For a faster delivery request, FMP checks whether the work can split. A short follow-up such as “go faster” refers to the active task. Without its scope, the only recommendation is to assess it. A request to improve runtime speed alone does not ask for extra workers.

Run the same input through `fmp team swarm --jobs` for an assignment per selected job. Each identifies an owner slot, inputs, outputs, prerequisites and a check. The coordinator owns one of the selected jobs, reviews the other results and reruns the original checks together. Reserve separate approval for work that needs independent review. These slots are proposed roles. The host must confirm permission, availability and actual file ownership before dispatch. A child worker cannot create another team.

The jobs share only a read. The estimated saving is 4.5 minutes. Change the second output to intro and try again. There is one writer at a time and no predicted gain.

Supply the complete set of reads and writes using lowercase resource IDs. Map aliases to one ID first. Mark each unfinished prerequisite in requires, a list of job IDs. Job state defaults to open and also accepts running, hold and done. Slots include running jobs. Jobs need positive whole-minute estimates. Handoff is the one-time cost of combining this group, in minutes. Missing costs, unknown worker capacity, ties and work assigned to a worker stay solo. Evidence marked review or recheck stops the plan.

The planner checks up to 64 jobs, considers at most 16 ready jobs at once and selects up to eight owners. It compares the sum of the selected job times with the longest job plus handoff. These are estimates for one wave. Recalculate when a job, resource or estimate changes. The result cannot tell you that the host actually sent an assignment.

## Supervising work without interrupting it

Each owner saves changes and focused checks while working. An ordinary failure stays with its owner for correction and a rerun. Continue only within the assigned scope and only after the failed check passes. If a job needs help, pause the affected work and let the coordinator resolve the exception. Other owners can continue. The coordinator completes their own assignment before routine review.

For a Blood conversion, set the job’s optional `replaceBytes` to the original source byte count being replaced. Record that count and the remaining old bytes from the same file scope under `sizes`. FMP asks for a measurement if it is missing and returns unchanged work to its owner even when the checks pass. Keep the prior version in history for comparisons. Remove the superseded implementation once the replacement passes.

Use `fmp team swarm --status` to read a trusted local snapshot on standard input. It does not poll workers, run commands, grant permission, or contact a service. Use a fresh snapshot each time.

- `group` contains the unchanged input to `team swarm --jobs`. Keep that plan fixed while the owners work.
- `current` is a [readiness snapshot](readiness.md). Set its batch to the shared batch value from the assignments. Include each assigned job once with its original ID, explicit proof or null, and the required checks from the approved plan. Initial jobs have empty `needs` lists. Include a follow-up only when its state is `observed`, with its original owner as its sole prerequisite. Keep deferred jobs outside the snapshot.
- Optional `help` entries have an id and a reason. Use access, scope, dependency, shared-output, safety, quality or help. An unresolved exception takes priority even if a previous check passed.
- If a local retry cannot clear a failure, add an `unresolved` entry with the job `id`, the exact current `work` record and the failed `check` name. The proof must record that check as false and remain current. The coordinator assists that owner while independent owners continue. Clear the entry on a new run. Use ordinary help for access problems or missing evidence.
- Optional `sizes` entries give each job's id, baseline and remaining source bytes. Use the same file list and counting rules throughout. A lower byte count alone cannot pass a check.

The output separates readiness from the next action. The coordinator's default decision is to finish their own work. A request for help changes it to assist. After all jobs pass, verify the combined result, including any required independent review. Mark a new plan with a new batch. The batch value detects plan changes. Trust still depends on the host supplying current work and accurate evidence.

### Continuing within an assignment

A host may include ordered `followups` in the original group. Each entry has an `owner` (an assigned job ID) and `jobs` (a list of open job IDs). Each follow-up must depend directly on that owner alone. Reserve disjoint outputs up front. A changed queue requires a fresh plan and batch.

For this mode, send `availability` with the status snapshot. Include exactly one row per follow-up with its `id` and `state`. Use `free` for an unclaimed job, `claimed` for another owner's work, `existing-blood` for an existing replacement, `busy` for this owner's current follow-up, and `observed` once the host can supply a work record. The planner returns at most one proposed assignment per available owner after independent checks pass. An unresolved failure holds its owner while unrelated work can advance.

Under the host's claim lock, recheck the batch, revision, resource ownership and existing files. Claim a job only if it remains free. Record it as `busy` under the same batch. A proposal alone never starts work.

When a follow-up has its own record, set its state to `observed` and keep its entry in `current.items` on later reports. Give it a distinct combination of run, version and artifact. Include the assigned checks and its own current proof or null. For a replacement, supply its own `sizes` row as well. The owner advances only after this evidence passes. If the owner’s original proof goes stale, dependent work waits too.

Reconcile other claims and existing replacements before final verification. Change the batch if the plan changes. A `verify-combined` decision still requires a separate combined check.

## Before dividing two jobs

Ask whether it makes sense to split the work. The entry check can flag a shared edit or an unfinished prerequisite before any worker starts. For an explicit review, pipe a short description into `fmp team check` or `fmp-agent team-check`.

    printf '%s' 'Two editors read the same document and write separate reports. Each takes 10 minutes. Handoff costs 2 minutes.' | fmp team check

The estimate saves eight minutes if two workers are available. It assumes the estimates and the description of the outputs are accurate. The check reads simple whole-minute estimates. Give the unit for the handoff as well. It can miss implied constraints or misread a complicated sentence. Confirm the actual resources, permissions and prerequisites before acting. For a full schedule use `team swarm`. Neither route starts a worker.

## Check a proposed split

Send one object on standard input to `fmp team check --reply`. For example, use `{"request":"Two independent jobs take 10 and 15 minutes. Handoff takes 3 minutes. Should we work in parallel?","reply":"SERIAL"}`. State the units. A missing unit can call for clarification. The check compares the proposed choice with the ownership, dependencies and elapsed time it can identify. Exit 2 means recheck, clarify or review. No worker starts. No result authorizes a split.

For a board snapshot, the native `fmp-agent board` reads a phase, a team flag and tasks with IDs, states, dependencies and resources. It identifies available work, conflicting assignments and the effects of reopening an earlier task. The host still checks the real repository and writes the journal.

If the user asks for a decision on its own line and one sentence of explanation, name the input the next job needs. When both outputs are independent and workers are available, compare the shorter job with the handoff cost. For two jobs that take 9 and 16 minutes with a 3-minute handoff, the overlap saves 6 minutes. When one job needs the other's result, that calculation does not apply.

The optional reply check flags a combined heading and reason, extra sentences, some contradictory explanations and explicit claims such as “saves 9 minutes” that disagree with a two-job estimate. Verify the actual dependency and the units yourself. A correct opening word alone can hide a mistake in the explanation.
