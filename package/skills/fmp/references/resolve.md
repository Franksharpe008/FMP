# Check a structured answer

First Motion Protocol · Frank Sharpe · MIT

Run `fmp resolve work.json` or send one UTF-8 JSON document on standard input. The standalone skill uses `node scripts/fmp.mjs resolve work.json`. The module export is `resolveWork` from the package's resolve entry. It makes no model calls. Inputs stay in memory.

Use one or more supported fields in input. Keep prices in a single integer unit, for example cents. The candidate field is optional. A candidate is a proposal, never a trusted source of requirements.

~~~json
{
  "input": {
    "files": { "extension": "csv", "names": ["list.CsV","feb.csv.bak","APR.CSV"] },
    "stale": { "run": "A7", "version": "v1", "rows": [["001","A7","v1"],["002","A6","v1"]] },
    "prices": { "region": "East", "old": 700, "new": 800, "protected": ["ZX"], "rows": [["ZZ","East",700],["ZX","East",700],["ZY","West",700]] },
    "frames": { "first": 10, "last": 24, "step": 4 }
  },
  "candidate": { "files": ["list.CsV","APR.CSV"], "stale": [], "prices": [800,800,700], "frames": 4 }
}
~~~

The checked answer keeps both filenames and four frames. It returns job 002 as stale and prices of 800, 700 and 700. The input stays unchanged.

- **files** uses an ASCII alphanumeric extension up to 20 characters. It compares only the final suffix, ignoring case, and retains original order and spelling.
- **stale** expects completed jobs only. Each row is a unique ID, run and version. A changed run or version makes a row stale. The Blood module and an independent string comparison must agree.
- **prices** expects unique IDs, exact region strings and nonnegative integer amounts. Protected IDs must exist. Prices change only in the stated region when the old amount matches and the ID is unprotected.
- **frames** uses nonnegative whole frame numbers, an inclusive upper bound and a positive step. The last sample need not land on that bound.

Use unique JSON keys, at most 10,000 rows per field, nonblank text up to 512 UTF-16 units without control characters and integer inputs no larger than one trillion. Keep the document within 2 MiB. Output is a fresh JSON object. The source field distinguishes a direct local calculation, agreement and recovery. Kept and repaired list the fields. Discarded means an invalid candidate shape or extra keys were removed. The checker cannot establish that supplied business requirements are correct. A failed validation or disagreement returns exit 1 without a checked answer. Do not run a guessed rule or treat a refusal as a pass. Use reconcile for missing and duplicate work.
