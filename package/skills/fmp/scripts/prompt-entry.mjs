// FMP · Frank Sharpe · MIT. Prompt-only hooks for Codex and Claude Code.
import {promptHook} from './strict-record.mjs'
await promptHook(382,e=>e?.hook_event_name==='UserPromptSubmit'&&e.prompt)
