# FMP capability directory

103 command and subcommand entries across 29 guides. This is a navigation index. Commands can share an underlying feature. [Quick start](entry.md) · [Permission rules](activation.md) · [Full guide](workflows.md)

For creative work FMP guides concept selection and checks submitted plans or observations. Rendering and playback depend on the host. For business work the companion tools check returned records, exceptions and missing items. Code repair requires approved source, tests and independent review. A handoff preserves the next step and constraints. New sessions must recheck the current revision and permissions.

## [Connect apps and local models](portable.md)

| Local command | Purpose |
| --- | --- |
| `fmp prompt` | Read a sanitized task on stdin and print a plain suggestion for a text host. |
| `fmp connect` | Print local MCP client settings without editing any settings. |
| `fmp bridge` | Serve read-only directory, suggestion and Blood checks over local MCP stdio. |

## [Get started, inspect repositories and check coverage](entry.md)

| Local command | Purpose |
| --- | --- |
| `fmp find [WORDS] [--json]` | Search all capabilities by task or name. |
| `fmp suggest` | Get a read-only recommendation from a plain task on stdin. |
| `fmp start` | Read relevant checks and recommend a guide from a short task on stdin. |
| `fmp scan [DIR]` | Identify repository languages, tests and entry points. |
| `fmp scan-many DIR...` | Inspect multiple approved repositories. |
| `fmp audit [FILE]` | Check a repository inventory or workflow alerts for omissions. |
| `fmp demo` | See the local example workflow. |
| `fmp checkup` | Try a correction in a fresh local process. |

## [Remember progress across sessions and agents](continuity.md)

| Local command | Purpose |
| --- | --- |
| `fmp resume` | Read the current project checkpoint. |
| `fmp pending` | See the next unfinished step. |
| `fmp recent` | List recent checkpoints. |
| `fmp checkpoint` | Save authorized progress with the current revision on stdin. |
| `fmp preferences` | Record confirmed user preferences on stdin. |
| `fmp forget work` | Clear an authorized work or person record using its revision. |
| `fmp prepare` | Add current context to a task on stdin. |
| `fmp verify-pending` | Compare a proposed next step to current progress. |
| `fmp files` | Filter a JSON list of CSV filenames on stdin. |
| `fmp practice` | Exercise the filename check on synthetic cases. |

## [Activate a trusted host](activation.md)

| Local command | Purpose |
| --- | --- |
| `fmp config HOST` | Preview host configuration for Codex or Claude. |
| `fmp attach HOST --project` | Install a separately approved hook in a project. |
| `fmp detach HOST --project` | Remove an exact matching hook with permission. |
| `fmp hook` | Process an approved host event on stdin. |
| `fmp ready` | Check queue dependencies, holds and shared resources. |

## [Keep or withdraw a correction](evidence.md)

| Local command | Purpose |
| --- | --- |
| `fmp review FILE` | Inspect lesson evidence before adoption. |
| `fmp adopt FILE CODE` | Store a reviewed lesson with explicit approval. |
| `fmp list` | Show active approved lessons in this scope. |
| `fmp retire ID` | Withdraw a lesson in the current scope. |
| `fmp revert ID` | Restore a prior lesson version. |
| `fmp library` | Inspect the local lesson library. |

## [Use and verify learned methods](live.md)

| Local command | Purpose |
| --- | --- |
| `fmp first` | Retrieve checked methods for a structured job on stdin. |
| `fmp unlearn FIELD` | Retire a learned field rule. |
| `fmp live` | Read revisioned checks as JSON lines on stdin. |

## [Learn from examples and track research](discovery.md)

| Local command | Purpose |
| --- | --- |
| `fmp discover` | Infer a bounded transformation from examples on stdin. |
| `fmp apply` | Use a saved method on a new input on stdin. |
| `fmp challenge` | Check a method against a counterexample. |
| `fmp research` | Launch a bounded local search using a specification on stdin. |
| `fmp status JOB` | Check a research job using its returned job ID. |

## [Plan work and reuse results](efficiency.md)

| Local command | Purpose |
| --- | --- |
| `fmp plan FILE [EDIT]` | Plan dependencies and identify reusable work. |
| `fmp route SCOPE RECORD` | Compare previously measured routes for a scope. |
| `fmp improve FILE...` | Compare the results of successive trials. |
| `fmp headroom [FILE]` | Estimate the remaining potential gain. |

## [Compare speed and checked quality](gains.md)

| Local command | Purpose |
| --- | --- |
| `fmp gains` | Audit matched comparisons including held-out trials. |

## [Validate structured answers](resolve.md)

| Local command | Purpose |
| --- | --- |
| `fmp check-runs [FILE]` | Check paired run and version identifiers for stale results. |
| `fmp resolve [FILE]` | Check exact rules for prices, filenames, versions or frames. |

## [Art, music, animation, writing, interface and design checks](originality.md)

| Local command | Purpose |
| --- | --- |
| `fmp inspire [VARIATION]` | Explore creative directions from a brief on stdin. |
| `fmp originality FILE...` | Compare alternatives to earlier work. |
| `fmp principles` | Browse source studies and creative principles. |
| `fmp studio PLAN [OBSERVATIONS]` | Check a studio plan against supplied observations. |
| `fmp restart PLAN` | Start a fresh studio attempt from a plan. |

