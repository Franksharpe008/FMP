# Two-job planner

The homepage uses the [dev.29 FMP planner](https://github.com/Franksharpe008/FMP/blob/57093dfa70230b3aa512dd6fb96848fdaa9ca7ee/package/agent/swarm.blood) in the browser. [schedule.blood](schedule.blood) supplies two jobs and returns whole minutes saved. The browser handles input and draws the timing bars. It has no fallback scheduling formula. If WebAssembly is unavailable, the page gives a worked example. Times are user estimates. No workers run.

## Rebuild

From the main checkout, use Blood 0.0.30 with the project's WebAssembly linker configured as in BUILD.md. The following commands keep the agent's source untouched. Fetch the blood-rewrite branch first if the commit is missing.

```sh
set -eu
temp=$(mktemp -d)
git archive 57093dfa70230b3aa512dd6fb96848fdaa9ca7ee package/agent | tar -xf - -C "$temp"
cp tools/split/schedule.blood tools/split/chat.blood "$temp/package/agent/"
(
  cd "$temp/package/agent"
  sed -e 's/agent.advise/agent.schedule/' -e 's/"advise", "explain_failure"/"schedule", "decision", "chat_guide", "clean_lines"/' package.blood > site-package
  mv site-package package.blood
  sed '/^@export/d' adapter.blood > site-adapter
  mv site-adapter adapter.blood
  blood check
  blood build agent.schedule --emit cdylib --target wasm32-unknown-unknown --dev --opt 3 --lto off -o "$temp/schedule.wasm"
)
cmp "$temp/schedule.wasm" docs/assets/schedule.wasm
```

## Check the decision

With 18 and 12 minutes of work, a 3-minute handoff takes the total from 30 minutes to 21 when both jobs have separate outputs. A prerequisite, two writes to the same destination or a handoff that consumes all 12 minutes of overlap keeps the jobs in order.

The browser function accepts two integer job lengths from 1 to 1440, handoff minutes from 0 to 1440 and mode 0 (independent), 1 (B needs A) or 2 (same write). It returns −1 for rejected inputs. The page offers a smaller slider range. We compared 24 combinations across the three modes with the native `fmp team swarm` command, including ties and the largest input.

The interactive view calls the same planner through `decision`. Positive values are minutes saved, zero means the handoff consumed the overlap, −2 means the first task must finish, −3 means both agents would write to the same file and −1 signals invalid input. The schedule chart illustrates the visitor’s estimates. It never launches workers.

## FMP in chat

The same module exposes `chat_guide` for the browser. The adapter takes only the current question as UTF-8 and calls dev.29’s `automatic` task intake. Chat passes short routing guidance into the existing on-device model. The host answers supported questions about a checked delivery or time estimate directly from the current result. File rows stay outside model prompts. Product help also works without model weights. The browser has no access to the installed agent's files or tools. Model suggestions can still be wrong.

## Clean a pasted list

The clean_lines export accepts UTF-8 text with one item per line. It removes blanks and surrounding spaces, then keeps the first occurrence of each exact line. It preserves case, non-ASCII names and leading zeros. The browser limits input to 4096 characters. The separate example learner is still available for custom rules.
