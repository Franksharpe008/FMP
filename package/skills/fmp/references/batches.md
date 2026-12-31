# Check a batch before accepting it

First Motion Protocol · Frank Sharpe · MIT

Use this when a source of truth exists for a set of jobs, including the run and a value per job. Give the checker an expected file and a returned file. It leaves the originals alone. Use a trusted reference. A match against an incorrect reference can still be wrong.

## Your files

Save the following column names in the exact order shown, as UTF-8 CSV. Keep IDs and run identifiers as text. Leading zeroes, punctuation, spaces and letter case are significant. In a spreadsheet, export text columns without numeric conversion. The value field can contain quoted commas, escaped double quotes or quoted line breaks. Keep fields to 512 UTF-16 units, files to 1 MiB each and rows to 10,000 per file. Put one expected row per ID. A returned file can contain just its header if nothing arrived.

| Expected file | Returned file |
| --- | --- |
| `id,run,value,keep` | `id,run,value` |
| `004,R2,Dock 5,true` | `004,R1,Dock 5` |

The fourth field accepts lowercase true or false. True marks a protected exception. Both kinds of mismatch require review. Each ID must be nonblank and single-line. There is no inference about price formats, dates or rounding.

```sh
fmp reconcile expected.csv returned.csv
fmp reconcile expected.csv corrected.csv
```

The first example illustrates an old run with the right value. The installed command also accepts a single JSON file, or JSON on standard input, containing only expected and returned arrays. Use the CSV field names as keys, with strings for text and booleans for keep. The JSON size limit is 2 MiB. Use unique object keys.

## How to interpret results

- Exit 0 means the two checks agree and no issues were found.
- Exit 2 with a review report means the two checks agree on a list of issues. Every finding is a pair containing a short issue name and the exact ID.
- Exit 1 means the check failed. Reject the batch until you resolve the error.

An absent expected ID is missing. Extra IDs are unexpected. An ID appearing several times in the returns is a duplicate even when unexpected. Neither implementation chooses a winner from duplicate rows. For a single match, a run mismatch is stale. If the runs agree and the value differs, FMP reports protected for an exception and wrong for an ordinary change. First resolve stale and duplicate rows, then recheck values. Never fill missing work from the reference and call that proof of completion.

The CLI uses a keyed scan and an independent sorted merge. Blood compiled to WebAssembly makes the run comparison in the merge. The browser uses the same two algorithms with a JavaScript run comparison. Data validation and the declared rules are shared, so a specification mistake can affect both.

## Optional adaptive check

Prefer the direct check for this fixed job. When a host already has a read-only model reviewer, import reconcileWithAgent from the package's reconcile export. The host passes a trusted ask callback, project, profile and environment. The callback receives a separate copy of the batch and an optional cancellation signal. It must return an array of [code, id] string pairs. Supply your own timeout, cancellation and provider controls. Only pass information the provider is allowed to receive.

```js
import { reconcileWithAgent } from '@franksharpe008/first-move-protocol/reconcile'
const result = await reconcileWithAgent(batch, {
  ask: approvedReviewer,
  project: 'shift-a',
  profile: 'reviewer-v1',
  environment: 'local',
  budgetMs: 30000
})
```

Replace batch and approvedReviewer with your own validated input and callback. When a review fails, FMP can switch to the local index and recheck the result against the merge. It keeps only the scoped method order, timestamp and revision in the private methods directory. Results, CSV rows and model prompts are outside that record. The preference expires after seven days. Give different reviewers separate profiles. A retry changes execution, never the model's weights. The standalone CSV command makes no model calls and creates no routing history.
