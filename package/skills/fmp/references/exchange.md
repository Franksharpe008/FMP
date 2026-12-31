# A shared check between agents

FMP can carry a read-only check between programs that exchange JSON. The receiving host must own the current task and its trusted reference. There is no model training, automatic connection, permission grant or approval to publish.

An example delivery has one missing item.

~~~json
{"protocol":"fmp/1","id":"shipment","revision":"007","task":{"goal":"Compare the dispatch to the packing list","batch":{"expected":[{"id":"0004","run":"B","value":"sealed","keep":true}],"returned":[]}}}
~~~

Pass the object to `fmp exchange` on standard input. A task accepts the same fields as a [read-only cycle](cycle.md), except previous. Use distinct string IDs and revisions of up to 96 characters. Begin with an ASCII letter or digit. Subsequent characters can also include dots, colons, underscores and hyphens. Preserve case and leading zeros. Update the revision on each change. Never treat a model's guess about the expected outcome as the reference.

The reply contains the protocol, id, revision, requestDigest, action and report. Match the receipt to the current input using `fmp exchange --verify` with a JSON object containing exactly request (the current request from the receiving host) and receipt (the unmodified reply). The receiver recomputes the check. A digest alone does not identify the sender.

| Action | Meaning |
| --- | --- |
| accept_check | Only the requested automated check passed. Read the returned result and any repaired fields. No further action is authorized. |
| resolve | At least one unresolved check remains. Correct the source, issue a new revision and check the whole affected delivery again. |
| human_review | A creative choice still needs human judgment. |

Single calls return status 0 for accept_check, 2 for either review and 1 for invalid input or a mismatch. A verified receipt with matched true can still be on hold. Missing replies, unexpected responses and unknown versions must stop the handoff. Keep the authoritative current revision outside the messages. Someone supplying both an old task and its old receipt can reproduce a valid old result.

For a series, add `--stream` to either command. Use one compact UTF-8 JSON object per line, terminated by a newline. Keep each message, including a verification pair, below 2 MiB. Split larger jobs. Read one response per line. Reject a missing action or a rejected record. The process exit status does not describe individual rows. An invalid stream or size overrun can close the process. Avoid forwarding private data. JavaScript callers can import exchange and verify from the package's ./exchange export and use plain JSON values. The protocol validates structured inputs, without inferring the meaning of arbitrary instructions or operating another application.

## Route using the receiver's policy

Use `fmp exchange --route` to validate a receipt and return a destination label in one step. Provide the same request and receipt as for verification, plus destinations from trusted local configuration. Supply exactly four distinct labels with the ID syntax. For example,

~~~json
{"accept_check":"verified","resolve":"corrections","human_review":"design","reject":"refresh"}
~~~

Return values include action, matched and destination. Match the current id and revision on valid receipts. A rejected receipt cannot clear a hold and returns a reject label without relying on its identity. An invalid configuration or malformed response stops the task. Do not use a model's routing table. Labels are inert text. The command never sends, publishes or executes anything. Permission checks stay with the caller. For multiple independent messages use --stream with --route.

## Optional reply format for a model

The [four possible decisions](actions.json) can constrain a model reply on hosts with structured output. Supply the current checked action to the model. The host must enforce the verified action independently. The model can suggest a route but cannot release a hold. Map invalid input or an unverifiable receipt to reject before any model call. A model reply is never a verification receipt. A successful check says nothing about permission to carry out an external action.
