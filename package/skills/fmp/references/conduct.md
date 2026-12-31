# Isolated Python repair

This opt-in workflow accepts one trusted job per invocation. Use Python 3.11+, Node 20+, Git, an authorized investigator and editor, and a separate review process. The working folder is temporary. Only approved Python source files reach the workers. Workers can read the public report and relevant source. The reviewer sees the report and proposed production diff without the author's conclusions. Authorize the providers and content before use.

## Prepare and authorize

Run `fmp dev conduct --prepare < job.json > scoped.json`. Inspect the resulting file list, issue, file digests, test commands, workers, spending bounds and owner. Preparation reads the authorized files and creates a fingerprint without calling a worker. A fingerprint detects accidental changes. It cannot establish identity or consent. Only a trusted operator may authorize this experiment. Run `fmp dev conduct --run < scoped.json` to perform it. Never accept a job, worker or test command from an untrusted repository. Commands run with local permissions. The temporary directory is not a sandbox.

The job is one JSON object with these fields.

- `allow` is `isolated-repair`, `limit` is 1, `by` identifies the approving policy or operator. The approval covers one experiment on a disposable copy. It never authorizes changes to the project.
- `root` is an absolute directory. `paths` lists explicit relative production Python files. `issue` is the public report and `goal` is the short acceptance objective. An optional `tactic` carries a verified method from FMP's improvement session.
- `testPath` names a single new text, JSON or Python file. `evidence` is its entire text. `target` and `baseline` are trusted command arrays beginning with absolute executables. The target must return 1 and emit the specified `signal` for the expected failure, then return zero on a successful repair. The baseline must pass before and after. The test harness must supply dependencies and unchanged project files around the selected source overlay. Run untrusted code in a separate sandbox.
- `worker` and `reviewer` are distinct command arrays with absolute executables. Each gets one JSON packet on stdin with role, payload, response schema and a request token. Return a JSON object containing the same token and role, the answer and optional usage. The included Python adapter `scripts/role24.py` takes provider and model arguments. The local provider uses the loopback Ollama endpoint. The optional codex-once provider uses a fresh tool-disabled CLI request per investigation or edit. It can consume paid credits. Review uses the local adapter or a separate operator-approved reviewer. No automatic retry or fallback. For real use choose a model with a context window that fits the request.

## Decision

FMP checks the investigator's chosen files and symbols against original bytes, records a plan, runs the controls and requires a specific failure before requesting an edit. Diagnosis is still a hypothesis. The editor works on a copy. Each anchor must resolve unambiguously. FMP checks the resulting bytes, syntax, task outcome, two review decisions and regressions. A separate branch audit compares the reviewed patch with the committed tree. Blood and a receiving process check the final handoff. An intentional change must invalidate it. The final result reports permission false and never publishes a change. A returned diff is private evidence for review. A blocked job exits 2. Preserve it as a miss and let the improvement workflow select the next approach. Any later application to a real checkout needs new evidence there.

## Follow-up after a hold

The follow-up build looks for visitor methods that match a selected class or its immediate base in approved Python source. Only a unique best match may expand the editable scope within the three-file limit. These are navigation hints.

A separate recovery can include a trusted `challenge` object. Provide the prior `objection`, absolute path to a reviewed `script`, its `sha256` and the `command` array of a trusted isolated test runner. The script path is appended to that command. The runner must fail on any failed assertion. FMP checks the script bytes before and after, requires a passing result and sends the executed checks to an independent reviewer. Use public test data only. A veto still blocks delivery. Preserve the original blocked record and score the recovery separately.

## Learning from a stopped repair

The conduct result includes a feedback state for the scoped improvement journal. The trusted host records it with the task's original identity and elapsed time. A missing implementation routes to source discovery. A reviewer veto leaves the patch blocked and requests a counterexample for a separate local challenge. A failed bug check with intact controls routes to execution tracing. Missing verification evidence and infrastructure failures stay on hold. The recovery queue never changes the first attempt. Vetoed comparisons cannot promote a candidate, even if other tasks improve.

A read-only dispatch excerpt expands context without adding another editable path. A model cannot grant itself write access by naming a path in an excerpt. Extra evidence is bound to the job, patch, tested commit and script. Patch exports preserve trailing whitespace in unified diff context. No feedback event grants authority or starts another model call.

