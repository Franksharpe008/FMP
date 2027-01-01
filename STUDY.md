# How FMP chooses a useful next step

A weekend detailer wants more bookings and needs to keep prices fixed. Before recommending a discount, find out what happens after a quote. If customers need the car during the day, compare a driveway visit, a smaller job and a split appointment. Pick one to test and count confirmed bookings. A useful brainstorm changes when the evidence changes.

## Superpowers first

We read [Superpowers 7.1.0](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195/skills), especially its [brainstorming guide](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/brainstorming/SKILL.md). Its most useful distinction is how much the request leaves undecided. For a narrow edit, protect the surrounding work. When the answer would change an expensive decision, ask the question before building.

[FMP brainstorming](package/agent/brainstorm.blood) compares approaches and their costs, proposes a first test and respects fixed constraints. [Task entry](package/agent/router.blood) keeps a separate route for review and repair. Independent jobs, handoff costs and verification live in the [team](package/agent/team.blood) and [evidence](package/agent/assessment.blood) checks. See the [measured comparisons](BENCHMARKS.md) for the differences between helper timing, quality and live use.

## Keeping a team moving

Frank Sharpe brought a practice from supervising production teams to FMP. Each owner replaces a behavior, checks it against the original, and removes the old path. The coordinator takes a job too. The [supervisor](package/agent/observe_assignments.blood) reads saved results and flags exceptions. On one local pass, command routing and streams, examples, repair, and development sessions retired 2,848 bytes of old source altogether. All 254 focused tests passed. Four assumed 30-minute jobs and a three-minute handoff gave a 33-minute plan against 120 minutes in sequence. We did not measure elapsed savings. The team ran out of assigned work before reaching the project goal.

## Twenty repositories we studied

On January 1, 2027 we took the first 600 all-time [Skills directory](https://skills.sh/) records, grouped by their 86 distinct repositories, and kept the most installed skill per repository. These are the first 20 by that measure. The [directory methodology](https://skills.sh/docs/faq) covers participating installations. GitHub clones, total downloads, independent users and quality require separate evidence.

We read the upstream project descriptions and turned the relevant ideas into [local recommendations](package/agent/methods.blood). Try a brief with `fmp suggest --methods`. A match supplies one action and a way to check it. It does not install, execute or grant access to any of these projects.

| Repository | Leading skill | Installs | Decision to check |
| --- | --- | ---: | --- |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | find-skills | 4,964,965 | Identify the source, required permissions and one comparison on the same input. Leave installation to a separate decision. |
| [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | agent-browser | 2,289,092 | Verify the final visible state and retained input. Stop before an unauthorized purchase or submission. |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | hyperframes-cli | 2,110,735 | Read the sequence without narration. Check a frame on each side of every cut. |
| [mattpocock/skills](https://github.com/mattpocock/skills) | grill-me | 1,792,574 | Trace the answer to a decision. Drop questions whose answers would leave the plan unchanged. |
| [anthropics/skills](https://github.com/anthropics/skills) | frontend-design | 1,319,276 | Hide the logo. Ask whether a visitor can still tell what the product does. |
| [remotion-dev/skills](https://github.com/remotion-dev/skills) | remotion-best-practices | 1,212,214 | Compare the opening, the boundary frames and the final frame. Check both sound and silence when requested. |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | web-design-guidelines | 1,039,782 | Repeat with a keyboard and a narrow viewport. Record the result after a failed attempt. |
| [microsoft/azure-skills](https://github.com/microsoft/azure-skills) | microsoft-foundry | 972,005 | Document the smallest required access, a cost boundary and how to undo the change. |
| [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill) | design-taste-frontend | 946,127 | At thumbnail size, identify the first two things the eye reaches and compare them to the intended action. |
| [juliusbrussee/caveman](https://github.com/juliusbrussee/caveman) | caveman | 702,037 | Compare the short version with the original for missing negations, quantities, exceptions and uncertainty. |
| [google/agents-cli](https://github.com/google/agents-cli) | google-agents-cli-adk-code | 673,169 | Score which tool was chosen and whether an action actually occurred independently of the final explanation. |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | emil-design-eng | 574,295 | Interrupt the transition and reverse it. Keep focus, hit targets and reduced-motion behavior usable. |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | ui-ux-pro-max | 543,675 | Apply the rules to a second screen with longer content and a failure state before adopting them. |
| [larksuite/cli](https://github.com/larksuite/cli) | lark-doc | 537,402 | Preview the resulting section and verify the destination. A draft alone cannot authorize sharing. |
| [supabase/agent-skills](https://github.com/supabase/agent-skills) | supabase-postgres-best-practices | 536,232 | Compare returned rows and write cost as well as latency on equivalent data. |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | impeccable | 522,705 | Remove or repair the distraction and repeat the same path with realistic content and a narrow viewport. |
| [prisma/skills](https://github.com/prisma/skills) | prisma-client-api | 505,195 | Try an absent field, a null value and an existing record. Keep a rollback path for stored data. |
| [obra/superpowers](https://github.com/obra/superpowers) | brainstorming | 481,996 | Can the person tell which behavior will change, which will stay fixed and how to reject the change? |
| [stablyai/orca](https://github.com/stablyai/orca) | orca-cli | 372,969 | Recheck the combined result in one place. A worker report cannot substitute for a current test. |
| [neondatabase/agent-skills](https://github.com/neondatabase/agent-skills) | neon-postgres | 348,274 | Compare a representative read before and after the change. Confirm the production target is untouched. |
