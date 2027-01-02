// First Motion Protocol · Frank Sharpe · MIT
import { strictRecord } from './strict-record.mjs'
import { coordinate } from './team-advice.mjs'
import { assessBatch } from './readiness.mjs'
import { resolveWork } from './resolve.mjs'

async function readInput() {
  const chunks = []
  let size = 0
  for await (const chunk of process.stdin) {
    size += chunk.length
    if (size > 1048576) throw Error('Use at most 1 MiB of input.')
    chunks.push(chunk)
  }
  try {
    return strictRecord(new TextDecoder('utf-8', {fatal:true}).decode(Buffer.concat(chunks)))
  } catch {
    throw Error('Use one UTF-8 JSON object with unique keys.')
  }
}

function evaluate(action, data) {
  if (!data || Array.isArray(data) || typeof data !== 'object') throw Error('Expected an object.')
  switch (action) {
    case 'plan': return coordinate(null, data)
    case 'check': return assessBatch(data)
    case 'prices':
      if (!data.input || !Object.hasOwn(data.input,'prices') || Object.keys(data.input).length !== 1)
        throw Error('Supply only the prices rule in input.')
      return resolveWork(data)
    default: throw Error('Choose plan, check or prices.')
  }
}

try {
  if (process.argv.length !== 3) throw Error('Use one action and pass JSON on standard input.')
  console.log(JSON.stringify(evaluate(process.argv[2], await readInput())))
} catch (err) {
  console.error(JSON.stringify({error:err.message, permission:false}))
  process.exitCode = 1
}