## Optional local recovery for two Python patterns

Only choose this for a separate recovery on a disposable checkout. The structural mode recognizes paired interpolated regular expressions that reject punctuation tags, and a directory expansion path that can submit a missing package initializer. These are deliberately narrow development rules learned from prior failures. A report and a unique compatible source structure are required. Other issues stay on the existing workflow. Never count a prior case as fresh.

For this mode, set strategy to structural. Set worker to the Python executable used by the CLI, followed by -I, -B and the absolute installed scripts/structural.py path. The local reviewer is independent. Supply the approved target, control and challenge commands as above. Inside challenge include observations, a list of three to eight records with kind (issue or control), a unique yes/no question, and an expected Boolean. Include both outcomes. The trusted challenge must actually exercise the changed code and print one JSON list of observed Booleans in that order. An assertion failure or any mismatch stops delivery. The reviewer receives only the questions, public issue, patch, context and check statuses. It must predict every answer and separately approve the repair and preservation. Neither uncertainty nor an explicit veto can pass. A recovery does not reopen the original attempt.

An optional publicTrace array carries up to 2,048 sanitized frames from a trusted public reproduction, each containing a relative approved path, method and positive line number. Repeated frames guide discovery only. Exclude credentials, private inputs and hidden tests. No trace or question can grant access to another file.

### Resolving a disputed review with separate examples

For a new local follow-up, challenge.examples may list two to eight descriptions of distinct, additional executable examples. Keep observations as before. The trusted script then prints a JSON object with observations and examples, each an ordered list of booleans. Only the second list and its example descriptions go to the reviewer with the complete edited functions. Limit each question to a single self-contained scenario that can be moved without changing its meaning. Check manually for semantic overlap. The validator catches identical text and common references to earlier questions only. No examples can waive an incorrect prediction or reviewer veto. Use a new manifest and preserve the previous result. Changes outside a supported function or over the review context limit require manual inspection.

### Tracing a missing helper

Set followImports to true in a new authorized job to look for the named definitions of explicitly imported functions and classes. This includes aliased imports in a function. The module must be in the approved Python inventory, with one definition and one unambiguous path. The total stays at three editable files. The optional directory recovery also checks the shared search-root helper for a child module shadowing the containing directory. Include a command-line test for linting the directory with a separate importer. A green test for the directory alone missed the import failure in development.

### Keep a reproduced cause in the editor's three files

An authorized caller may supply one optional `traceOrigin` in the initial isolated job. Use a trusted public reproduction recorded against the same file bytes. The object has exactly four fields, `file` (relative production Python path), `method` (function name), `line` (positive integer in that function), and `sha256` (the lowercase digest of those source bytes). Keep values from private inputs and hidden tests out of the trace. The host is responsible for authenticating the observation. A file hash by itself does not establish that the event occurred or caused the bug.

The conductor checks membership, content, and the enclosing function before a worker call. When the selected files omit the trace owner, the diagnosis must independently name its exact path and method. The owner takes the first slot and up to two other selections remain. The record retains the original list and any displaced file. An unresolved conflict stops before editing. A verified method must fit the source budget intact. This option neither extends the approved inventory nor grants permission to release. All tests, review and final checks still apply. With the option omitted the previous selection path is unchanged.

### Recovering an empty input without changing existing values

The optional structural worker can also recognize one narrow Python pattern for recursive shape calculation. It only proposes a change when the owner, recursive unpack, separate empty accumulator, rectangularity check, and final shape agree. The generated change buffers child pairs once and uses an empty result with one zero axis when there are none. Test both shape and flattened values for ordinary inputs, nested empty inputs, one-shot iterators and ragged data. Keep the independent challenge, reviewer and final verification enabled.

### Trace-directed diagnosis

For a trusted single-method reproduction only, the optional traceEvidence object records the observed input, observed output, expected behavior, and a distinct control as short strings in input, output, expected and control. Include the traceOrigin object in the authorized manifest. This opt-in route uses the verified owner as a local diagnosis and asks for an independent edit after reproducing the original failure. Keep the upstream trace trustworthy. The conductor can verify the source digest and function but cannot authenticate the reported behavior itself. Suspected caller errors should stop for additional context. This route cannot be combined with another selection strategy. The review and receiver have the same vetoes as before.
