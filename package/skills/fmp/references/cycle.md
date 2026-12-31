# Everything RSI in First Motion Protocol

Frank Sharpe · Local guide · FMP 0.7.2-rc.3

Use one small, repeatable improvement at a time. Fix the affected work first. Record only a reusable lesson, scope it to the right person, model and project, then test whether it still holds on the next task. A successful result is a chance to check a boundary, eliminate waste or try a different creative idea. Keep the original when a change loses quality.

## Run one cycle

From the source directory, run `node skills/fmp/scripts/fmp.mjs cycle < examples/resolve/cycle.json`. With the global command installed use `fmp cycle` instead. The bundled example combines a silent animation brief, a batch audit and four structured checks. It should keep the price and frame results, fix the filename and stale job results, suggest three creative directions and recommend the next experiment. Replace example data with approved inputs.

The cycle reads one JSON object on standard input. Give it a short goal plus at least one of these fields.

| Field | Input and decision |
| --- | --- |
| brief | Short creative brief for three directions. The creator chooses after reviewing the work. |
| concepts | [Originality review](originality.md) with concrete alternatives and prior work. A repeated idea can trigger review. |
| batch | [Coverage check](batches.md) with expected and returned arrays. Missing, stale, duplicated and protected results stay open. |
| work | [Explicit rules](resolve.md) and an optional answer. Local calculations replace only incorrect or absent fields. |
| adaptation | [Source comparison](adapt.md) with optional evidence. No supplied program is executed. |
| gains | [All-pairs audit](gains.md) for registered measurements. Missing, unchanged or slower pairs keep the cycle open. |
| trials | Ordered measurement rounds in the format used by `fmp improve`. Blood evaluates paired outcomes and timing. A failed reserved example blocks adoption. |

A cycle returns exit 0 when its requested automated checks finish cleanly, 2 for unresolved review, or 1 for invalid input. A creative suggestion alone is never proof of quality. The explicit `--save` option records only a goal, short outcome, next action and constraints in local memory. Include the last revision as the previous field or null for a first save. A stale save fails. Inspect the pending work in a fresh process through `fmp pending`. See [continuity](continuity.md) for isolation. Without that option a cycle writes no checkpoint.

## What happens on the next job

1. Check the active project, user preferences and scope. Identify the result and constraints that must survive. Read applicable prior evidence, including the simplest working baseline.
2. Route exact rules directly to a local calculation. Ask a model for open-ended work. For creative work explore distinct approaches, compare the finished artifact and use human feedback.
3. Inspect gaps at the actual point of use. Apply the smallest correction and recheck the failing case, a passing case, protected exceptions and a fresh input.
4. Compare alternatives under the same conditions. Include initialization, verification and retry costs when claiming end-to-end speed. Capture regressions, rejected ideas and unresolved risks. Pause for user review before extending a verified tenfold gain.
5. Carry accepted changes through a scoped method, reviewed lesson or short handoff. Check again on fresh inputs. Retire a rule when evidence changes. Continue within the approved budget until the person is satisfied or the next step requires review.

The cycle coordinates supplied inputs. A connected agent still performs research and implements changes. It does not automatically ingest chats or run unattended. Your host must enable any hooks. The [discovery worker](discovery.md) can try bounded text transformations separately. It cannot train the model or invent arbitrary software. Rapid rule selection uses local code. No Jev service is required or called.

## Bundled document workflows

Run `fmp roll-call check --help` for [Roll Call](../companions/roll-call/GUIDE.md) or `fmp scratch-that --help` for [Scratch That](../companions/scratch-that/GUIDE.md). Both run bundled Python scripts with their original MIT notices. Python 3.10+ is required for these two commands. CSV and text examples need only Python. Install the pinned packages in [Scratch That requirements](../companions/scratch-that/requirements.txt) in an isolated Python environment to use PDF and spreadsheet formats. Set FMP_PYTHON to its Python executable. The commands do not install dependencies. Companion exit 1 means a mismatch and 2 means an incomplete or invalid check. Keep a copy of the originals and review every finding.
