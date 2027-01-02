# Check a work queue before routing it

A trusted host supplies the current work and evidence. Blood checks each job using exact identifiers, evidence expiration, required tests, reviewer separation and upstream readiness. FMP emits recheck when evidence fails or a dependency has not cleared. It emits review when the evidence passes and human judgment is required. Ready means the declared checks passed. No state grants permission to release work.

## Start locally

Run the following from the unpacked package with Node 20 or newer. All examples use a new temporary folder and synthetic data. Replace the example with your own trusted JSON when ready.

~~~sh
tmp=$(mktemp -d)
node skills/fmp/scripts/fmp.mjs team assess < examples/readiness/batch.json > "$tmp/receipt.json"
node examples/readiness/receive.mjs examples/readiness/batch.json "$tmp/receipt.json" | node skills/fmp/scripts/fmp.mjs team route
~~~

The receiver rechecks its own current batch. In the example a protected version was changed, the model picked the wrong queue, one job requires a human, and one is ready. A different run, changed work, different checks or any edit to the receipt invalidates it. The example sends no messages.

## Trusted inputs

Use UTF-8 JSON objects with distinct field names. The batch has protocol fmp/readiness/1, a batch name, integer revision, integer now and 1–512 items. Use up to 64 distinct dependencies and 1–64 distinct required checks per item. Batch, job, destination and test names are short ASCII identifiers. Each item includes id, a list of dependency IDs called needs, a tests list, a human boolean, work and proof. Work contains run, version and artifact as nonempty exact strings. Set proof to null when missing. Otherwise include the three recorded strings, author, by (reviewer), expires and a checks object of booleans named in tests. A false or absent check requires rechecking. The caller supplies stable authenticated identifiers and a trusted clock. Use a consistent time unit between zero and 2,147,483,647 inclusive. At expiration evidence is stale.

The receiver must reconstruct the work from trusted records. Refresh the revision and the affected works’ versions whenever a dependency or policy changes. Matching strings cannot establish the truth of an upstream report or authenticate a reviewer. Never trust a model to supply the current batch, clock, destination policy or approval. The input digest detects change, and is not a signature. Reassess when the time snapshot changes. The check only describes the instant supplied by the host.

- The assess operation accepts the batch and produces the receipt.
- The receive operation requires current and receipt. It rejects a mismatch.
- The route operation also requires destinations and proposal. Map ready, review and recheck to distinct local queue labels. A full proposal maps every job to a permitted label. It is treated as untrusted. A null proposal explicitly requests direct calculation. A malformed proposal, stale receipt, unknown dependency, cycle or repeated identifier stops the request. No command actually writes to a queue.
- All three operations accept --stream for newline-delimited requests. Match one response per input, check the returned batch identity and permission flag, and treat rejection, truncation or a missing reply as a hold. Keep lines below 2 MiB including the receipt. The direct calculation may be faster than asking a model when rules are fixed.

## Agent context

The connector is off until exported and loaded separately. To share compact work state in a dedicated trusted session, set FMP_WORKSPACE to the absolute current project, FMP_TEAM_INPUT to an absolute local file and FMP_TEAM_DIGEST to the SHA-256 of the exact approved bytes. The file must be regular, at most 1 MiB and contain at most 32 jobs. Only give this opt-in context to an authorized model. Batch name, revision, job IDs and states are visible to it. Use non-sensitive IDs. No reviewer names, raw evidence, labels or answer key are attached by this feature. Claude Code reads the snapshot at startup. The OpenCode controller checks again when preparing context. Create a new session when rotating inputs and always recheck before relying on a result. Unknown scope or a changed snapshot means no usable advice. The optional FMP_TEAM_REASON setting adds general reasoning cues only when set to 1. Treat it as experimental and leave it off by default.

## Persistent development controller

The dev session command reuses the local Node process for a single authorized controller on a trusted worktree. Each request is one line with args (the arguments after dev) and input (the regular payload). Revisions, current worktree and required tests are still checked on every action. The optional launch argument is a JSON array of exact trusted test commands, each an array starting with an absolute executable. No tests are allowed by default. This interface can update the journal. Never connect it directly to untrusted model output. Tests inherit normal host privileges. Do not pass secrets through command arguments. Restrict commands to approved checks, close standard input when finished, and stop on rejected or failed results. No background listener is installed.

## Check a scheduling decision or completion claim

Use `fmp team check --draft` on a plain two-job description. It gives a checked two-line recommendation when the jobs, costs and constraints support one. Unclear inputs require review. This never starts work.

Use `fmp ready --screen` on a plain description of a delivery to look for missing evidence before writing a success message. A reported conflict can produce a recheck recommendation. The screen cannot verify a delivery or grant approval. Always inspect the current receiving copy and required checks. For actual handoffs use the existing verification workflow.
