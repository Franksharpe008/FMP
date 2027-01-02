# Compare creative directions

Use `fmp inspire --brainstorm` with a brief on standard input for a structured Blood plan. Compare the mechanisms, costs and checks privately. If the person asks for one change, present one. Revisit the choice when a constraint changes. Ask the suggested question only if the answer is missing and would change the recommendation. The plan authorizes no action.

The agent develops the ideas. The CLI gives it starting questions and checks supplied descriptions for repetition. No prompts or examples are retained. No network calls are needed.

## Before the first creative decision

Use one inspiration pass. On a matching task the entry hook calls the same local planner as the command. A supplied creative check with three routes is enough. With no tools, use a detail specific to the subject, an analogy from a different setting and an inversion of what the audience expects. Compare how the idea, structure and mechanism change. Honor fixed elements, opt-outs and limits. A request to protect other projects still protects those files and leaves the new design open.

Check the result before claiming a benefit. With a moving image and sound, watch the reveal muted, then listen for the event that lands on the change. Test a second interaction if requested. For a brief or concept only, review the words and never claim to have rendered it. When reviewing adoption, distinguish a hook, guide, command, decision, verified output and controlled comparison. The short reference describes the guidance only. It does not prove use or identify a person. Record outcomes only in an authorized report. No prompt logging is required.

## When the wording changes but the idea looks familiar

Keep the original copy. For each direction, describe the starting state, the change, and what causes it in one plain sentence. Strip out character names, colors and stylistic adjectives. Compare both descriptions before choosing. Two doors with different finishes can still open on exactly the same beat for exactly the same reason.

For a second local check, describe equivalent sequences with the same words in `structure` and equivalent causes with the same words in `mechanism`. Keep genuinely different events distinct. For example, a crowd that assembles into a face and pedestrians forming a portrait both use a group assembling into one image. A face revealed by moving shadows has a different cause. Keep intentional similarities in the required fields below. If the match depends on interpretation, flag it for review. This comparison relies on the descriptions supplied by the agent or reviewer. The engine does not infer meaning from the finished scene.

## Local commands

1. Pipe a brief to `fmp inspire`. Use `fmp inspire 1` for another prompt with the same brief. These analogies are prompts for invention, never evidence that a real source was studied.
2. Describe the work in consistent terms. **Idea** means the central concept. **Structure** means how the parts unfold. **Mechanism** means what makes it work for the audience. In a product this could be a user action, in a film a camera reveal, in a process a different way of transferring work. Keep the descriptions short and accurate.
3. Run `fmp originality FILE.json`. Example input follows. Add more directions for comparisons within the batch.

```json
{
  "brief": "Make a duplicate visible in a silent short.",
  "references": [
    {"id":"last","idea":"invoice checklist","structure":"list then total","mechanism":"flash a repeated row"}
  ],
  "directions": [
    {"id":"new","idea":"the empty seat","structure":"wide to closeup","mechanism":"two tickets collapse into one seat","fitsBrief":true}
  ]
}
```

Use `fitsBrief` only after checking the constraints yourself. False means revise. A missing judgment requires review. For required continuity, use matching fields such as `"locked":["structure"]` and `"required":{"structure":"wide to closeup"}`. Describe that same structure in each candidate. Locked dimensions are excluded from novelty checks. A mismatch or fewer than two free dimensions warrants manual review.

The screen compares word sets on each free dimension. It marks a match at 70% intersection over union, or a complete shared subset of at least three words. Two matching dimensions trigger revision. Each optional `excerpt` is compared with other supplied excerpts. Identical normalized text or seven consecutive shared words trigger a flag. Leave out required boilerplate. Alternatives are checked symmetrically, so review a flagged pair together before deciding which to revise.

No prior examples means comparison coverage is unknown. A clear result means only that the configured rules found no overlap. The CLI cannot see rendered files, hear recordings, detect all paraphrases, judge intent, determine legal rights or search the world. Compare the actual artifacts side by side. In particular, check a different audience, screen size, point of view or input. The agent should explain what changed for the person using the work. Keep intentional brand elements and direct user constraints intact.

## Check an answer before showing it

Pipe a JSON object with `request` and `reply` strings into `fmp inspire --check`. You can add `require` and `avoid` lists of terms and a positive `wordLimit`. For example, use `{"request":"Keep the price fixed.","reply":"Try a discount for renewals.","wordLimit":12}`. Read the specific issues and revise only the affected parts. The check can catch a missing heading, an empty line of content, a price change or a missing numeric target. Review names and implied promises yourself.

The check runs only when called. Exit 2 signals recheck, clarify or review. “No conflict flagged” covers the checks named in this result. It says nothing about creative quality or permission to act.

## Assemble labeled drafts with Blood

When the brief names a fixed set of lines, pass its plain text to `fmp inspire --layout`. If the shape is unambiguous, this returns a JSON schema in reading order. For a host that supports structured output, use it as the response schema. Ask for one short value per field with no internal headings. Keep the user's quantities, exclusions and exact words in the brief. Use distinct actions and visible endings. Free-form requests can continue through the ordinary inspiration flow.

Pipe the original `request` and the generated object under `fields` into `fmp inspire --render`. Supply `wordLimit`, `require` and `avoid` when the brief specifies them. For example, use `{"request":"Give two lines labeled Start and End.","fields":{"01_Start":"A prism rolls into sunlight.","02_End":"A spectrum spells the opening date."},"wordLimit":24}`. Rendered text is available under `rendered` only after the local checks clear. Revise the affected fields on exit 2. A malformed form returns an input error. If a failed phrase repeats, retry from the original constraints without copying the faulty draft. Keep all attempts for evaluation. Review the meaning and practical result separately.
