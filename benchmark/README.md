# Compare two workflow guides on the same request

One local model sees a public guide and a fictional request. Each new request starts with an empty conversation. The model has no tools. This measures the effect of supplying instructions to a model. It cannot show that a host selected a skill automatically or that agents actually ran in parallel.

We checked out [Superpowers 7.1.0](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195) and compared the full guide for each task with FMP's. No competitor scripts run in this test. Use trusted local copies. The separate [six-worker study](../BENCHMARKS.md) runs actual coordination helpers.

## Reproduction

Build from this directory using Blood 0.0.30. Supply the FMP skill directory and a path to that Superpowers checkout. Running a round requires the local model named in [main.blood](main.blood) already installed and served by Ollama at the loopback address there. The program uses curl without a proxy or shell interpolation. Leave the output logs outside the project. Do not use private prompts or guides.

    blood check
    blood test
    run="$(mktemp -d)"
    blood build contest.main --dev --opt 3 --lto off -o "$run/contest"
    "$run/contest" matched > "$run/cases.json"
    "$run/contest" matched ../package/skills/fmp "$SUPERPOWERS" > "$run/replies.jsonl"
    "$run/contest" report-matched < "$run/replies.jsonl" > "$run/pairs.json"

Keep the raw attempts, prompt and generation counts, cache counts, scores, guide fingerprints and run order together. Each draw has 20 different requests. Two seeds give 40 pairs and 80 responses. A repeated seed or prompt is a replay. It does not increase the number of independent requests.

## What we scored

- **Brainstorming** requires the four requested lines, a named measure, a digit in the measurement or stopping rule and at most 100 words. A person still needs to check whether the experiment is feasible, economical and worth trying.
- **Creative work** requires two sequences of three labeled beats and one pick, an anchor word, no banned terms and at most 120 words. The check recognizes simple plurals. It does not assess beauty, storytelling, semantic repetition or originality.
- **Team decisions** check the leading decision against a prewritten key based on dependencies, shared writes and the cost of splitting work. No workers run here.
- **Completion** checks the leading decision against the current facts. It does not judge a model's explanation. A correct label can accompany a poor reason.

The checker ignores blank lines and leading punctuation on labels. Word counts use whitespace. Unfinished outputs always miss. The answer keys stay outside model input. A summary requires the full sequence and rechecks the grades. Timing uses the model server's total duration, including prompt evaluation and generation. The median of peer time divided by FMP time uses only pairs where both passed the mechanical checks. Model loading, prompt caching, reply lengths and other work on the machine can affect these numbers.

## Keep the first round visible

The initial diagnostic used the [general creative reference](../package/skills/fmp/references/originality.md), the team reference and the evidence reference. The last one teaches how to evaluate a reusable lesson. It was a poor match for checking completion and the model frequently imitated the example record. Retain that round separately. To replay it omit `matched` and use `report`.

The second round uses [new cases](matched.blood) and matches the installed guide names on both sides. It uses brainstorming for both experiments and silent concepts, dispatching-parallel-agents for team decisions, and verification-before-completion for conclusions. FMP supplies these via `fmp dev guide NAME`. The comparison reads the same records directly from the catalog. Each side receives the complete corresponding guide. The task wording, order balancing, response budget and grader are shared. The two rounds use different questions and guide selection, so subtracting one score from the other would not isolate a product improvement.

## Replay the plugin comparison

Use a trusted local checkout at the upstream revision above. The bridge imports its OpenCode v2 plugin and the local FMP adapter. Each sees a single top-level message without the grading key. We call each hook twice on the same event and require the second call to leave it unchanged. The synthetic host only implements the registration and context functions used by the two plugins. It cannot contact a real agent.

    "$run/contest" probes > "$run/probes.json"
    node context.mjs ../package/skills/fmp "$SUPERPOWERS" "$run/probes.json" > "$run/capture.json"
    "$run/contest" inputs ../package/skills/fmp "$SUPERPOWERS" "$run/capture.json" > "$run/manifest"
    "$run/contest" context ../package/skills/fmp "$SUPERPOWERS" "$run/capture.json" > "$run/responses.jsonl"
    "$run/contest" inputs ../package/skills/fmp "$SUPERPOWERS" "$run/capture.json" | cmp - "$run/manifest"
    "$run/contest" report-context < "$run/responses.jsonl" > "$run/scores.json"

The driver places the captured context before the corresponding guide in each system prompt. The local model receives one user request and cannot call tools. We preserved the earlier scorer, including its first-word rule. The experiment measures the model’s response time to the combined instructions. Hook execution and actual worker execution are outside the timed interval.

For a private review, use an independent shuffle string. The output contains exactly 16 pairs of raw replies to business and creative requests. Keep the key and the underlying records separate from the reviewers. Check both files for identifying phrases before distributing anything.

    "$run/contest" ballot-context "$(uuidgen)" < "$run/responses.jsonl" > "$run/ballot.md" 2> "$run/key.csv"
    "$run/contest" ballot-matched "$(uuidgen)" < "$run/replies.jsonl" > "$run/other.md" 2> "$run/other-key.csv"

A pair uses the same task, seed and model, with each workflow’s own instructions. The scorer can establish that a label or required term was present. Reviewers should track feasibility, originality, staging and ease of reuse separately, allow a tie or neither, and write their reasons before decoding the key. A reviewer recognizing a previously seen idea should mark that pair as familiar.

## Check for a first-choice bias

