# Check whether an update earns its place

A newer version is a reason to investigate. Keep the installed release while you test. This workflow tracks public metadata and local evidence. Deployment and rollback of installed software are separate operator decisions.

Use a private FMP home outside the project. From the project root run `fmp current status`. Use the latest integer revision for every mutation. The example below assumes an empty watch list and a baseline you have independently verified.

~~~sh
printf '%s' '{"revision":0,"kind":"github-release","name":"obra/superpowers","baseline":"v7.0.0","hours":24}' | fmp current watch guides
fmp current refresh guides
fmp current status
~~~

Use github-release for a public repository release tag, github-head for the latest commit, npm for the latest package version or pypi for a registry version. Differences may include older versions. Confirm the version manually. Up to twelve sources and intervals of 1–720 hours are supported. Only use names approved for disclosure. Refresh sends public package names and conditional request metadata to the selected registry. It does not send your files or use account credentials. An unavailable source is unknown. Refresh an individual source early with `fmp current refresh guides --force`. With explicit approval, setting FMP_REFRESH_ON_START=1 checks at most one due source per entry with a short timeout and a 15 minute retry delay. No background service is installed.

## Compare on local copies

- Register `fmp current plan guides` with a JSON object on stdin containing revision, repeats and roster. Each item has id, input, expected and a boolean reserved field. Use at least three distinct development cases and one reserved case. Keep expected answers independent from the adapter. Use 3–32 rounds, at most 96 paired observations and 64 KiB of non-sensitive cases. The roster is stored locally.
- Prepare a trusted, isolated, read-only adapter for the two exact versions you have installed in separate environments. `fmp current compare guides -- node compare.mjs` takes a revision object on stdin. The adapter receives one JSON object containing version and input on standard input. It must return one JSON answer on standard output and exit successfully. Map only explicitly allowed versions. Treat all inputs as data. The runner starts a new process for each arm, alternates order and measures startup. It runs with local user permissions. It cannot establish that an adapter, its dependencies or its reported version are trustworthy.
- Review every result using the [gain policy](gains.md). A failed adapter, stale evidence, changed version, slowdown or insufficient gain prevents selection. Exit 2 means review. Recheck the environment and the adapter before selecting. For eligible evidence supply revision, version and by to `fmp current select guides -- node compare.mjs` with the same adapter. This records the tracked baseline only. The comparison binds the adapter file and interpreter argument. Independently pin runtime and dependencies.
- Use `fmp current rollback guides` with revision to return to the previous tracked baseline, or `fmp current forget guides` with revision to remove the watch. Neither operation edits installed files.
