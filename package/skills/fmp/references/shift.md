# Check a machine schedule

A supervisor needs a schedule, a reason to stop, or a clear signal that the check is incomplete. One host supplies the current constraints and a proposed vector. A second host rechecks against its own copy before relying on the result. Neither command starts a job.

Run with JSON on standard input. Use an explicit null proposal for a local plan with no model call. Set proposal to a complete array of integer start times, or the string HOLD, to check an existing proposal. Use unique keys.

~~~json
{
  "protocol":"fmp/shift/1",
  "id":"orders",
  "revision":"003",
  "task":{
    "closed":{"A":[1],"B":[],"C":[]},
    "jobs":[["AB",0,5,2,[]],["C",1,7,1,[0]]]
  },
  "proposal":[0,2]
}
~~~

The first job uses A and B. Its proposed start would run through the closure. The earliest valid starts are 2 and 4. A period starts at its integer and lasts until the next integer. An end time can touch a start time.

- List one to sixteen jobs in priority order with predecessors first. Each row contains simultaneous machine names, earliest start, latest finish, continuous duration and an array of zero-based prerequisite job indices. Machine names are A, B and C. The horizon is 64 periods. Use a common unit within the request.
- A planner tries starts in order and backtracks up to 200,000 search nodes. The output is the lexicographically earliest feasible start vector. This objective gives the earlier job priority over overall completion time. Blood checks windows, closures, shared resources and dependency timing. Blood also evaluates the exchange decision. A receiving process computes the plan again. The software does not independently prove infeasibility in production. The experiment separately cross-checks it with an integer solver.
- Use `fmp shift` to return a receipt. Use `fmp shift --verify` with a JSON object containing the current request under request and the previous result under receipt. The receiver must own the live revision and constraints. Increment the revision with every change. A self-consistent old pair is still old. Receipts detect disagreement and do not authenticate a sender.
- Exit 0 means a verified plan. Exit 2 means hold because no plan fits the declared constraints. Exit 1 covers invalid data, an incomplete search, a changed task or another failure. Treat every uncertainty as a stop. A matching hold remains a hold. The permission field is always false. The source records whether the producer kept the answer, planned from scratch or repaired a proposal.
- Real production also depends on current machine status, setup and transport times, availability, operator qualifications and safety procedures. This bounded model has no knowledge of factors outside its inputs. Keep a human in control.
