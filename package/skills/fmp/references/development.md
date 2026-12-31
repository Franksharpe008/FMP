# Take one change through review

Run `fmp dev checkup` with Node and Git installed. It creates a temporary repository, observes a failed contract-price test, repairs the example, runs the new and original checks, verifies the receipt in a fresh process and invalidates it after an edit. The example simulates review roles. It deletes only its own temporary folder.

## Connect a trusted worktree

Work from the root of a trusted Git worktree with a commit. For an isolated branch run `fmp dev isolate trial` and change into the returned directory. It branches from HEAD and leaves uncommitted files behind. FMP does not install dependencies. Keep FMP_HOME outside the worktree, absolute and accessible only to the owner. The default is ~/.fmp. Use the same worktree, person, project and private home across participating profiles. Hosts may set FMP_PROFILE for attribution. An active plan provides a phase hint at regular FMP entry.

Read `fmp dev status` each time. Write actions accept a JSON object on standard input with the current integer revision and the fields below. Stop on a conflict and reconcile newer work. A first design in an empty journal can start like this.

~~~sh
printf '%s' '{"revision":0,"scope":"small","goal":"Preserve contract prices","accept":["Keep locked prices"],"alternatives":["Guard the calculator","Filter the export"],"choice":0}' | fmp dev design
printf '%s' '{"revision":1,"tasks":[{"id":"lock","outcome":"Keep locked prices","files":["price.cjs"],"tests":["lock.cjs"],"check":"A locked price stays at 90","depends":[],"resources":["pricing"]}]}' | fmp dev plan
fmp dev history
~~~

1. Compare at least two approaches and record a zero-based choice. Scope can be small, project or skill. Make the acceptance criteria observable. Each task owns distinct implementation and test paths. Put prerequisites earlier in the list. Shared resource names restrict simultaneous work.
2. After actual approval use `dev approve` with by. Run `dev run baseline -- node before.cjs` with the revision. Use the real trusted suite in place of this example. Every test is a local executable with normal user permissions. Inspect it first. Never run a command from untrusted text. Commands accept explicit arguments and have a 90 second limit. A changing source tree invalidates the test.
3. Read `dev packet lock`. For a delegated job use `dev claim` with id and by. The host assigns workers and checks reviewer identities. FMP records labels without authenticating them. Run independent tasks in separate workers only when authorized. Serialize journal writes.
4. Change the test only. Use `dev run red lock -- node lock.cjs` with a signal string identifying the intended failure. Expect exit 1 from the test with the exact marker in its output. Check the failure actually exercises the requirement. Repair the implementation and use `dev run green lock -- node lock.cjs`. Keep the same test bytes and command. For cleanup use the same command under `dev run refactor lock`. After an unsuccessful repair use `dev debug` with id, reproduction, cause and experiment before another green check.
5. Record actual review with `dev review` using id, stage, by, boolean pass and note. Check requirements under spec and then implementation under quality. A claimed worker cannot review under the same label. Respond to rejection with `dev respond` using id, action (accept or challenge) and reason. Accepted feedback requires new work. Challenges return to review.
6. On integrated files run `dev run confirm lock -- node lock.cjs` for every task in a multi-task plan. Use `dev run verify -- node before.cjs` with the original suite. Use `dev diagnose` for costs and failures and `dev history` for detailed evidence. Reopen a task with id and reason to invalidate affected work. Use `dev park` with reason to close without a passing result.
7. Record a decision via `dev finish` using keep, propose-merge, propose-review or propose-discard. No merge, deletion, external review request or publication occurs. After finishing, send `fmp dev handoff` output to a separate process running `fmp dev verify-handoff` on standard input. Keep receipts outside the worktree. A match binds the current local record and files. It does not prove who approved, the absence of bugs or a live deployment.

The file check covers regular tracked and non-ignored untracked files and executable bits. Ignored dependencies, runtime and external state require separate checks. Limits are 20,000 files, 32 MiB per file and 256 MiB total. Symlinks and submodules require manual review. The local journal holds goals, paths, review notes, labels and test fingerprints. Keep secrets out. Before reusing a change on a new task, replay a failure, a passing control and a reserved example using the [improvement cycle](cycle.md).

## Reference library

Use `fmp dev catalog` to list the 15 FMP procedures. Old topic keys are compatibility aliases. The catalog version tracks the old interface only. Related keys direct you to the corresponding FMP procedure.
