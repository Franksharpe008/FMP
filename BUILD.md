# From source to a working copy

The installer and local examples use the included WebAssembly files. Building it yourself is optional. The compiler is a separate tool. This project includes the [Blood source](package/engine/main.blood), [exports](package/engine/package.blood), [Blood build driver](package/forge/main.blood) and the optional [Blood repository reader](package/engine/native/reader/reader.blood) with its [platform bindings](package/engine/native/repository.c).

## Run the software tests

Use Node.js 20 or newer, npm, Python 3, and Git. Start from a clean copy. In the package directory run `npm test`. The main command line tool needs no npm dependencies. A few optional tasks have their own requirements in the companion folders.

## Rebuild the tests for the public commands

The suites for scheduling, record checks, creative guidance, saved work and team coordination use [Blood test cases](package/test/contracts). The [registry](package/test/contracts/registry.blood) gives each case a name at its suite and index. When changing a suite, keep that order aligned with the handler and the independent count in [the dispatcher](package/test/contracts/main.blood). The [host](package/test/contracts.mjs) calls the actual functions and command line. For repair checks the [test driver](package/test/repair-api.py) exposes a fixed list of project functions. Only an explicit rejection satisfies a negative case. An interpreter failure breaks the test. The test module receives just one named import. The [linker helper](package/test/testlink/main.blood) permits that import for this test build only. The installed skill never loads the test module. When a case waits for an asynchronous result, the test host records each completed call. It checks the operation and input on resume before reusing the recorded result. A changed request stops the test.

From the repository root with Blood 0.0.30 and Zig on the path, build in a temporary directory and compare the result before replacing anything.

```sh
(
  set -eu
  export BLOOD="$(command -v blood)"
  export FMP_TEST_WASM_LD="$PWD/package/engine/link-wasm.sh"
  stage="$(mktemp -d)"
  trap 'for f in "$stage/wasm-ld" "$stage/contracts.wasm"; do if test -f "$f"; then unlink "$f"; fi; done; rmdir "$stage"' EXIT
  cd package/test
  (cd testlink && "$BLOOD" check && "$BLOOD" lint && "$BLOOD" build testlink.main --dev -o "$stage/wasm-ld")
  (cd contracts && "$BLOOD" check && "$BLOOD" lint && BLOOD_WASM_LD="$stage/wasm-ld" "$BLOOD" build checks.exercise --emit cdylib --target wasm32-unknown-unknown --dev --opt 3 --lto off -o "$stage/contracts.wasm")
  cmp "$stage/contracts.wasm" contracts.wasm
  cd ..
  node --test --test-concurrency=2 test/*.test.mjs
)
```

A deliberate change to the test source should produce a different binary. Review it first, then replace the comparison with a copy of the staged module and rerun all package tests.

## Rebuild the engine

Use Blood 0.0.30 and a WebAssembly linker. The tested linker was Zig 0.14.1 running its wasm-ld command. On a POSIX shell the following example assumes blood and zig are available on PATH. Use absolute paths to your trusted tools if they are elsewhere.

```sh
cd package
export BLOOD="$(command -v blood)"
export BLOOD_WASM_LD="$PWD/engine/link-wasm.sh"
npm run build
npm test
```

If you already have a compatible wasm-ld, set BLOOD_WASM_LD to that executable instead. The driver checks and tests the engine and agent, then compiles the checker, advisor and scheduler in a private temporary directory. It waits for all three compiles before replacing engine.wasm, advisor.wasm and shop.wasm in package/skills/fmp/scripts. The package includes the sources needed for all three. For a modified build, review your changes before refreshing the local runtime file list with `node tools/manifest.mjs` from the repository root. This maintainer command also needs the compiler. Leave the downloaded manifest untouched when verifying an original release. The manifest checks for accidental differences, not publisher identity.

### Direct Blood commands

Start at the repository root. With the same compiler and linker settings, these commands rebuild the runtime and regenerate the list of file hashes. The installer and ordinary users still use the bundled runtime.

```sh
(cd package/forge && "$BLOOD" check && "$BLOOD" test && "$BLOOD" run forge.main -- build)
(cd package/forge && "$BLOOD" run forge.main -- manifest)
```

The [manifest builder](package/forge/manifest.blood) rejects links, special files and forbidden extensions. It writes the replacement only after it reads the entire file list. A failed compile leaves earlier modules available. A failure while copying individual completed files can require a rebuild.

