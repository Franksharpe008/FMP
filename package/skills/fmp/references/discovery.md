# Learn a transformation from examples

Frank Sharpe · MIT · FMP 0.7.0

Use this for repeatable changes to lists of short text values, such as cleaning item labels before an import. FMP searches for an ordered sequence of built-in operations. The agent supplies the task definition and trusted examples. A program is data. No new JavaScript, shell command, prompt instruction or model weight is created. The search cannot invent an operation outside the vocabulary.

## Try it with your own examples

In the package root use Node.js 20 or later. Set FMP_HOME to a private absolute directory and FMP_PROFILE to a stable model or tool profile. The example below uses temporary storage. The installed command can replace `node skills/fmp/scripts/fmp.mjs`.

```sh
export FMP_HOME="$(mktemp -d)"
export FMP_PROFILE=editor
node skills/fmp/scripts/fmp.mjs discover < examples/discovery/labels.json
node skills/fmp/scripts/fmp.mjs discover < examples/discovery/extension.json
printf '%s\n' '{"family":"catalog-labels","version":"v1","input":[" Sun ","SUN"," Ice "],"expected":["sun","ice"]}' | node skills/fmp/scripts/fmp.mjs apply
```

The first example infers a sequence. The second adds sorting while checking the earlier sequence as a starting point. Set compareSearch to true only when paying for both searches is useful. The ordinary seeded run skips the separate cold comparison.

Change the example file outside the package. Pick a family and a version. Supply 3–12 labeled examples and 2–12 additional reserved pairs, each containing input and expected arrays of at most 48 strings with at most 192 characters per string. Keep the reserved outputs separate from the person or agent inventing the method. Use distinct inputs across both sets. FMP does not see the reserved answers during search. Passing a small suite cannot prove correctness on every input. Repeating an experiment with the same examples is a replication, not new evidence.

- A baseline is an optional sequence of up to eight approved operations. The default is the identity function. Once a method is active, it supplies the comparison. Compare against a real existing shortcut before claiming a speed gain.
- Allowed operations are trim, compact (collapse whitespace), lower, upper, nonempty (drop empty strings), unique (retain the first), basename (last path component), stem (remove the final extension), sort (JavaScript string order) and reverse. The search tries up to six operations per candidate. It merges identical training outputs and caps each search at 5,000 trials, a 1,200-entry queue and a shared 1.2-second search deadline. It can miss a valid program. The budget excludes process startup and final verification.
- Optional checks include idempotent, keep-count, nonblank and unique. Each runs six synthetic probes. The Blood engine compares baseline and candidate training decisions. All reserved outputs and declared checks must pass. Fewer steps for equally correct results are a simplicity improvement. The program checks no external clock-based speed claim.
- The optional openQuestion shows a synthetic input on which two methods that agreed on the examples diverge. It is evidence of ambiguity. Resolve it with an authorized label and new tests. Never let the method choose its own desired answers.
- `apply` accepts up to 4,096 short strings. Without expected it marks the answer unverified. A mismatch with a trusted expected output withdraws that profile's method. After a miss, add the corrected case and replay previous controls with new reserved cases. Use a new version for changed objectives. `challenge` can test a new proposed set of checks against a saved method without changing its terms.

## Background and transfer

Use `research` in place of `discover` for one detached local experiment and `status JOB` for the result in the same project and profile. The worker receives examples through a pipe. It has no web crawler, model client, resident scheduler or recurring charge. It performs bounded local search and records a compact receipt. If a worker is interrupted, inspect status and current state before resubmitting. Having a saved preference never grants permission to access a provider.

For a new target profile use `discover` with fromProfile set to the original source profile. Supply new example and reserved sets distinct from the source evidence. The receiving profile must pass those checks before the interpreter can reuse the method. Each imported method keeps a fingerprint of the source scope and its exact revision, without copying source examples. If that revision is replaced, expires, fails a new check or is removed, the dependent method pauses. A transfer from an older installation without that link also needs rechecking. Supply fresh reserved examples and a verified source revision, or learn an independent method from corrected examples. A failure on the receiving profile never deletes the original. People and projects stay separate. This tests software portability. An actual model needs a separate live trial. It is unsafe to assume extra guidance improves that model.

## Preferences and retention

The optional preserve field on a confirmed person or work record accepts order, case or duplicates. Both scopes apply. They exclude relevant operations during search. For example, preserving order excludes sort and reverse. The optional person field style accepts brief, detailed or standard. The explicit `prepare` command adds this style cue without copying the person's name. Always recheck current intent. A changed preference revision, project goal or constraint invalidates matching for this feature. Waiting and satisfied work cannot start discovery or apply a method. Active records expire after seven days. Expiration disables reuse without erasing the files.

The private methods folder stores operation names, fingerprints of scope and examples, revisions, timing and job summaries. Fingerprints can be guessable. Use sanitized examples and keep that folder private. Stored research results contain synthetic edge cases, never raw training lists. With clients stopped, remove learned- and job-prefixed files from the intended person's methods folder to reset this feature. Removing a checkpoint does not erase all history.

## Reproduce

Run `node examples/discovery/benchmark.mjs` to compare eight alternating pairs with new CLI processes. Initial learning cost is measured separately. Run `node examples/discovery/models.mjs` only when both named models are available locally in Ollama. It makes 24 local requests using fictional labels and temporary stores. It keeps direct model performance, extra guidance, and verified interpreter outputs separate. It has no cloud fallback.
