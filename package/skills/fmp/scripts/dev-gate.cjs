// FMP, Frank Sharpe. This file loads in a fresh trusted Node process before
// its declared script. EOF, malformed input or interruption means do not run.
'use strict'
const fs=require('node:fs')
const gate=Buffer.alloc(1)
try {
 if(fs.readSync(0,gate,0,1,null)!==1 || gate[0]!==1)process.exit(113)
} catch { process.exit(113) }
