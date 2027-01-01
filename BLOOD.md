# What runs in Blood

The native [page builder](website/page.blood) turns the [HTML template](website/shell.html) into the landing page. It pairs each tool button with its panel, generates both sets of fields in the comparison form, and binds the three chip controls to their instructions. The [animation module](website/first_light.blood) computes frame geometry and timing. The [browser adapter](website/canvas.js) draws it.

The [engine](package/engine/package.blood) compiles to WebAssembly. The website and CLI use the same build for the comparison of ideas and the indexed check of returned work. The host normalizes text, assigns exact word or record IDs and performs a second independent merge for records. The [native command](package/engine/cli.blood) handles run and version checks directly in Blood, including reading JSON and writing the receipt.

The installed agent adapters, routing, most CLI commands, installers, browser event handlers and local model runtimes still have dependencies outside Blood. The stable download and live website are separate from this development branch.

## Repeat the comparison

Follow [the build instructions](BUILD.md) first. From the root of a clone with the baseline commit available, run the following in a POSIX shell. The comparison imports and executes code from both checkouts. Use a trusted baseline. Omit the final binary argument to skip the native command checks.

```sh
work="$(mktemp -d)"
git worktree add --detach "$work/base" bd183ed97d0eef89baa0af9a204e2d83ee8b03fe
(cd package/engine && blood build firstmove.main --dev --opt 3 --lto off -o "$work/fmp-blood")
node tools/verify-blood.mjs "$work/base" "$work/fmp-blood"
git worktree remove "$work/base"
```

## One local run

Apple silicon, macOS, Node 24.21.0, Blood 0.0.30 and Zig 0.14.1. The [comparison script](tools/verify-blood.mjs) alternates run order, skips warm-up samples and reports medians. It compared 9,123 shift results, 1,200 workshop results, 2,419 idea comparisons, 1,001 batches and 46 command inputs, including expected errors. All matched the baseline on this run.

| Timed work | Baseline | Blood branch |
| --- | ---: | ---: |
| Six reference shift problems, repeated 20 times | 28.73 ms | 2.37 ms |
| 400 mixed shift problems | 3.48 ms | 1.65 ms |
| 400 workshop jobs | 27.76 ms | 21.88 ms |
| 150 fresh idea comparisons | 13.44 ms | 13.22 ms |
| 10,000 expected and 10,000 unrelated returned IDs | 23.08 ms | 22.09 ms |
| Start a process and check four run pairs | 49.64 ms | 3.81 ms |

The last row compares launching the full Node CLI with launching the dedicated native executable. The other rows exercise functions in a running Node process. Small timing differences may be noise. These numbers describe those workloads on one computer. They do not measure model speed or end-to-end agent performance.

The first CSV port took 25.41 ms against 22.61 ms on the mismatch case. Comparing sorted pairs directly removed the cost of serializing two complete reports while keeping both checks. Run the tests again before promoting changes.

## Check what a visitor sees

Serve `docs` locally. Open each of the five tools on phone and desktop layouts. In Compare ideas, submit two descriptions with the same sequence and cause, change the second cause, and run it again. Pass the preferred result into the draft editor. In Check two CSVs, change one run label and one value, confirm two issues, then correct both and recheck. Test skip, replay, animation pause and resume, and reduced motion.
