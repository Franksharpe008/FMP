// FMP · Frank Sharpe · MIT. Capability matching only. No installs, secrets or host I/O.
const profiles=[
 ['3D motion',/\b(?:3d|three[ .-]?js|webgl|blender)\b/i],
 ['animation',/\b(?:animation|motion|animat(?:e|ed|ing)|storyboard|vfx)\b/i],
 ['sound design',/\b(?:sound design|sound effects?|sfx|web audio|audio synthesis|foley|soundscapes?)\b/i],
 ['music',/\b(?:music|songwriting|composition|midi|composer)\b/i],
 ['writing',/\b(?:writing|copywriting|copywriter|editorial|fiction|poetry|screenplay|headlines?)\b/i],
 ['visual design',/\b(?:visual design|illustrat(?:or|ion|e)|posters?|typography|logos?|graphic design|art direction)\b/i],
 ['interface design',/\b(?:ui|ux|interfaces?|web design|websites?|front[ -]?end|accessibility)\b/i],
 ['software',/\b(?:engineering|software|coding|development)\b/i],
 ['business',/\b(?:business|marketing|sales|operations)\b/i]
]
export function needs(domain,task,audible){
  const spatial=profiles[0][1].test(task)
  if(domain==='motion')return [spatial?'3D motion':'animation',...(audible?['sound design']:[])]
  if(domain==='sound')return [/\b(?:music|songs?|compose|melody)\b/.test(task)?'music':'sound design']
  if(domain==='visual')return [spatial?'3D motion':'visual design']
  if(domain==='interface')return ['interface design']
  if(domain==='general')return []
  return [domain]
}
// The host can provide short, approved capability labels. Return indices only.
// Never prefer a competing skill merely because it is listed first.
export function matchSkills(specialties,skills){
  if(!Array.isArray(skills)||skills.length>256||!skills.every(s=>typeof s==='string'&&s.trim()&&s.length<=200))throw Error('Expected up to 256 short skill labels')
  return specialties.map(specialty=>{
    const re=profiles.find(([k])=>k===specialty)?.[1]
    const indices=skills.flatMap((label,i)=>re?.test(label)&&!/\b(?:not|no|disabled|unavailable|without)\b/i.test(label)?[i]:[])
    return {specialty,indices,status:indices.length>1?'compare':indices.length?'candidate':'unmatched'}
  })
}

const reason={
 '3D motion':'Check depth and silhouette through the reveal.',
 animation:'Check anticipation, movement and the final pose.',
 'sound design':'Line up the sound with the visible change.',
 music:'Check phrasing and dynamics against the intended mood.',
 writing:'Test the opening against the promise of the brief.',
 'visual design':'Check the focal point at thumbnail size.',
 'interface design':'Test the first action on a narrow screen.',
 software:'Check the changed behavior and protect existing paths.',
 business:'Connect the claim to a verifiable customer outcome.'
}
export function guidance(specialties){
  return specialties.map(specialty=>({specialty,why:reason[specialty]}))
}
