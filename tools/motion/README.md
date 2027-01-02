# FMP motion

Blood 0.0.30 renders the opening paths, calculates each layer of the instrument, moves the dial and times empty-field hints. Browser bindings handle input, accessible controls and drawing. The embedded module starts without a second network request.

Run these commands from this folder with Blood and its WebAssembly linker configured.

```sh
blood check && blood test
out=$(mktemp -d)
blood build motion.first_light --emit cdylib --target wasm32-unknown-unknown --dev --opt 3 --lto off -o "$out/motion.wasm"
blood build motion.main --dev -o "$out/pack-motion"
"$out/pack-motion" "$out/motion.wasm"
(cd ../spotlight && blood build spotlight.main --dev -o "$out/spotlight" && "$out/spotlight")
```

The Get Involved card shares the opening renderer. Its eight-second cycle holds the assembled mark, repeats the light sweep and pauses outside the viewport.

Check the opening, skip, replay, pause, drag, step changes and reduced motion. The still images and tool links also work without WebAssembly.

The handoff in Take FMP with you uses dispatch.blood for the spring, layer positions, light trails and pointer response. Hover the GitHub link or focus it from the keyboard to raise the pass. The same markup works without animation.

The scan function in trace.blood drives both the instrument lift and the moving highlight over the measured times. Pausing or reducing motion leaves the chart readable. The spotlight build reads the 46 pairs in docs/downloads/coordination-board.csv, generates one bar per row in file order and verifies the number of checked values. Bar height represents elapsed seconds saved on a 2.1-second scale. The range control and Studio read the selected row, without substituting the overall median. The same Blood build generates names and short descriptions for the Studio sidebar and the workbench.
