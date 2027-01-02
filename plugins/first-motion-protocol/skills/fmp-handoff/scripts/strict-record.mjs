// JSON.parse keeps the last duplicate property, which could conceal an earlier verdict.
// Use the native grammar check then scan the same wire for repeated decoded keys.
export function strictRecord(raw){
 const result=JSON.parse(raw)
 const objects=[]
 const tokens=/"(?:\\.|[^"\\])*"|[{}]/g
 for(const m of raw.matchAll(tokens)){
  if(m[0]==='{')objects.push(new Set())
  else if(m[0]==='}')objects.pop()
  else{
   const after=m.index+m[0].length
   let i=after
   while(i<raw.length&&/\s/.test(raw[i]))i++
   if(raw[i]!==':')continue
   const name=JSON.parse(m[0])
   if(objects.at(-1).has(name))throw Error('Duplicate JSON field')
   objects.at(-1).add(name)
  }
 }
 return result
}
