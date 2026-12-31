# Local file checks

Run these on the supplied examples. A review result holds the batch for correction.

~~~sh
node skills/fmp/scripts/fmp.mjs reconcile examples/field/expected.csv examples/field/returned.csv
node skills/fmp/scripts/fmp.mjs reconcile examples/field/expected.csv examples/field/corrected.csv
~~~
