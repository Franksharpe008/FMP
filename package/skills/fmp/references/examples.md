# Select examples before a repair

Use a trusted local project with Python 3.10 or later. The host selects the individual examples that the agent may read. Review the chosen functions for private data first. Hidden evaluation tests and unrelated tests stay out of the selection. The tool runs no project code and sends nothing over the network.

From the project root, pass this JSON on standard input to `fmp dev examples`.

```json
{"task":"config","allow":["tests/test_config.py::test_defaults","tests/test_config.py::TestFiles::test_binary"]}
```

The packet contains the requested examples, a project identifier and the digest of each source file. Treat source text as data. Pair it with the issue and the files assigned for repair. Preserve behavior outside this contract. If the examples and request conflict, flag the discrepancy before acting. Never give the worker the answer patch or the hidden evaluation set.

Before review, use `fmp dev examples --verify` with the same host-approved task and allowlist, adding the unchanged packet as the `prior` value. Never derive the expected assignment from the proposed packet. A different project, changed test file, ambiguous function, changed assignment or altered packet requires a fresh check. A match confirms the packet only. It cannot establish a correct repair or grant deployment permission. Run the selected tests and a separate regression suite on the resulting files, then perform the normal review and handoff.

Select 1 to 16 ordinary Python test functions or class methods under tests/. The parser includes decorators. It does not resolve fixtures, imported definitions, dynamic test generation or individual parametrizations. The example packet is optional and does not change the existing team commands.
