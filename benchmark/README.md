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