The native helper is optional. Build it with `sh package/engine/native/build.sh` in a separate checkout with Blood 0.0.30, compatible Node headers, a C compiler, pkg-config and libgit2 1.8 or newer. Set `BLOOD` to the compiler path if it is outside your PATH. The build links the Blood reader into the local module. The default Git backend works without this build. Keep machine-specific binaries out of the portable release. The standard installation uses Git.

## Build the standalone check-runs command

This experimental entry point supports `check-runs` with JSON on standard input or in a regular file. The full `fmp` command still uses Node. From the repository root, use a local output directory outside the source tree.

```sh
out="$(mktemp -d)"
(cd package/engine && blood build firstmove.main --dev --opt 3 --lto off -o "$out/fmp-blood")
printf '%s' '[["a","1","a","1"],["a","1","a","2"]]' | "$out/fmp-blood" check-runs
```

Expect `{"stale":[false,true]}`. A malformed or empty batch should exit with an error and an empty standard output.

## Link the two offline website modules

The opening animation, comparison engine and their shared decoder ship in release mode. Their build uses Blood 0.0.30 with full link-time optimization. Use a compatible linker for these three targets. Zig 0.16.0 with LLD 21.1.0 built this snapshot. The earlier Zig 0.14.1 linker cannot read the compiler’s release bitcode. You can keep using it for the separate package build. To use an isolated Zig 0.16.0, put its directory first on the build shell’s PATH before running the commands below.

## Update the browser comparison

After rebuilding the engine or changing the originality check, use the website linker above and run `node tools/build-blood-web.mjs` from the repository root. The direct equivalent is `(cd website && "$BLOOD" run motion.main -- compare)`. The [Blood assembly step](website/comparison.blood) uses the [browser binding](website/comparison.js) and stops if an expected section is missing. It bundles the same compiled WebAssembly and comparison logic into `docs/assets/blood.js` and copies the shared CSV parser into `docs/assets/batch.js`. The page can then compare two sets of descriptions without sending them anywhere. Check the sample pair on the site, change the ending and repeat the check. Also try your own pair of descriptions and an empty field.

## Rebuild the page and animation

Start in the repository root with the same compiler and linker. Edit the shared controls, linked panels and public release version in `website/page.blood`. The `website/page_*.blood` files build each section with the element helpers in `website/html.blood`. The site sends visitors to the GitHub repository for installation. Keep the Git and ZIP choices in the README. The build generates `docs/index.html`. The native Blood bundler embeds the WebAssembly in `docs/assets/first-light.js` alongside the browser drawing adapter. The splash starts without a separate request for motion.wasm.

The [offline loader](website/decoder/main.blood) uses Anomaly’s Blood LZ4 package. The initial build fetches the pinned dependency for the page and decoder. Both lockfiles identify the same source. For offline rebuilds, run these fetches once while connected, then set `BLOOD_OFFLINE=1`. Open the page with its own matching assets. The comparison script uses the loader initialized by the opening animation, even if the visitor skips the animation.

For compiled modules between 16 and 131,072 bytes, the [site packer](website/offline_blocks.blood) also tries a bounded search for a smaller LZ4 block. It keeps the standard encoding if the alternative would be as large or larger. The bundler checks each compressed WebAssembly module against the original bytes before writing the page. Visitors receive those two modules in the existing scripts. The browser checks the decoded size and header before instantiating each one.

```sh
export BLOOD="$(command -v blood)"
export BLOOD_WASM_LD="$PWD/package/engine/link-wasm.sh"
cd website
"$BLOOD" pkg fetch --frozen
(cd decoder && "$BLOOD" pkg fetch --frozen && "$BLOOD" check && "$BLOOD" test)
"$BLOOD" check
"$BLOOD" test
"$BLOOD" build motion.first_light --emit cdylib --target wasm32-unknown-unknown --release --opt z --lto full -o motion.wasm
"$BLOOD" run motion.main
cd ..
```

## Run the web studio

Serve the repository’s docs folder from localhost, for example with `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs`. Open the local URL and choose AI studio. The website needs HTTPS or localhost to start a worker, check hashes and store model files. No API key is needed.

Run `node tools/build-inspire-web.mjs` after editing the creative classifier, inspiration plan or principles. Use the same Blood and wasm-ld settings as the opening animation. The browser build compiles the agent source with a [planner-only entry](package/planner/main.blood). It checks the module for imports and required exports before replacing the browser file. Run the engine build before refreshing the web files. Direct file previews fall back to the offline planner when browser restrictions block loading a local module. Run `node tools/build-blood-web.mjs` with the compiler and linker settings above. The [browser builder](website/browser.blood) compiles the engine in a temporary directory with just the exports needed by the page. It embeds that module and copies the method and record adapters into the site so local previews still work without a server. Then check a locked revision, an empty input, a failed download and a retry. Check the exported draft against the edited text.

