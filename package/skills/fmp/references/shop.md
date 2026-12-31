# Multi-stage planning
Use only for independent jobs with a fixed sequence of operations, one job at a time on a machine, one visit to each machine, all jobs available immediately. Show a proposal to the operator. This tool grants no permissions. Holds, maintenance windows, deadlines, setup costs, alternate machines and extra dependencies require a different model. Never discard a constraint to fit this format. Use the [shift checker](shift.md) for supported small constrained shifts.

## Input and output
Send one UTF-8 JSON object to `fmp shop` on standard input. Each job is an array of [machine, duration] pairs, in order. Use consecutive machine indices starting at zero and nonnegative integer durations up to 100,000. A zero-duration milestone may touch a boundary. Set a short unique id and an integer revision between 0 and 2,147,483,647. Support extends to 64 jobs, 32 machines and 1,024 operations. An explicit null proposal requests a new plan. An existing plan is a matrix of start times by job and operation. A supplied invalid plan stops the request.

```json
{"protocol":"fmp/shop/1","id":"line-a","revision":1,"jobs":[[[0,3],[1,1]],[[1,3],[0,1]]],"proposal":null}
```

The CLI returns a receipt with the plan, completion time in input units, a load bound and whether that bound was attained. A bounded search favors shorter plans and retains the incumbent on a tie. The search cannot guarantee a global optimum. A receiving agent must obtain the current request from a trusted source and give `fmp shop --verify` an object with exactly two properties, `request` and `receipt`. It recomputes the decision. Require zero exit status and verified true. Stop and investigate any error. A digest identifies the input and provides no authentication. Validate any missing real-world constraints with the operator before use.

## Durations changed before work began
Use `fmp shop --revise` only when every job and machine has the same stable identity as before. Row position identifies the job. Check upstream IDs and remap to the original order first. The caller supplies both snapshots from its own authoritative store. The input must explicitly confirm that work has not begun. Changed routes, an invalid baseline and revisions that fail to advance stop the operation. For added constraints or work in progress, stop for a different planner.

```json
{"protocol":"fmp/shop-revision/1","id":"line-a","revision":2,"started":false,"jobs":[[[0,6],[1,1]],[[1,3],[0,2]]],"baseline":{"id":"line-a","revision":1,"jobs":[[[0,3],[1,1]],[[1,3],[0,1]]],"plan":[[0,3],[0,3]]}}
```

Use `fmp shop --verify-revision` with the receiving system’s own full request and the receipt. The completion comparison is against keeping the same machine order using the new durations. The prior completion time describes a different job. Both the plan and the baseline undergo independent interval checks. This is planning evidence only. No dispatch is authorized.

## Compare before accepting a revision
For quality-sensitive reviews, pass an object with `request` holding the full duration-change request above and `alternative` containing a current outside plan or explicit null to `fmp shop --review`. This compares the order-based revision and a fresh search, and checks and attempts to improve the supplied alternative. A valid supplied alternative wins ties. A malformed or infeasible alternative stops the comparison. Review incurs extra compute. The receiver calls `fmp shop --verify-review` with its complete comparison input under `request` and the returned review under `receipt`. Require verified true and check the human operating limits. The comparison covers finish time only. Safety, cost, deadlines and real-world authorization remain outside this planner.
