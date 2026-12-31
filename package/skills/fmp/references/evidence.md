# Paired evidence

Use a single JSON file. This example is synthetic. Replace every input, expected value and run with observed results for the task. Use the same model, evaluation, tools and resources on both sides.

```json
{
  "id": "csv-import",
  "profile": "default",
  "tags": ["csv", "files", "import"],
  "lesson": "Check the final file extension regardless of letter case and skip temporary backups.",
  "cases": [
    {"id":"miss","input":["a.CSV"],"expected":1,"runs":[{"before":0,"after":1}]},
    {"id":"control","input":["b.csv"],"expected":1,"runs":[{"before":1,"after":1}]},
    {"id":"edge","input":["c.csv.tmp"],"expected":0,"runs":[{"before":0,"after":0}]}
  ]
}
```

Run the following from the project, using the skill's full path or the installed fmp command.

- `fmp review evidence.json` grades without saving. Check the actual inputs and outputs and test one additional fresh case. The local approval code binds a particular file to the review. It does not authenticate the reviewer or verify the origin of the results.
- `fmp adopt evidence.json CODE` saves the reviewed lesson to its project and profile. Only the lesson, tags and score summary with a digest and time are retained. Delete temporary evidence when appropriate.
- `fmp list` shows active checks. `fmp retire ID` disables a lesson. `fmp revert ID` restores the previous state after an update or retirement. Set FMP_PROFILE to the same profile when reverting. Adjust a lesson by testing and adopting a new version with the same ID.

For speed trials, include positive beforeMs and afterMs in each pair, at least three runs per input. Alternate the order. Keep the inputs, acceptance criteria and conditions fixed. Results are evaluated as JSON values with exact array order and order-independent object keys. Each case needs a distinct ID and input. Exact answers are only as good as the evaluator. For judgment calls, use independent review and supply the resulting ratings against a fixed threshold.

## Choosing keywords

Use two to four specific keywords likely to appear together in the next request. Matching requires at least two distinct terms and at least half of the distinct tag concepts. Case and simple English plurals are normalized. The matcher does not translate synonyms. Try an ordinary follow-up and a similar but unrelated task using `fmp start`. Use `fmp retire ID` if relevance is wrong. Longer keyword lists make activation harder.

## Check transfer

Add a top-level `fresh` case with a distinct ID, input and the same number of pairs as each scored case. It can veto a lesson but cannot raise the grade. All candidate outputs must pass. For a speed decision, at least 80% of fresh pairs must save 15% or more, with complete timing and no observation over twice as slow. A review without `fresh` is a preliminary grade. The local history command permits manual verification. Only pin cross-project notes with a passing fresh check. Inspect model scope and semantic relevance yourself before adopting.
