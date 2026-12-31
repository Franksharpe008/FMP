// Four synthetic inputs per domain. Reserve the last one for a fresh task.
export const domains = {
  business: {
    tags:['orders','shipment','batch'],
    lesson:'Count completed orders once per exact identifier. Keep leading zeros. Ignore pending rows. Return only the count.',
    ask:'How many distinct orders in this shipment batch are done? Identifiers are literal. Output just an integer.',
    inputs:[
      [['01 done','1 done','1 done','2 pending'],2],
      [['A done','B done','C done'],3],
      [['008 done','8 done','08 done','08 done','D pending','D done'],4],
      [['0006 pending','6 done','6 done','006 done','07 pending','007 done'],3]
    ],
    before: a=>new Set(a.filter(s=>s.endsWith(' done')).map(s=>s.split(' ')[0].replace(/^0+/,''))).size,
    after: a=>new Set(a.filter(s=>s.endsWith(' done')).map(s=>s.split(' ')[0])).size
  },
  animation: {
    tags:['animation','frame','clip'],
    lesson:'The ending frame is excluded. Subtract one from start plus duration times frames per second to get the last visible frame index.',
    ask:'Return only the final visible frame index of this animation clip. The start index is inclusive and the end time is exclusive. Input is [start index, duration in seconds, frames per second].',
    inputs:[[[0,2,24],47],[[1,1,30],30],[[12,0.5,24],23],[[8,3,30],97]],
    before:([start,duration,fps])=>duration*fps,
    after:([start,duration,fps])=>start+duration*fps-1
  },
  coding: {
    tags:['files','extension','import'],
    lesson:'For a CSV import, check the final extension without regard to case. Ignore names ending with another suffix, such as .csv.tmp.',
    ask:'For this import, count files whose final extension is CSV, case insensitive. Output just an integer.',
    inputs:[[['a.CSV','b.csv','c.txt'],2],[['x.csv','y.csv.tmp'],1],[['f.CsV','v.csv','w.CsV'],3],[['a.csv.bak','b.Csv','c.CSV','d.csv'],3]],
    before:a=>a.filter(x=>x.endsWith('.csv')).length,
    after:a=>a.filter(x=>x.toLowerCase().endsWith('.csv')).length
  }
}
export function fixture(domain) {
  const d=domains[domain]
  return {id:domain,tags:d.tags,lesson:d.lesson,profile:'default',
    cases:d.inputs.slice(0,3).map(([input,expected],i)=>({id:'case-'+i,input,expected,
      runs:[{before:d.before(input),after:d.after(input)}]}))}
}