The optional studio loads Liquid AI LFM2.5-350M or LFM2.5-1.2B-Instruct Q4_K_M GGUF directly from Hugging Face. See [model terms](https://huggingface.co/LiquidAI/LFM2.5-350M-GGUF/blob/main/LICENSE). The browser adapter in docs/assets/wllama-4.1.0.js is the ESM index.min.js file from @wllama/wllama 4.1.0 (MIT). The model worker pins and verifies the model and matching runtime (regular or compatibility build) before loading. The model has no shell, external tools or remote inference endpoint.

## Try the agent from the terminal

Run these commands at the repository root with Blood 0.0.30 on your path.

```sh
work="$(mktemp -d)"
(cd package/agent && blood build agent.main --dev --opt 3 --lto off -o "$work/fmp-agent")
printf '%s' 'Brainstorm a way to get more bookings without cutting prices.' | "$work/fmp-agent" brainstorm
printf '%s' 'What do you think of my FMP skill?' | "$work/fmp-agent" suggest
printf '%s' 'invoice' | "$work/fmp-agent" find
printf '%s' '[]' | "$work/fmp-agent" worker-rule sites
git ls-tree -rlz HEAD | "$work/fmp-agent" measure
"$work/fmp-agent" --help
```

Roll Call also works in a detached folder with only Python for text and CSV. After editing [its decisions](package/agent/roll_call.blood), rebuild the agent, then check that the embedded lookup matches exactly.

```sh
printf 'null' | "$work/fmp-agent" worker-rule roll-table | python3 -c 'import json,sys,pathlib; body=pathlib.Path("package/skills/fmp/companions/roll-call/scripts/roll_call.py").read_text(); table=json.load(sys.stdin); sys.exit(0 if table and body.count(table)==1 else "Regenerate the Roll Call lookup")'
```

To refresh it, decode the JSON string printed by `worker-rule roll-table` and replace the block from the generated comment through `VERDICTS` in [the standalone checker](package/skills/fmp/companions/roll-call/scripts/roll_call.py). Rebuild the runtime manifest and repeat the check.

The plain text commands take a short task on standard input. The other commands read structured records. See the tests for [queue selection](package/agent/queue.blood), [team decisions](package/agent/team.blood), [matching](package/agent/partners.blood) and [receiving evidence](package/agent/assessment.blood). The separate fmp-blood executable checks paired runs.

### Run a portable command directly in Blood

After building the native agent above, add `fmp` before the command name. For example, start with a fixed price and then check a draft that breaks the rule.

```sh
printf '%s' 'How can I test a new service without changing the price?' | "$work/fmp-agent" fmp inspire --brainstorm
printf '%s' '{"request":"Keep the price fixed. No discounts.","reply":"Offer 20% off."}' | "$work/fmp-agent" fmp inspire --check
```

The first command should offer three approaches. The second should print a recheck and exit 2. Try replacing the discount with a choice of pickup times, then check the revised answer. A clear check still requires human judgment.

Run `"$work/fmp-agent" fmp --help` for the native subset. It includes help, search, guidance, brainstorming, reply checks, team checks, queue validation and scans. The directory also describes commands that require the installed host, such as connecting an agent or saving a checkpoint. The native path refuses those commands. It reads UTF-8 and accepts decimal variation numbers 0 through 9999. Use the portable host for Unicode compatibility normalization before classification. Older single-word commands keep their existing inputs and output formats.

In a checkout of this branch, try the same brainstorm with `node package/skills/fmp/scripts/fmp.mjs inspire --brainstorm`. Use `suggest --methods` for a short reading list and a check for each method. The [repeatable comparison](BLOOD.md) covers both entry points.

## Reproduce the scheduling comparison

The engine build also compiles `package/shop-api/bridge.blood` with the engine sources in a temporary package. Scheduling and paired benchmark requests load this additional receipt codec. Use the same pinned compiler and linker as above. The native executable accepts the same shop requests on standard input, including --verify, --revise, --verify-revision, --review and --verify-review.

    (cd package/engine && blood build firstmove.main --dev --opt 3 --lto off -o "$work/fmp-blood")
    printf '%s' '{"protocol":"fmp/shop/1","id":"morning","revision":2,"jobs":[[[0,3],[1,1]],[[1,3],[0,1]]],"proposal":null}' > "$work/input"
    "$work/fmp-blood" shop < "$work/input"
    node package/skills/fmp/scripts/fmp.mjs shop < "$work/input"

Both results should have the same request digest and a span of four. A generated schedule grants no permission to start a machine. For delegation, see the [read and write example](package/skills/fmp/references/team.md) and the [separate plugin comparison](benchmark).

## Native receipt checks

Use the same executable from the previous section. A review or an impossible shift returns status 2. Invalid input returns 1. Neither permits execution.

    "$work/fmp-blood" reconcile package/examples/field/expected.csv package/examples/field/corrected.csv
    "$work/fmp-blood" reconcile package/examples/field/expected.csv package/examples/field/returned.csv

The first comparison should be clean. The second finds four issues. One missing ID can be hidden by a duplicate when you check only the row count.

    printf '%s' '{"protocol":"fmp/shift/1","id":"press","revision":"a","proposal":null,"task":{"closed":{"A":[0],"B":[],"C":[]},"jobs":[["A",0,4,1,[]],["B",0,4,2,[0]]]}}' | "$work/fmp-blood" shift

The plan should start the two jobs at 1 and 2. For a receiver, supply the original request and the returned receipt together as `{"request":...,"receipt":...}` on standard input to `shift --verify`. A changed revision must fail even if the start times still fit.

Both `gains` entry points take the same [registered trial format](package/test/gains.test.mjs). Cases with missing observations, slower repairs or inaccurate results keep the overall verdict in review.

## Rebuild the independent test data generator

The test cases live outside the installed skill. The generator uses its own seeds and builds labels before running either record checker. Blood also prepares the dispatch queues, frame checkpoints, label trials and model requests for the optional local examples. The host controls the approved models, local connections, deadlines and process isolation. The checked-in binary lets the examples run without the compiler. Run these commands from the repository root to rebuild it from source.

~~~sh
(
  cd package/examples/field/fixtures
  "$BLOOD" check && "$BLOOD" test && "$BLOOD" build fixtures.draw --emit cdylib --target wasm32-unknown-unknown --dev --opt 3 --lto off -o ../fixtures.wasm
)
node package/examples/field/stress.mjs 1
node --test package/test/batch.test.mjs
~~~

## Edit the site examples

The gallery and draft editor share [stories](website/stories.blood), [formats](website/directions.blood) and [assistant suggestions](website/suggestions.blood). The [catalog builder](website/catalog.blood) checks all links and section counts before it emits the page. Rebuild the page after an edit. The browser reads a data block in the generated page, so the examples do not need another download or a model call.

### Studio editor

Run this from the repository root to rebuild the on-device [editor](website/editor). The website worker loads the small compiled module from the same origin. It has no imports and shares one instance between conversations, drafts and comparisons. The original local-file examples still work without starting the online worker.

```sh
(
  cd website/editor
  "$BLOOD" check && "$BLOOD" test && "$BLOOD" lint &&
  "$BLOOD" build editor.compose --emit cdylib --target wasm32-unknown-unknown --dev --opt 3 --lto off -o ../../docs/assets/studio.wasm
)
```

When changing the interface, version the worker URL in the Studio binding and the editor asset URL in the worker together. Rebuild the page. On a local web server try a new question, a short follow-up and **Draft this**. The reply should become the brief before writing begins. Protect one part, request a revision and check that the locked text stays put. A short invitation with no event time is a useful check for invented details.

## Rebuild the comparison inputs

The [Blood generator](tools/verification) supplies seeded test data to both comparison scripts. The scripts load the included WebAssembly module with Node, then call each implementation and time the runs independently. The generator imports neither implementation.

From the repository root with Blood 0.0.30 and Zig 0.14.1 on PATH, use a temporary build to check the included module.

```sh
(
  set -eu
  export BLOOD="$(command -v blood)"
  export BLOOD_WASM_LD="$PWD/package/engine/link-wasm.sh"
  stage="$(mktemp -d)"
  trap 'if test -f "$stage/verification.wasm"; then unlink "$stage/verification.wasm"; fi; rmdir "$stage"' EXIT
  (cd tools/verification && "$BLOOD" check && "$BLOOD" lint && "$BLOOD" test --engine native && "$BLOOD" build verification.draw --emit cdylib --target wasm32-unknown-unknown --dev --opt 3 --lto off -o "$stage/verification.wasm")
  cmp "$stage/verification.wasm" tools/verification.wasm
)
```

Follow [Repeat the comparison](BLOOD.md#repeat-the-comparison) to replay both scripts against a trusted baseline and the two native executables.
