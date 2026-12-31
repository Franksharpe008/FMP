# Verify every measured pair

Frank Sharpe · FMP 0.7.2-rc.3 · MIT

## Independent jobs

Use `fmp cycle --batch` with one UTF-8 JSON array on standard input. Each element contains a short unique `id` and the ordinary [cycle request](cycle.md) under `request`. The maximum is 128 jobs and 2 MiB. Group only independent work in one authorized scope. Jobs run in order without saving checkpoints, executing submitted programs or contacting a model. Invalid input stops the batch without returning partial results. The response preserves every job's value and lists open IDs in `review`. Use a normal cycle to save a single handoff. If an application already has the library loaded, it can call `cycle(request, cwd)` from the package's cycle export directly.

## Strict gain audit

1. Before experimenting, record the original input and expected output for each case. Reserve independent examples. Freeze the roster separately and compare it against the submitted roster. Choose the strongest valid existing workflow under the same setup. Register multiple baselines separately.
2. Collect the complete time from request to verified answer on each side. Include retries and all setup in that scope. Preserve raw observations, branch by model, and use trustworthy evidence from outside the candidate.
3. Pass a JSON document on standard input to `fmp gains`. For combined work the same object may be supplied as `gains` in a cycle.

The input requires a short `scope`, a `repeats` count from 3 to 32, a `roster` of 4 to 256 records and an `observations` array. Each roster record contains `id`, distinct `input`, `expected`, and a boolean `reserved`. Supply three or more development inputs and at least one reserved input. Each observation contains the same `id` and `input`, a one-based `repeat`, exact JSON results `before` and `after`, and positive `beforeMs` and `afterMs` from 0.001 to 86400000. A known reference digest can replace a large value when computed independently on both sides. For missed pairs omit the observation and keep its case in the roster. The missing pair counts against coverage.

Blood checks each pair. Both sides must match the target for speed credit, with at least 15% less elapsed time. A correction counts if the original failed and the exact replacement incurred no slowdown. Corrections never earn speed ratios. Timings round conservatively. The separate count for double speed requires half the elapsed time. A cycle with positive aggregate trial results also checks its last measured round against the per-pair standard. The older review and adoption commands retain their original criteria.

Exit code 0 means every registered pair met the stated rule, 2 means review, and 1 means invalid input. Inspect the issues and totals. Automatic timing, human preference scoring, independent custody of the roster and detection of fabricated observations remain the caller's responsibility. No finite test set can establish a universal gain.