## [Compare and improve methods](cycle.md)

| Local command | Purpose |
| --- | --- |
| `fmp cycle` | Check independent work or compare improvements using JSON on stdin. |

## [Adapt a workflow](adapt.md)

| Local command | Purpose |
| --- | --- |
| `fmp adapt [FILE]` | Review repeated source lookups and paired trials. |

## [Reconcile business records](batches.md)

| Local command | Purpose |
| --- | --- |
| `fmp reconcile EXPECTED.csv RETURNED.csv` | Compare expected and returned rows, including protected exceptions. |

## [Map incoming columns](onboard.md)

| Local command | Purpose |
| --- | --- |
| `fmp onboard EXPECTED.csv RETURNED.csv` | Propose or verify a mapping for differing column headers. |

## [Roll Call coverage checks](../companions/roll-call/GUIDE.md)

| Local command | Purpose |
| --- | --- |
| `fmp roll-call check ...` | Detect missing, duplicated or unfinished items in a batch. |

## [Scratch That document checks](../companions/scratch-that/GUIDE.md)

| Local command | Purpose |
| --- | --- |
| `fmp scratch-that ...` | Check changes to documents and preserve protected exceptions. |

## [Verify handoffs and approvals](exchange.md)

| Local command | Purpose |
| --- | --- |
| `fmp exchange [--verify]` | Check a cross-agent receipt against current evidence. |

## [Choose jobs that are ready](readiness.md)

| Local command | Purpose |
| --- | --- |
| `fmp team` | Inspect readiness and plan agent assignments. |
| `fmp team assess` | Check a packet of current evidence. |
| `fmp team receive` | Recheck a handoff at the receiving agent. |
| `fmp team route` | Recommend assignments from a supplied policy. |

## [Coordinate agents](team.md)

| Local command | Purpose |
| --- | --- |
| `fmp team gather -- EXEC` | Collect proposals from authorized workers. |
| `fmp team export PATH` | Prepare an optional connector in a new folder. |
| `fmp dev board` | Inspect tasks and owners. |
| `fmp dev branch-packet` | Inspect a branch work packet. |
| `fmp dev branch-review` | Record a branch review. |
| `fmp dev dispatch` | Coordinate worker assignments. |

## [Schedule multi-stage production](shop.md)

| Local command | Purpose |
| --- | --- |
| `fmp shop [--verify]` | Schedule or recheck multi-stage job-shop operations. |

## [Schedule constrained shifts](shift.md)

| Local command | Purpose |
| --- | --- |
| `fmp shift [--verify]` | Check a constrained machine shift. |

## [Check upstream changes](current.md)

| Local command | Purpose |
| --- | --- |
| `fmp current` | Inspect or maintain the version watch list. |
| `fmp current status` | Read the current watch list. |
| `fmp current refresh` | Refresh approved public source metadata. |

## [Design, implementation, review and release](development.md)

| Local command | Purpose |
| --- | --- |
| `fmp dev` | Inspect the software development workflow. |
| `fmp dev approve` | Record a real plan approval. |
| `fmp dev catalog` | List development procedures. |
| `fmp dev checkup` | Check a handoff in an isolated project. |
| `fmp dev claim` | Record assignment of a task. |
| `fmp dev debug` | Record debugging evidence. |
| `fmp dev design` | Compare design alternatives. |
| `fmp dev diagnose` | Inspect the current failure. |
| `fmp dev finish` | Record a proposed disposition. |
| `fmp dev guide` | Read a development procedure. |
| `fmp dev handoff` | Inspect delivery evidence. |
| `fmp dev history` | Read development history. |
| `fmp dev isolate` | Inspect isolation requirements. |
| `fmp dev packet` | Read task context. |
| `fmp dev park` | Pause current work. |
| `fmp dev plan` | Plan implementation steps. |
| `fmp dev reopen` | Reopen work for correction. |
| `fmp dev respond` | Record a response to review. |
| `fmp dev review` | Record independent review evidence. |
| `fmp dev run` | Run an authorized test stage. |
| `fmp dev session` | Reuse a controller for fixed test commands. |
| `fmp dev status` | Read software project progress. |
| `fmp dev verify-handoff` | Recheck delivery against current work. |

## [Investigate and run a repair](conduct.md)

| Local command | Purpose |
| --- | --- |
| `fmp dev conduct` | Coordinate an authorized Python repair with tests and review. |

## [Improve across repeated attempts](kaizen.md)

| Local command | Purpose |
| --- | --- |
| `fmp dev evolve` | Compare repair methods. |
| `fmp dev improve` | Manage a measured repair series. |

## [Prepare verified examples](examples.md)

| Local command | Purpose |
| --- | --- |
| `fmp dev examples` | Select approved acceptance examples. |

## [Find responsible source files](focus.md)

| Local command | Purpose |
| --- | --- |
| `fmp dev focus` | Locate the Python source of a bug. |

## [Prepare a change](repair.md)

| Local command | Purpose |
| --- | --- |
| `fmp dev repair` | Prepare or screen a proposed patch. |
