# Field tests · First Motion Protocol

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
