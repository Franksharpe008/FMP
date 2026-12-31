# FMP quick start

[Browse the entire directory](capabilities.md) or read [full workflows](workflows.md). For a review of FMP itself, begin with this directory, the relevant guide and a harmless example. Separate what the guide describes from what actually ran. There is no need to read the Blood source.

## If no cue appeared

The local route, the host connection and the result are separate observations. A missing cue alone cannot distinguish a quiet router from an unavailable hook. In a sandbox that allows only file reads, use the [directory](capabilities.md) and one matching guide. Report the runtime as unverified. Do not seek extra permissions just to answer a documentation question.

When the host permits a local check, supply a short sanitized example to `fmp suggest --short`. The line distinguishes an opt-out or retrospective, a held choice, multiple topics, no match and a route. This tests the current router only. To establish automatic delivery, check the original task for a cue before work began. Record the host, version if known, guide or command used and one observable effect. A replay cannot establish past activation.

## Try a task

- `fmp find music` locates creative guidance. `fmp find handoff` finds ways to move work. `fmp find --json` returns the same records for another program.
- `fmp help dev focus` explains what to give the file selector. `fmp help activation` explains permissions.
- `printf '%s' 'Check my animation' | fmp suggest` returns a recommended guide. Multiple intents may return choices instead. No work is started.
- `printf '%s' '[["a","1","a","1"],["a","1","a","2"]]' | fmp check-runs` should return stale flags of false and true in that order. Each row compares requested and received job IDs and versions. Pair rows correctly before using this check.
- To inspect a repository, use `fmp scan DIR` with an approved directory. For several directories use `fmp scan-many DIR...`. Read the relevant tests before changing code.

## Four common checks

| Goal | Smallest useful input | What it establishes |
| --- | --- | --- |
| [Continue work](continuity.md) | `fmp resume` first. For an authorized save, `fmp checkpoint` takes the previous revision and goal, state, last result and next step on stdin. | A saved next step must still match the current project. |
| [Check originality](originality.md) | `fmp originality FILE` with a brief and directions. Recheck the underlying sequence and cause against a supplied reference. | Similarities in the submitted descriptions only. |
| [Inspect a queue](readiness.md) | `fmp ready` takes an array on stdin. Each job needs id, state and requires. Include a resource when shared. | A verified batch is eligible for consideration. It grants no permission to start workers. |
| [Review a lesson](evidence.md) | `fmp review FILE` with paired observations and expected outcomes. | Evidence can be graded without saving or adopting the lesson. |

## Common stops

| Situation | Next step |
| --- | --- |
| Need a list or cannot execute tools | Read [the offline directory](capabilities.md) |
| Missing research ID for `fmp status` | Use the ID returned by `fmp research`. For general work use `fmp resume`. For coding use `fmp dev status`. |
| An unknown command or no search results | Search one keyword with `fmp find`, then use `fmp help NAME` |
| A handoff changed | Re-read `fmp pending` and verify the current work before saving |
| An action is blocked | Check the evidence, host permission and current revision. Resolve the objection before continuing. |
| A tool or host is unavailable | Use [the connection guide](portable.md). Report which operation was unavailable. |

## Vocabulary

**Checkpoint** stores local progress. A **revision** identifies its version. A **receipt** records a check. A **gate** is a required check. A **lesson** is a reusable correction supported by evidence. A **control** is a case that should keep working. **Scope** means the permitted work. A **profile** identifies the model or environment. **Blood** provides compiled local checks. A **route** is a suggested next operation. [Permission rules](activation.md) apply even if every check passes.
