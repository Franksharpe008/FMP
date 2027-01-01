import {contracts,runCLI} from './contracts.mjs'
import {exchange,verify,route} from '../skills/fmp/scripts/exchange.mjs'
import {createLive} from '../skills/fmp/scripts/live.mjs'
import {creativeContext} from '../skills/fmp/scripts/creative.mjs'
import {stableJSON,digest} from '../skills/fmp/scripts/engine.mjs'

function stream(rows,...args){
 const {status,stdout}=runCLI(['exchange','--stream',...args],rows.map(x=>JSON.stringify(x)).join('\n')+'\n')
 return {status,rows:stdout.trim().split('\n').map(x=>JSON.parse(x))}
}
contracts(12,[
 "verified current receipt works across fresh CLI calls without key order dependence",
 "blocked receipt remains blocked on replay, edits cannot bless it",
 "the host binds task identity, revision and current content even when outcome is unchanged",
 "unknown, unbounded or malformed requests never pass",
 "creative review never silently clears a hold in live or single checks",
 "creative choices need a person even with clean comparison results",
 "narrow edits preserve direction and next step",
 "batch digest matches reference, independent of input key order",
 "a malformed record in a stream cannot authorize the next job",
 "host destination policy is separate from proposed actions",
 "route is usable at the agent entry point, combined with stream and separate from verify"
],{
 exchange,verify,route,creativeContext,
 live:q=>JSON.parse(createLive()(JSON.stringify(q))),
 referenceDigest:q=>digest(stableJSON(q)),
 stream,streamRoute:rows=>stream(rows,'--route')
},{
 send:['exchange'],confirm:['exchange','--verify'],
 destination:['exchange','--route'],conflict:['exchange','--route','--verify']
})
