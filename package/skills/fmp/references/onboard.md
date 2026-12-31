# Check an export without renaming the columns

A purchase order specifies a price and a revision. The supplier sends back their own spreadsheet. Check the returned amounts while leaving both originals alone. Start with UTF-8 CSV exports, one approved reference and one actual return.

1. Choose one unique line ID, a version or run and one value to compare. The reference also needs a protected flag using lower-case true or false. Verify that both files use the same units, precision and IDs. The checker cannot infer these from the headings.
2. Create a local proposal. The optional template file contains header names and proposed matches only. It must be a new file. With no option the command prints the proposal without writing a file.

~~~sh
fmp onboard orders.csv supplier.csv --template columns.json
~~~

3. Open the proposed file. On each side, check the fields object. Replace null or incorrect suggestions with the exact original column header, including case and spaces. Keep both header arrays unchanged. Ambiguous names such as a file with both Price and Total need a human choice. Use separate maps for separate comparisons. Check any ignored columns separately if they matter.
4. With a reviewed map, compare the actual files. Repeat the same command after a correction from the supplier.

~~~sh
fmp onboard orders.csv supplier.csv --map columns.json
~~~

If the layout changes, generate and review a new map. Never use an expected file as a substitute for a missing return. A proposal can exit successfully without evaluating any values. Require a comparison state of clean before accepting the mapped fields. A review exits with code 2 and lists the affected IDs. Invalid evidence stops with code 1. See the [rules, example and limits](batches.md). In addition, each export may have up to 128 distinct headers, at most 128 characters each. Repeated or ambiguous normalized header names are refused. All comparisons use exact text. Price 8.0 differs from 8.00. Protect the local map like the headers it contains. No model, upload or account is involved.
