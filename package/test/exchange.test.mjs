import {contracts,runCLI} from './contracts.mjs'
import {exchange,verify,route} from '../skills/fmp/scripts/exchange.mjs'
import {createLive} from '../skills/fmp/scripts/live.mjs'
import {creativeContext} from '../skills/fmp/scripts/creative.mjs'
import {stableJSON,digest} from '../skills/fmp/scripts/engine.mjs'

function stream(input,...args){
 const {status,stdout}=runCLI(['exchange','--stream',...args],input)
 return {status,rows:stdout.trim().split('\n').map(x=>JSON.parse(x))}
}
contracts(12,{
 exchange,verify,route,creativeContext,
 live:q=>JSON.parse(createLive()(JSON.stringify(q))),
 referenceDigest:q=>digest(stableJSON(q)),
 stream,streamRoute:input=>stream(input,'--route')
},{
 send:['exchange'],confirm:['exchange','--verify'],
 destination:['exchange','--route'],conflict:['exchange','--route','--verify']
})
