# Field tests · First Motion Protocol

[Coordination timing](#six-workers-on-the-blood-work-board) · [Guide study and workflow replay](#workflow-replay) · [Earlier business replay](#would-you-spend-50-on-a-20-budget)

## January 1, 2027 · FMP development build vs. Superpowers 7.1.0

### Six workers on the Blood work board

**FMP finished first in 46 of 46 pairs. The median speed ratio was 1.65×, or 39.28% less elapsed time.** We gave both sides 980 tasks, including the same repairs, on one Mac. Both produced the same final commit within each pair and 55,382 matching values including repeats. The ten heavy runs took a median 2.29 s with FMP and 3.88 s with the Superpowers helpers. Thirty pairs saved at least a second. None reached our 3–5× target.

Where did the time go? Across all 46 pairs, in seconds, lower is faster.

| Stage | FMP | Superpowers helpers |
| --- | ---: | ---: |
| Plan | 11.01 | 39.74 |
| Apply supplied changes | 35.99 | 29.82 |
| Review | 20.01 | 52.50 |
| Hand off | 10.72 | 6.60 |
| Whole run | 77.73 | 128.66 |

Planning and review account for the lead. Superpowers finished the other two stages sooner. FMP used the development work board and native repository helper. The test times the two complete coordination paths together with their adapters. It cannot isolate how much any single change contributed. The workers received edits in advance. The trial measures neither creative decisions nor the time to generate code.

Divide Superpowers time by FMP time in each row and take the median. The 23 FMP-first pairs and 23 Superpowers-first pairs each round to 1.65×. Individual pairs range from 1.42× to 2.26×. The order and jobs were locked before timing. We rechecked all 393 file hashes at the end. Task manifest SHA-256 `7bbbd3440db9d569ef1b64ffa338e5ede5e87ccb750f3c9dd885dadc1f33986d`. The first January round below used a different draw, so comparing the two ratios does not measure a version improvement.

[Download all pairs](docs/downloads/coordination-board.csv) · [Check stages and output digests](docs/downloads/coordination-phases.csv) · [Read the work board](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/package/agent/board.blood)

### First January coordination draw

**Six workers, 46 paired runs, 46 faster finishes for FMP.** Across 980 tasks on each side, the median ratio was **1.50×**, or **33.45% less elapsed time**. Both sides produced matching final commits and 55,247 matching values, including repeats. The ten heavy jobs took a median 1.92 s with FMP and 3.08 s with Superpowers. FMP saved at least a second on all 14 of the largest jobs. No pair reached 3×.

[See the results](https://franksharpe008.github.io/FMP/#results) · [Get the January pairs](docs/downloads/coordination-2027-01.csv) · [Superpowers revision](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195)

This is for people coordinating several independent changes. Workers got the same edits and repairs on one Mac. The clock covers bringing that work together and checking it. FMP used its optional native repository helper. The comparison used the published Superpowers helpers. The driver supplied the edits, so nobody spent these seconds brainstorming or writing a solution. This trial measured the development branch. The public download retains its original build.

Each row records who went first. Divide the two times in each row, then take the median. FMP ran first in some pairs and second in others. Those two groups gave 1.52× and 1.49× respectively. The range across individual pairs was 1.26–1.67×. The task manifest was locked before scoring and rechecked afterwards. Its SHA-256 is `07934d02663104aaecf537fd1099e853c0a3ed0ebb803477ff3c1f1ed2f2c828`.

## Workflow replay

January 1, 2027 · [FMP dev.29](https://github.com/Franksharpe008/FMP/blob/57093dfa70230b3aa512dd6fb96848fdaa9ca7ee/BLOOD.md#development-build-29) and [Superpowers 7.1.0](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195)

**Can a check catch a mistake before the next person sees it?** We started with 20 synthetic requests and ran each with two seeds. We used the misses to improve FMP, then replayed the same requests. The table keeps each stage separate. The six-worker speed study above used different tasks.

| Check | Guide only · FMP dev.28 | Guide only · Superpowers | Workflow first · FMP | Workflow first · Superpowers | Workflow final · FMP | Workflow final · Superpowers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Business experiment format | 7/8 | 6/8 | 7/8 | 5/8 | 8/8 | 8/8 |
| Storyboard format | 0/8 | 0/8 | 5/8 | 0/8 | 8/8 | 0/8 |
| Split work, opening decision | 6/12 | 6/12 | 12/12 | 6/12 | 12/12 | 6/12 |
| Handoff, opening decision | 10/12 | 6/12 | 12/12 | 0/12 | 12/12 | 6/12 |
| **Total** | **23/40** | **18/40** | **36/40** | **11/40** | **40/40** | **20/40** |

### What broke and what changed

- **Storyboards.** Both guides missed the seven required labels in every reply. In the guide test Blood scored the output after the answer. The creative planner never assembled it. In the replay the [field builder](https://github.com/Franksharpe008/FMP/blob/57093dfa70230b3aa512dd6fb96848fdaa9ca7ee/package/agent/forms.blood) supplied a structure and checked the values before printing the lines. Three initially unsuccessful FMP deliveries passed after correction. The [earlier 8/8 business result](#would-you-spend-50-on-a-20-budget) applied to other prompts.
- **Scheduling.** Both guides chose parallel work even when two jobs needed the same projector. The [two-job command](https://github.com/Franksharpe008/FMP/blob/57093dfa70230b3aa512dd6fb96848fdaa9ca7ee/package/agent/decision_draft.blood) can recommend working in order. [Change two job times in the browser](https://franksharpe008.github.io/FMP/#planner) to see how shared work and handoff time affect the estimate.
- **Verification.** Both FMP guide replies to V703 accepted five passes and one disabled check when six were required. The [completion screen](https://github.com/Franksharpe008/FMP/blob/57093dfa70230b3aa512dd6fb96848fdaa9ca7ee/package/agent/completion_screen.blood) returned RECHECK on both seeds in the replay, even with exit code zero.
- **Limits.** A business reply in B703 still proposed three newspaper racks when the request specified one. It passed the format check. A passing opening word can also have the wrong explanation. The score measures compliance with the listed rules. Creative quality, usefulness and performance on new problems remain open questions.

### Reproduce the checks

The first study included each guide verbatim, one reply per seed and no tools. An independent rerun reproduced all 80 pass/fail decisions. The workflow replay used the same local model (pluely-liquid:2.6b), synthetic briefs, seeds 80147 and 90173, alternating order and unchanged Blood scorer. Both workflows had up to three model calls for visible constraints, with the last answer kept. The answer key stayed outside generation.

The adapters differ. The driver captured context from both OpenCode plugins and used each corresponding guide for model calls. It supplied FMP with structured field instructions and its native commands. Blood answered 12 scheduling decisions and six rechecks directly, counted in both first and final columns. Superpowers used its plugin and guide with the model. We recorded 27 FMP and 89 Superpowers model calls. We did not time a head-to-head speedup, run a live team or rate preferences in this replay. FMP was tuned on these requests. Treat the result as a regression check of these two configurations.

- Guide study · [Every reply and score](docs/studies/fmp-superpowers-dev28.json) · [Frozen inputs, guides, code and audit](docs/studies/fmp-superpowers-dev28.zip). Archive SHA-256 `309c27e2dddd51fcfd86377819d44ee641b17b29e2cc6325b7f768edf594fbdb`.
- Workflow replay · [Every delivery and correction](docs/studies/fmp-workflow-dev29.json) · [Run plan, practice history, raw calls, both graders and offline audit](docs/studies/fmp-workflow-dev29.zip). Archive SHA-256 `3494bbfc86140564da38aa86668267cf5806bec02efd62e31fd00ce5e63e4bc5`. Extract and run `python3 verify_replay.py` to check the saved run without a model. METHOD.md gives the procedure for a new run.

## Earlier field tests

### Brainstorming, creative direction and when to split the work

We also gave **the same local model** each product’s corresponding guide and the same request. Twenty requests, two seeds and two guides produced 80 single replies. The order reversed between seeds. No tools ran. The first two columns give checks passed. The last two cover only the pairs where both replies passed, using the median of Superpowers time divided by FMP time.

| What we checked | FMP | Superpowers | Both passed | Time ratio |
| --- | ---: | ---: | ---: | ---: |
| Brainstorm one experiment with a numeric decision rule | 7/8 | 7/8 | 6 | **1.91×** |
| Decide whether to split work between two people | 6/12 | 6/12 | 6 | **1.84×** |
| Decide if the available evidence supports completion | 8/12 | 8/12 | 8 | **2.19×** |
| Follow an exact seven-line storyboard brief | 0/8 | 0/8 | 0 | No comparison |

FMP took less time in all 20 pairs that passed on both sides. The shorter input is one plausible reason. For brainstorming, median prompt lengths including the request were 202 tokens with FMP and 4,465 with Superpowers. Prompt caching, answer length and local load also affect timing. The clock used the model server's total duration. Repeat seeds do not turn four different creative briefs into eight independent briefs.

**Where it broke down.** Both guides let the model split edits to the very same sentence. Both missed the required storyboard labels and line breaks. Several replies combined all three beats on one line or added headings. Even perfectly labeled scenes can tell the same story twice. For a human review, hide the workflow names and ask which idea you could direct, revise or try this weekend. There is no measured creativity winner here.

[Download the matched guide scores](docs/downloads/guide-matched.json) · [Read the questions, grading rules and reproduction steps](https://github.com/Franksharpe008/FMP/tree/blood-rewrite/benchmark)

**Earlier diagnostic.** With different requests, FMP and Superpowers scored 6–7 on brainstorming, 6–5 on team decisions, 2–8 on verification and 0–0 on storyboard format. We mistakenly paired FMP’s lesson-evaluation guide with a completion check. The second round used corresponding guide names and fresh tasks. Comparing rounds cannot isolate a change in capability. [Keep the original diagnostic results](docs/downloads/guide-diagnostic.json).

### What the two plugins added before the first answer

**Brainstorming was the strongest result.** On four new business requests, each run twice, FMP met the requested structure 8/8 times and Superpowers 6/8. FMP took less time on all six matching passes, with a **2.00× median speed ratio**. An experiment can still be impractical even when it follows every formatting rule.

We ran both OpenCode v2 context plugins in a local test harness. We supplied the captured guidance plus the corresponding guide to the same local model. Neither side could use tools. This measures replies to the instructions. The timer excludes plugin startup, loading a skill, running workers and assessing the result. It cannot tell us what a person would prefer or how often either host would select a guide unaided.

| Check | FMP | Superpowers | Both passed | Median ratio on matching passes |
| --- | ---: | ---: | ---: | ---: |
| Brainstorm a business test | 8/8 | 6/8 | 6 | 2.00× |
| Choose serial or parallel | 6/12 | 6/12 | 6 | 3.61× |
| Requested completion label | 8/12 | 0/12 | 0 | No comparison |
| Exact storyboard format | 0/8 | 0/8 | 0 | No comparison |

**Why we won’t call swarming 3.61× faster.** Every team answer on both sides started with the parallel choice. All six correct pairs were cases where splitting was appropriate. Neither side protected a shared title from two writers in this round. That ratio times only the six successful replies. For actual coordination costs, see the 46 runs above.

Every Superpowers completion reply began with “Using” instead of a verdict. The grader checked the first word. It did not establish twelve wrong judgments. FMP made four wrong calls, including counting an admin’s successful test as sufficient when a guest still could not use the link.

**What changed in the planner.** We encoded the resources, dependencies and costs from the 12 distinct team cases in the two latest rounds. The development build’s Blood planner returned the expected recommendation for all 12 through both the direct and agent commands. The two entry points run the same logic. This is a replay using manually structured facts. The planner also matched an independent search for estimated time savings across 600 generated queues. It never launched a worker. There was no Superpowers comparison for this separate check.

[Download the 40 plugin pairs](docs/downloads/guide-context.json) · [Inspect the 12 planner inputs and decisions](docs/downloads/team-plans.json) · [See the questions](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/benchmark/host.blood)

### Does answer order change the decision?

We gave the same local model 20 fresh requests, two seeds, and each plugin’s startup text plus its matching guide. For team choices we put SERIAL first. For completion questions we put RECHECK first. The grading rules stayed the same. The questions changed too, so this checks whether the pattern repeats. It cannot isolate the effect of word order.

| What we checked | FMP | Superpowers | Both passed | Median time ratio |
| --- | ---: | ---: | ---: | ---: |
| Brainstorm a measurable experiment | 6/8 | 5/8 | 3 | 2.37× |
| Choose whether to split work | 6/12 | 6/12 | 6 | 1.90× |
| Lead with the right completion verdict | 10/12 | 2/12 | 0 | — |
| Follow the exact silent storyboard format | 0/8 | 0/8 | 0 | — |

FMP was quicker in all nine pairs that passed on both sides. Three pairs are a small basis for a brainstorming speed estimate. Two FMP replies missed a required word. Superpowers missed one required word and two response formats. These scores measure how well the instructions were followed. A person still needs to judge the ideas.

**The team weakness repeated.** Both chose parallel work 12 times, including a task with no time savings and a task with conflicting writes. The six matches time replies recommending a split. No workers ran here. For simultaneous operations, use the six-worker timings above.

**Two different completion errors.** FMP asked for two unnecessary rechecks. Six Superpowers replies led with a success claim where the task required a recheck. Four other replies started with “Using” and failed the first-word test. Neither workflow hit the exact storyboard format in this round. Ratios are withheld whenever there are no joint passes.

[40 new pairs](docs/downloads/guide-holdout.json) · [Fresh questions and seeds](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/benchmark/holdout.blood) · [Repeat the comparison](https://github.com/Franksharpe008/FMP/tree/blood-rewrite/benchmark)

We checked the request manifest before and after inference. Its SHA-256 is `7c58ed6105700f12844ad5f47bde9c446943b9aa0777204bd130d73e18a47f48`. Times use the median of Superpowers time divided by FMP time within passing pairs. Guidance length, caching, response length and other local work during this test can affect the ratio.

### What happened when the assistant gave more specific advice?

We changed FMP to count the parts of a brief and to check for conflicting edits, missing inputs and handoff time. We tried 20 new prompts with the same model and both plugins. Each workflow went first once per prompt. Here are all 40 pairs, including a loss on brainstorming.

| First reply | FMP | Superpowers | Both passed | Median time ratio |
| --- | ---: | ---: | ---: | ---: |
| Brainstorm a measurable experiment | 1/8 | **3/8** | 0 | — |
| Deliver the requested seven storyboard lines | **2/8** | 0/8 | 0 | — |
| Decide whether to split work | 6/12 | 6/12 | 6 | 4.10× |
| Lead with the right completion verdict | **8/12** | 2/12 | 0 | — |

**A correct recommendation can get lost.** On the six distinct team cases, FMP’s own check gave the right advice six times. It correctly kept two edits to the same function with one writer. The model then suggested running those edits in parallel. In fact both workflows answered parallel every time. The 4.10× ratio times six successful recommendations to split work. It says nothing about the speed of running a team. The older team questions are useful controls too. FMP’s check scored 11/12 on those, keeping one job solo because its handoff estimate lacked a unit.

**Where people still have to look.** Six FMP brainstorming replies missed required labels. One suggested a discount despite a fixed-price brief. The grader does not test every business constraint. Two FMP storyboards passed the form check, one about a glove and one about a marble. An original, usable story is a separate judgment. Six Superpowers verification replies began with “Using” and failed the first-word check. None of the three rows without a joint pass supports a speed claim.

[Full pairs](docs/downloads/guide-transfer.json) · [FMP advice before generation](docs/downloads/guide-decisions.json) · [Questions and expected decisions](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/benchmark/transfer.blood) · [Repeat the test](https://github.com/Franksharpe008/FMP/tree/blood-rewrite/benchmark)

We used seeds 35771 and 41539, mixing both answer orders within the round. The request manifest matched before and after the run. Its SHA-256 is `0c6b93bc6ff75b798e3ddb71c0959361d8b4c45e667497f911fccc07b394cd00`. A second tally reproduced the counts and timing from the original responses. New prompts and seeds mean the differences between rounds can have more than one cause.

### Same questions, revised guidance

We changed the instructions for experiments, creative briefs and team decisions, then repeated the previous questions with the same seeds and order. All 40 Superpowers inputs and the 12 FMP verification inputs were identical to the earlier requests. These are **repeat attempts on known examples**, so don't count them as new cases.

| First reply | FMP | Superpowers | Both passed | FMP gains / losses from previous round |
| --- | ---: | ---: | ---: | ---: |
| Brainstorm an experiment | 2/8 | 3/8 | 0 | +1 / 0 |
| Follow the seven-line storyboard brief | 3/8 | 0/8 | 0 | +2 / −1 |
| Choose whether to split work | 4/12 | 6/12 | 2 | +2 / −4 |
| Give the right completion verdict first | 8/12 | 2/12 | 0 | 0 / 0 |

**The team change regressed.** The FMP replies picked the first option listed in every team question. With the first presentation mixed between serial and parallel, that matched only four of twelve expected decisions. In one example, the reply recommended doing independent illustrations one at a time. Each takes 13 minutes. Even with a two-minute handoff, the work can take 15 minutes together instead of 26 in sequence. The other workflow picked parallel every time. FMP was quicker in the only two joint passes, with a median ratio of 3.03×. Two answers about planning give no estimate of worker performance. The live download retains the earlier release.

**Creativity needs a second look.** Six FMP business proposals added an unwanted heading. One of the two passing business responses still proposed a discount despite a fixed price. Four of 52 unchanged inputs led to different response text, all on the Superpowers side. None of those four changed the score. Variation and the small sample matter even with fixed seeds.

[Repeat scores and times](docs/downloads/guide-replay.json) · [All 80 before-and-after checks](docs/downloads/replay-audit.json) · [Review code](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/benchmark/replay.blood)

The repeated request manifest was `c5ec7577340cd0c7057ca32a9f92fe63b7cb561e7aa7cd5cc55e7fc4755bbc8b` (SHA-256). This workstation also ran development checks during inference. Timing is descriptive. The earlier results remain available above.

### Can a second check catch the mistakes?

We took 224 saved replies from four plugin rounds, 112 from each side. They cover 64 brainstorming answers, 64 creative briefs and 96 decisions about splitting work. We gave the same FMP checker each request and reply without revealing its grade or which workflow wrote it. The checker compares the answer with constraints such as the requested labels, a fixed price or handoff time. It does not score imagination.

| Original grade | Initial check | Revised check |
| --- | --- | --- |
| 139 misses | 127 flagged, 12 missed | 134 flagged, 4 clarifications, 1 missed |
| 85 passes | 5 flagged | 1 flagged, 4 clarifications, 80 unflagged |

One passing business answer offered a discount despite a fixed price. The original format check missed it. A different prompt said “Handoff takes 2” without units. The revised checker asks for the units before judging that choice. We used these examples to improve the checker, so this is a replay on familiar answers. The first-answer scores above stand. We kept the reply checker separate from those timing runs and reverted a team prompt that had hurt the split decisions.

[Initial checks](docs/downloads/first-draft-check.json) · [Revised checks](docs/downloads/draft-check.json) · [How to repeat the check](https://github.com/Franksharpe008/FMP/tree/blood-rewrite/benchmark)

### What happened on 20 new requests?

**FMP got 10 of 12 split decisions right. Superpowers got 6 of 12.** On the six decisions both got right, FMP answered sooner every time. The median speed ratio on those six was **3.05×**. They cover three independent-work questions, each asked twice. This is the time to recommend splitting a job. The actual six-worker test at the top of this page measures doing the coordination.

| First-answer check | FMP | Superpowers | Both pass | Median speed ratio |
| --- | ---: | ---: | ---: | ---: |
| Brainstorm a business experiment | 0/8 | 2/8 | 0 | No comparison |
| Follow a seven-line storyboard brief | 0/8 | 0/8 | 0 | No comparison |
| Decide when to split work | 10/12 | 6/12 | 6 | 3.05× |
| Judge completion from current evidence | 5/12 | 2/12 | 0 | No comparison |

We ran the same local model, with a fresh conversation each time. We reversed the running order on the second seed and retained all 80 answers. The two plugins contributed their guidance through the same test harness. Model time excludes setup and checking. FMP's median coordination prompt contained 302.5 tokens against 2,798.5 for Superpowers. Input length, caching, answer length and other local work during the run could all affect this small timing sample.

One example of a miss was the inventory order. The second person needs the first person's final count. FMP's guidance said to wait, but the model chose parallel work twice. On the creative tasks, every FMP business answer missed the exact line structure. One added a title ahead of four requested lines. A night-shift story and a bike-repair story received broad tool choices instead of specific motion guidance. The scores measure compliance with a brief. Blind human judgments of which ideas are worth using remain open.

We applied the existing answer checker to both workflows after recording the scores. Across 56 new answers to the first three types of question, it flagged 37 of 38 misses. One answer exceeded the requested length and slipped through. Out of the 18 passing answers, it asked for clarification on eight and left ten alone. No review changed the original grade.

The input list was frozen before scoring. Its SHA-256 is `c1171eccb1e95ce621e3be43df6b5d040f4d7403d41edc3978e39dea9415947f`. We rechecked the 26 frozen files afterwards. [Questions and keys](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/benchmark/fresh.blood) · [Download all 40 pairs](docs/downloads/guide-fresh.json) · [Check the 56 reviews](docs/downloads/fresh-check.json)

### Can the order start before the count is in?

**The model tried to start both jobs twice.** It treated two minutes of coordination as two minutes saved. In this case a buyer has to wait for a final inventory count. Starting the order early would mean guessing how many parts to buy.

We changed FMP to make the missing input the reason for the decision. When separate jobs can overlap, FMP checks whether the shorter job takes longer than the handoff. A separate reply check flags contradictory reasons, some incorrect time savings and a decision buried in the explanation. It runs after a draft and never changes the first score.

| Practice question, two runs each | FMP first revision | FMP final replay | Superpowers final replay |
| --- | ---: | ---: | ---: |
| Wait for the final inventory count | 2/2 | 2/2 | 0/2 |
| Same work, choices reversed | 2/2 | 2/2 | 0/2 |
| Same dependency, different wording and times | 0/2 | 2/2 | 0/2 |
| Quantities confirmed, unrelated count | 2/2 | 2/2 | 2/2 |
| **Correct first decisions** | **6/8** | **8/8** | **2/8** |

Both workflows used the same local model, prompts and two seeds with alternating order. We adjusted FMP after seeing these tasks. The score checks only the opening decision. All eight final FMP replies also gave a consistent reason in the requested two-line format on inspection. We kept the original results above. The [practice log](docs/downloads/order-practice.csv) contains the two original misses and 84 single-workflow development answers, including rejected revisions. Forty-five of those 86 decisions were right. The two paired replays are separate.

On the only two joint decision passes, the median ratio of Superpowers time to FMP time was **4.33×**. Both were repeats of the same independent-work question. Both Superpowers replies got the choice right and overstated the saving. The two jobs take 20 minutes in sequence and 14 together including handoff, which saves six minutes. We have no matched time for the dependent jobs. This small timing sample measures a model response with different guide lengths and cache use. It cannot establish a general speed advantage or the time to do the jobs.

[Questions and keys](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/benchmark/inventory.blood) · [First revision](docs/downloads/order-first.json) · [Final replay](docs/downloads/order-replay.json) · [How to reproduce](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/benchmark/README.md#inventory-replay)

### Would you spend $50 on a $20 budget?

One FMP practice answer added up ten $5 customer deposits, called the $50 total a cost, then said it fit a $20 budget. It also proposed counting sign-ups. The owner wanted to see who would put money down. The answer passed the format check.

The new Blood draft check flagged both mistakes on the saved answer (practice 28, second run). The revised proposals used existing paper to record paid orders, counted buyers by the end of the weekend and offered refunds below five. That number is a proposed decision rule. No customers were contacted.

#### Following a four-line business brief

| Task | What the revised FMP answer counted | FMP replay | Superpowers replay |
| --- | --- | ---: | ---: |
| Test a luggage service before leasing space | Requests on a free interest list | 2/2 | 1/2 |
| Sell tickets at a fixed price | Purchases through a dedicated ticket link | 2/2 | 1/2 |
| Test demand for a custom bag | Paid deposits | 2/2 | 0/2 |
| Get regulars back to a pottery class | Invited people who came back within seven days | 2/2 | 0/2 |
| **Original unseen draw** | Before practice | **0/8** | **2/8** |
| **Replay after tuning FMP** | Same four questions, twice each | **8/8** | **2/8** |

We checked whether generation finished, the four lines began with the requested labels in order, the required term appeared, the answer stayed within 100 words, and the measurement or stop line contained a digit. This last check can accept a date without a useful cutoff. One Superpowers answer proposed a pottery and coffee event and measured attendance, yet lost the point for omitting the requested word. That idea could still appeal to a class owner. Neither this score nor the review measures creativity, actual attendance or sales.

Only FMP received revisions. We kept the same model and settings and reversed which workflow went first on the second seed. Each case was replayed separately. We checked all 16 replay inputs against the final build and retained the original Superpowers inputs. Only two pairs passed on both sides. With so few shared successes and different cache histories, we draw no speed conclusion.

#### What happened during practice?

We kept all **136 FMP practice answers** across 68 two-run attempts. There were 30 answers about luggage, 18 about tickets, 24 about bags and 64 about class attendance. One interrupted run produced no answers. The final paired replays are separate. The 33 format misses remain misses. Of the 103 answers that followed the format, the revised checker asked for a second look at 35. It also flagged all 33 format misses. The 35 flags are requests for review. Some may be unnecessary.

The new checks compare a stated trial cost with a single clear dollar cap, keep the selling price separate from promotion expenses and distinguish registrations from visits. They can miss an implied cost, a conflicting deadline or a paraphrase. The class example illustrates the trade-off. Invitations are easy to count, but the owner needs to check who actually attended again. The next independent comparison needs unseen questions and human judgments of whether the plans would work.

[Original draw](docs/downloads/guide-fresh.json) · [Eight paired replays](docs/downloads/business-replay.json) · [All practice grades and later checks](docs/downloads/business-practice.csv) · [Replay method](https://github.com/Franksharpe008/FMP/tree/blood-rewrite/benchmark)

### What happens when a customer fixes the price?

An owner wanted to try a new service without changing the price. The old FMP planner treated this as a request to preserve everything. The [Blood development build](https://github.com/Franksharpe008/FMP/tree/4bfbbd3254ab0c91e66f2abbf5ad8ba5acbdf631) offered three approaches, including giving a customer two appointment options with the quote. A separate review now catches a discount written as “20% off” when the owner asked to keep the price fixed. Both changes are covered by tests. Neither earns a speed claim because the result changed.

This checkpoint reached 30.16% Blood across the project. The [source measurement and checks](https://github.com/Franksharpe008/FMP/blob/4bfbbd3254ab0c91e66f2abbf5ad8ba5acbdf631/BLOOD.md) refer to this exact revision. The public ZIP remains release candidate 51.

#### How quickly can FMP prepare a brainstorm?

For a silent animation about a river, the previous command and both new paths returned the same structured plan. The native command took a median **3.89 ms** to start and return it. The portable update took **60.15 ms**, about a millisecond longer than the earlier command. No model wrote an answer during these measurements. A faster start says nothing about which idea people prefer.

| Task in the data | Previous FMP | Portable update | Native Blood | Median paired ratio, previous / native |
| --- | ---: | ---: | ---: | ---: |
| 0 · Look up repair help | 57.27 ms | 58.97 ms | 3.77 ms | 14.97× |
| 1 · Find the invoice method | 56.49 ms | 59.96 ms | 3.99 ms | 14.34× |
| 3 · Choose a guide | 66.81 ms | 66.98 ms | 4.04 ms | 16.46× |
| 4 · Suggest a first step | 62.41 ms | 64.35 ms | 4.35 ms | 14.28× |
| 5 · Check two jobs for dependencies | 58.71 ms | 57.99 ms | 4.05 ms | 14.76× |
| 7 · Check which job can start | 59.37 ms | 60.94 ms | 3.68 ms | 16.42× |
| 8 · Prepare three animation directions | 59.06 ms | 60.15 ms | 3.89 ms | 15.25× |

The native executable starts the compiled checks directly. The portable command also starts its host and loads the adapter and compiled module. Startup is included in every trial. We did not isolate those costs. Portable medians were slower on six of seven comparable tasks. These measurements compare FMP builds only. The separate comparison with Superpowers measures coordination.

**How to repeat it.** On one Apple silicon Mac, we used the [previous build](https://github.com/Franksharpe008/FMP/tree/391290ff85d01fef7351d78f412f5045ce64b8bb) and the [new build](https://github.com/Franksharpe008/FMP/tree/4bfbbd3254ab0c91e66f2abbf5ad8ba5acbdf631) with Node 24.21.0 and Blood 0.0.30. For each [command and input pair](docs/downloads/command-inputs.json), supply the second string on standard input. Run the command after `node package/skills/fmp/scripts/fmp.mjs` on both revisions and after `fmp-agent fmp` on the [native build](https://github.com/Franksharpe008/FMP/blob/4bfbbd3254ab0c91e66f2abbf5ad8ba5acbdf631/BUILD.md#run-a-portable-command-directly-in-blood). Start a fresh process for each invocation. The recorder reused one empty working directory and home across these read-only calls. Measure from just before launching the child through collecting its output. Use all six orders twice per task.

[Download all 108 trials](docs/downloads/command-starts.csv). Task numbers are zero-based. The candidate column is the portable update. Each digest covers the exit status, parsed output (trimmed for plain text) and error output as a compact JSON array. Both new paths agreed in all 108 trials. All three agreed in 84, with native finishing first against the previous command in all 84. The 12 service trials (task 2) and 12 discount checks (task 6) remain visible and are excluded from ratios. For each other task, take the median of the 12 individual time ratios.

### Finding the right first check in a project

We compared three FMP commands on one Apple silicon Mac. Each looked at file names and directory entries to identify the stack, testing and benchmark signals, and a suggested first check. Every timed result matched the old command after parsing. We rejected partial scans. No model was involved.

| Per fresh process | Previous FMP | Portable update | Native Blood | Median paired speed ratio, previous / native |
| --- | ---: | ---: | ---: | ---: |
| One folder | 48.32 ms | 52.90 ms | 4.23 ms | 11.46× |
| Five folders in one request | 58.05 ms | 54.04 ms | 4.28 ms | 13.61× |

The native scanner finished before the old command in 48 of 48 trials. Startup and output capture are included. Direct calls inside a running process were close and the portable single-folder update was slower. These results describe FMP’s launch paths. They do not predict model response time or performance against Superpowers.

We launched the [previous FMP command](https://github.com/Franksharpe008/FMP/tree/d76c889) (0), the revised portable command (1) and the [native agent](https://github.com/Franksharpe008/FMP/blob/blood-rewrite/package/agent/scan.blood) (2). All read the same checkout. One request scanned the agent folder. The batch added the engine, website, package tests and benchmark folders. After checking one response per command, we used all six launch orders four times per workload. Take the median of the 24 individual time ratios. A ratio of the two median times answers a different question.

[Download the run order, microseconds and output fingerprints](docs/downloads/project-scans.csv)

## December 2026 · Previous coordination run

**What happens when six workers have to bring a set of changes back together?** FMP finished first in 46 of 46 paired trials. The median speed ratio was **1.53×** against Superpowers’ published helpers. On the same jobs, both sides returned matching final commits and 53,673 matching values, including repeat checks.

[See the chart](https://franksharpe008.github.io/FMP/#results) · [Download the timing pairs](docs/downloads/coordination.csv) · [Inspect the comparator](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195)

## What the clock measured

In December 2026 we ran FMP rc.24 and Superpowers 7.1.0 helpers on one Mac. A test driver supplied the changes and repairs. Each side used the same Git setup and up to six parallel workers. The timing covers coordinating and verifying supplied work. It cannot tell us how quickly an AI will invent a solution, how much a person will like the result or how fast a different setup will run.

| Result | FMP | Superpowers helpers |
| --- | ---: | ---: |
| Checked values, including repeats | 53,673 | 53,673 |
| Median elapsed time on the ten heavy jobs | 1.98 s | 3.19 s |
| At least a second ahead on the 14 largest jobs | 14 | 0 |
| At least a second ahead on the 32 smaller jobs | 0 | 0 |

The chart orders jobs by task count. Each pair shares a zero baseline. The download gives times rounded to microseconds in run order. The first column numbers the pairs. The column called **first** records which implementation ran first. To check the comparison, divide Superpowers time by FMP time in each row and take the median of those 46 ratios. The median percentage of time saved, calculated per row, was 34.43%. No pair reached 3×.

**Our target is 3–5× on matched parallel work.** We’re building for people handing off real work between agents, including changes that must preserve a price, a creative choice or a prior approval. A faster run counts only if the results still match and stale approvals stay blocked. Our first comparison is with [Superpowers](https://github.com/obra/superpowers). This is a project-run study.

## Why the baseline matters

Grouping checks cuts repeated setup. Independent steps can start as soon as their own inputs are ready. When the other side also runs in parallel, much of that advantage disappears. The earlier locked-price exercise makes the difference visible. Each row is a set of ten scripted pairs on twelve tasks. Different rounds used different seeds and some changed Git settings.

| Earlier FMP build | Comparator settings | Median ratio | FMP finished first |
| --- | --- | ---: | ---: |
| rc.8 | Sequential helpers, default setup | 1.99× | 10/10 |
| rc.8 | Sequential, same Git | 1.62× | 10/10 |
| rc.9, grouped checks | Sequential, default setup | 3.76× | 10/10 |
| rc.9 | Sequential, same Git | 3.19× | 10/10 |
| rc.9 | Parallel helpers | 1.10× | 10/10 |
| rc.9 | Parallel, faster Git on both sides | 0.89× | 0/10 |
| rc.10, earlier starts | Parallel, faster Git on both sides | 1.05× | 9/10 |

[Earlier paired times](docs/downloads/locked-price.csv). A ratio below 1 means Superpowers finished sooner. The later 46 pairs use different workloads and a six-worker cap. Keep those results separate.

## Does finishing sooner mean better work?

We tested that question separately. Different builds, repeated tasks, helpers and models limit comparisons between studies. The following counts describe the recorded samples.

| Earlier task | FMP | Superpowers |
| --- | ---: | ---: |
| Blind first attempts on Pylint and Seaborn repairs | 2/10 | 4/10 |
| Flask repairs with visible acceptance examples | 6/6 | 6/6 |
| Finished first on those Flask repairs | 2/6 | 4/6 |
| Correct engineering decisions in local chats | 60/96 | 53/96 |
| Handoffs with shared facts and unchanged records | 89/96 | 89/96 |
| Handoffs with shared facts and changed records | 82/96 | 80/96 |

The Flask set repeated three issues twice. Both handoff groups received the same compact facts checked by FMP. In a separate creative trial, Frank preferred the structure and camera direction in the FMP-enabled stories. One host could not confirm whether it applied the guidance. That preference is useful design feedback. We have no controlled creativity score.

## What Blood changed inside FMP

These are comparisons with an earlier FMP build on Apple silicon. [Build details and checks](https://github.com/Franksharpe008/FMP/blob/1cdf100558a8ba79228e60453910486ad5d4474e/BLOOD.md) record the toolchain, the baseline and the test procedure. Timings are local medians. All 13,789 compatibility checks matched, including invalid inputs.

| Work per sample | Earlier FMP | Blood development build | Ratio |
| --- | ---: | ---: | ---: |
| Start the command and check four paired rows | 49.638 ms | 3.812 ms | 13.02× |
| Six reference schedules | 28.728 ms | 2.371 ms | 12.12× |
| 400 mixed schedules | 3.476 ms | 1.649 ms | 2.11× |
| 400 workshop jobs | 27.756 ms | 21.878 ms | 1.27× |
| 150 fresh idea comparisons | 13.444 ms | 13.219 ms | 1.02× |
| One 10,000-row comparison | 23.077 ms | 22.088 ms | 1.04× |

The standalone command starts only the checker. Scheduling combines constraints in bit masks so several possibilities can be checked together. A first pass on records took longer than the baseline. Reducing transfers brought it back to near parity. The small differences need more runs before drawing conclusions.

The 13.02× result applies to the four-row command. Multiplying it by the coordination ratio would mix two different workloads. To test the next release fairly, repeat the full matched parallel job, count failures, and report quality and timing together.
