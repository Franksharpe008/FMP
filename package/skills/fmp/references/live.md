# Live review and optional learning

Frank Sharpe · First Motion Protocol 0.7.2-rc.3 · MIT

## Protected prices in a running application

Import `createRates` from `@franksharpe008/first-move-protocol/rates` or the skill's `scripts/rates.mjs`. The function accepts optional `{learn:true,cwd}`. Create one reviewer per authorized workspace. The code operates on validated plain JSON data in memory. Do not share instances between customers.

~~~js
const review = createRates()
const terms = {rows:[['001','East',700],['002','East',700]],region:'East',old:700,new:800,protected:['002']}
const a = review({revision:null,open:[{id:'bill',terms,proposal:[800,800]}],final:false})
const b = review({revision:a.revision,patch:[{id:'bill',protected:['001'],proposal:[700,800]}],final:true})
~~~

Use exact string identifiers, a single currency and nonnegative integer units such as cents. Each review supports up to 128 groups with up to 10,000 rows per group. Review the `prices` and `repaired` values per group. A replacement supplies the entire new list of protected IDs for its group and its proposed prices. New or changed rows, rates, regions, model, user or constraints require a new reviewer. An empty patch with final true is allowed. Every sixteenth edit and every final edit returns a complete audit. Always request a final review. Until then the caller retains preceding results for unchanged groups. Closing commits staged evidence once and prevents further edits. A crash before close loses uncommitted learning. No files or invoices are changed.

## Any host with pipes

Launch `fmp live` for one scope and send one UTF-8 JSON object per line. Wait for a complete response before sending the next line. The first request is a full snapshot. Example input follows.

~~~json
{"revision":null,"jobs":[{"id":"motion","request":{"goal":"Check timing","work":{"input":{"frames":{"first":1,"last":17,"step":3}}}}}]}
~~~

Use the exact revision returned with either a full `jobs` snapshot or a `patch` array of changed jobs. A patch completely replaces each specified request. Send a full snapshot to remove, add or reorder jobs. Include all dependencies in each independent request. Any cross-job dependency needs its own updated request. The optional `audit:true` forces a full recheck. Each turn permits 128 jobs and 2 MiB of input. An invalid job or stale revision yields no partial answer. Check both the top-level response and the batch state. Retain earlier items when `delta` is true. The review list covers the whole set. A rejected response has no new revision. Do not send secrets or untrusted executable code.

## Learn from confirmed misses

Persistent learning requires explicit, trusted host aliases for FMP_PERSON, FMP_PROJECT, FMP_PROFILE and FMP_ENVIRONMENT. Keep the data directory private and use a separate FMP_HOME for experiments. The current directory supplies the project if its alias is absent. Model and environment settings must reflect the actual session. Use `fmp live --learn` or `fmp cycle --learn` only with permission. These commands probe successful rules and can record a missed field after both implementations agree. No raw input, model prose or saved answers are needed. The small local record contains timestamps, rule names, scope and sample digests. Treat those digests as sensitive. Up to eight examples per rule remain active for seven days from the last new correction.

At the next task send `{"goal":"Recheck","input":{"frames":{"first":3,"last":12,"step":3}}}` to `fmp first` on standard input. The command looks up active rules by exact field, computes new answers and separately suggests related checks from the local reference catalog. It returns review status for unhandled fields. Resolve these separately or use the normal explicit checker. The supported fields are files, stale, prices and frames. Run `fmp unlearn prices` to block learned price selection for that scope. This leaves the explicit price checker available.

Search ranks lexical terms. A compact weight experiment is available through the retrieval module. It cannot authorize a correction or override an exact rule. A passing result does not prove that an unobserved model, creative judgment or application will improve. No background service, model training or automatic app permissions are enabled.