Use the fourth set of 20 fresh questions. Team and completion prompts reverse the listed options. The grader, generation limits and alternating order are unchanged. Use a new output directory for each round. The manifest covers the serialized model requests in trial order. Keep the raw responses and key private when asking for a blind review.

    "$run/contest" holdout-probes > "$run/holdout.json"
    node context.mjs ../package/skills/fmp "$SUPERPOWERS" "$run/holdout.json" > "$run/hooks.json"
    "$run/contest" holdout-inputs ../package/skills/fmp "$SUPERPOWERS" "$run/hooks.json" > "$run/before"
    "$run/contest" holdout ../package/skills/fmp "$SUPERPOWERS" "$run/hooks.json" > "$run/holdout.jsonl"
    "$run/contest" holdout-inputs ../package/skills/fmp "$SUPERPOWERS" "$run/hooks.json" | cmp - "$run/before"
    "$run/contest" report-holdout < "$run/holdout.jsonl" > "$run/results.json"
    "$run/contest" ballot-holdout "$SHUFFLE" < "$run/holdout.jsonl" > "$run/review.md" 2> "$run/key.csv"

Use a fresh private value of 16–256 bytes for SHUFFLE. Answer order alone cannot explain an outcome when the tasks also differ across rounds.

## Repeat the transfer round

Follow the preceding commands in a fresh directory, replacing each occurrence of `holdout` with `transfer`. Use the agent build and guides from the same revision as the benchmark. The fifth set uses two new seeds, six new team questions, six new verification questions and eight new business and storyboard briefs. Keep the request hashes and captured hook text before running inference. Confirm the hashes afterwards.

For a separate check of the team's advice, pipe the request text of each D case from `transfer-probes` to `fmp team check`. Compare its mode with the expected decision in [the case list](transfer.blood). This examines the advice before inference. Report what the model actually answered separately. Neither step authorizes starting workers.

## Check the same prompts after a revision

Capture both runs independently with the transfer procedure and compare the two input manifests. Confirm that the questions, seeds, order and control requests are unchanged. Separate the advisory text a plugin supplied from what the model actually said. To verify the results and create a shareable comparison, run

    "$run/contest" audit-replay "$first/transfer.jsonl" "$second/transfer.jsonl" > "$run/changes.json"

Use the two transfer response paths in place of the example filenames. Keep raw replies private. The audit checks each record and recomputes each grade. It refuses swapped order, missing rows, and changed control guides. It reports whether response text changed even when the score stayed the same. Digest comparisons record equality of saved text. They cannot establish why an agent picked an answer.

## Check the same replies independently

The review pass reads the exact request and the raw reply, with no grade, product name, seed or answer key. Use `fmp inspire --check` for a brief or storyboard and `fmp team check --reply` for a split decision. Both accept a JSON object on standard input with the two string fields `request` and `reply`. Keep the result even on exit 2. The native equivalents are `fmp-agent draft-check` and `fmp-agent team-reply`, which return the state in the JSON. Match by draw, case, seed, arm and digest before joining to the original grades. Keep the initial check separate from a revision using those cases. The saved checks contain no new model turns.

## Unseen answer review

For this round use `fresh-probes` to write the questions. Run `context.mjs` with the FMP skill directory, the pinned checkout and that question file. Save the output outside the repo. Use `fresh-inputs` with the two directories and that capture to freeze the 80 requests. Use `fresh` with the same arguments for the actual run. Feed the complete log on standard input to `report-fresh` or `ballot-fresh` with a private shuffle string. Keep the answer key on standard error separate from the ballot.

For each of the 56 business, scene and team answers, apply the frozen checks above without retuning on this draw. Join by case, seed and arm only after evaluating the answer. Test durations include the model call only. A missing or interrupted answer cannot be silently replaced.

## Inventory replay

This is a practice set. Keep the original unseen results in place. The order decision, two paraphrase controls and the independent counterexample each have two seeds. The matched score uses the original decision grader. Review the explanations separately. Only the matching skill changes between the arms.

Use the same model, two skill roots and plugin bridge as in the fresh draw. Write the questions with `inventory-probes`, capture context with `context.mjs`, then call `inventory-inputs` with the FMP root, pinned Superpowers root and capture. Freeze the input list before running `inventory` with those arguments. Pass the complete log to `report-inventory` on standard input. The final input list SHA-256 was `265dd9081bd5d417c24e6bdf63e80e52217312b13fc8d69ba22de59ec67b1959`. Keep the two decisions for a single question separate from evidence on independent tasks.

To export the tuning history, run `inventory-practice` with the ordered file stems of the single-arm attempts. Each stem requires a two-line .inputs capture and a matching two-row .jsonl record. The command rechecks the task, order, model, seed and original decision grades. It exports a decision and fingerprints for each reply. It cannot verify the contents of a prompt from its fingerprint alone.

## Replay one failure

Choose one ID from the original fresh draw. Keep its original two seeds and which workflow answers first on each seed. Save the original answers. Keep every attempt in a separate file.

1. Capture both plugin contexts with the original question file. Run `focus-inputs` with the FMP root, pinned Superpowers root, context file and one question ID. Require the two Superpowers request fingerprints to match the original draw exactly.
2. Use `focus` with the same four arguments. Record all four replies. Execution filters the original draw in place so removing earlier questions cannot change the order. The local model may still give different answers for the same input.
3. Send that four-row log to `report-focus` with the question ID. The report rejects an incomplete pair, mixed question IDs, inconsistent guide fingerprints across a pair of seeds, swapped ordering and altered grades. A passing score covers the mechanical brief. Review the actual plan for feasibility before leaving the case.
4. Use `focus-practice` with the ordered stems of paired FMP-only development runs to make a separate history. Each stem identifies a two-row .inputs capture and a two-row .jsonl file. The export preserves the original grade. A later fix never replaces the initial result.

The short replays change prompt-cache history. Treat their timings as diagnostic. A claim about overall speed or creative quality needs new problems and independent review.
