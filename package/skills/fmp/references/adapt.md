# Source-aware adaptation

Frank Sharpe · First Motion Protocol

Run `fmp adapt job.json` with a language, source excerpt and optional candidate excerpt. The language can be Python, JavaScript, Ruby, Rust, C++ or Swift. Use a JSON string for each excerpt, up to 64 KiB. Unknown languages can provide comparative evidence but get no inferred source rule. This command reads supplied strings only. The normal directory scan still looks only at names.

The initial rule looks for a possible repeated linear membership lookup. A set may help when keys are stable and hashable. Reject a substitution that changes equality, case, duplicates, order or memory requirements. This is a pattern hint. It cannot resolve aliases, types, control flow, Unicode normalization or arbitrary comments. It never rewrites or executes an input. The presence of an index does not prove the right data was indexed.

For a measured comparison add an evidence object with language in lower case, sourceId and candidateId taken from the corresponding before and after results. Include cases and fresh in the normal evidence format with at least three distinct cases, one separate reserved input and at least three measured pairs each. Outputs and times come from the caller. A source change invalidates the supplied identity. Digests detect mismatches and cannot authenticate who ran a trial.

From a trusted source copy, run `python3 examples/adapt/measure.py measurements python javascript` to create a fresh directory of example records. Without language arguments the optional harness also requires Ruby, clang++, rustc and swiftc on the path. Only this explicit harness compiles or runs the included programs. Review the programs before running. The generated files include a job object which can be sent back to adapt.

Each pair selects absent string IDs in order and preserves repeated misses. Both paths include constructing the index when used. Each language uses the same four sizes and alternates execution order. The last case is reserved. The inside-program timer measures lookup work. The process timer includes start, input and output. Both exclude compilation, generating cases and checking the recorded results. The Blood decision uses the inside-program timings. Compare the process results before adopting a change.
