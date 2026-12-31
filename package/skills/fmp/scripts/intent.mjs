// Frank Sharpe · MIT. Local intent checks for five scoped, approved lesson families.
// Require an applicable object and compatible operation. Explicit exceptions veto similarity.
import {select,validate,profile} from './engine.mjs'
function intent(card,s){
  const has=expr=>expr.test(s)
  const tags=card.tags.slice().sort().join(' ')
  switch(tags){
    case 'blender curve fcurve keyframe':{
      if(!/blender/i.test(card.lesson))return
      const track=has(/\b(blender|animation|fcurve|f curve)\b/)
      const keys=has(/\b(keys?|keyframes?|points?|samples?|fcurve|f curve|curves?|frames?)\b/)
      const load=has(/\b(add|load|import\w*|build|creat\w*|insert\w*|populat\w*|fill\w*|bulk|batch|write|push|new|empty|blank|fresh)\b/)
      const excluded=has(/\b(existing|overwrite\w*|merge|unsorted|out of order|one at a time|replace|custom handles|repair|kitchen|explain|describe|manual|locked|preserv\w*|export|dump|remove|delete|retime|simplify)\b/)
      return track&&keys&&load&&!excluded
    }
    case 'forge raster render spheres':
      if(!/sphere/i.test(card.lesson))return
      return !has(/\b(transparent|glass|refracti\w*|translucent|gpu|reflective|volumetric|physics|collision\w*|lighting|shade\w*|keep the full|retain the full|must visit)\b/)&&
        has(/\b(spheres?|balls?|orbs?)\b/)&&has(/\b(cpu|pixels?|raster\w*|opaque|solid|software)\b/)&&
        has(/\b(render\w*|scan\w*|pixels?|draw\w*|raster\w*|paint\w*|project\w*)\b/)
    case 'export orbit':{
      if(!/silent/i.test(card.lesson))return
      const delivery=has(/\b(encode|export|mp4|write|save|copy|deliver|render|output|download|package|give me|get|produce)\b/)
      const media=has(/\b(clip|frames?|movie|mp4|silent|demo|soundtrack|video|animation|footage)\b/)
      const changes=s.replace(/\b(?:no|without) (?:a |any )?(?:soundtrack|audio|sound|music|narration|voice over|edits?)\b/g,'')
      return has(/\borbit\b/)&&delivery&&media&&
       !/\b(audio|narration|sound|music\w*|voice|score|soundtrack|edit\w*|modif\w*|custom\w*|camera|planet\w*|sales|upload\w*|trim\w*|cut|crop\w*|overlay|subtitle\w*|logo|resiz\w*|retim\w*|replace|add|speed up the clip)\b/.test(changes)
    }
    case 'extension files import':{
      if(card.profile==='default'||!/csv/i.test(card.lesson))return
      const detection=has(/\b(extensions?|suffix\w*|ending|end|uppercase|lowercase|case|capitalization|select|how many|tally|pick|filter|identify|which|only)\b/)
      const incompatible=has(/\b(rename|delimiter|schema|headers?|literal|case sensitive|lowercase only|uppercase only|contents?|parse|convert|recover|restore)\b|\b(find|select|keep|include|collect|return) (?:the |only )?(backup|archived|temporary|compressed)/)
      return has(/\bcsv\b/)&&detection&&!incompatible
    }
    case 'batch orders shipment':{
      if(card.profile==='default'||!/completed orders/i.test(card.lesson))return
      const objects=has(/\b(orders?|purchases?)\b/)
      const finished=has(/\b(done|completed?|finished)\b/)
      const aggregate=has(/\b(how many|count\w*|tally|number of|total|distinct|unique)\b/)
      const incompatible=has(/\b(without counting|dropping|strip\w*|remove leading|waiting|including duplicates|pending only|every row|all rows|line items|order lines|as numbers|numeric|still pending)\b|\b(exclude|ignore|skip|omit|except|not) (?:the )?(?:completed?|done|finished)\b|\b(count|tally|total) (?:only )?pending\b/)
      return objects&&finished&&aggregate&&!incompatible
    }
  }
}
export function recall(prompt,cards,model='default'){
  profile(model)
  const s=prompt.slice(0,32768).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ')
  const matches=[],other=[]
  for(const card of cards){
    if(card.profile!==model||!card.eligible)continue
    validate(card)
    const relevant=intent(card,s)
    if(relevant===undefined)other.push(card)
    else if(relevant)matches.push(card)
  }
  if(matches.length>1)return null
  return matches[0]??select(prompt,other,model)
}
