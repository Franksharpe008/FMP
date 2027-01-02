// First Motion Protocol · Frank Sharpe · MIT
// Each starter has three complete, hand-written takes. No model or network needed.
(()=>{
'use strict'
const $=id=>document.getElementById(id)
const situations=[
 'My coworkers love my hot sauce. How could I test demand with $30 before I order bottles?',
 'How could a silent five-second film show that a bakery only opens after midnight without showing a clock?',
 'I have 20 minutes before friends come over. The kitchen is a mess. Where do I start?',
 'How do I make a kitchen sound like a spaceship taking off with only objects I have at home?',
 'Two lists disagree about which orders arrived. What should I check before I call the supplier?',
 'Help me thank a friend who called me every morning while I was out of work. Keep it to two lines.'
]
const starters=[
 ['business',situations[0],
  ['The empty bottle','Display one empty bottle with a sample label and the price you plan to charge.','Spend at most $30 on a mockup. Invite coworkers and people outside work to reserve a bottle. Track the groups separately.','Wait for five reservations, including two from outside work. Then check how many become paid orders before buying in bulk.'],
  ['A box office','Treat your first batch like a small show with ten seats. Put ten numbered slips beside one empty bottle.','Post the price. Move a slip to the sold side only for a confirmed order. Keep the $30 for a sample label and signs.','If fewer than five slots fill by Friday, ask people who passed what held them back. Hold off on bottles.'],
  ['The buyer writes the label','Ask each fan what meal they would put the sauce on. Let their answers name two versions.','Make two paper labels for under $30. Offer both at the same price and ask people to reserve just one.','Order a small batch only if one label gets five confirmed buyers. Keep compliments off the tally.']],
 ['motion',situations[1],
  ['The last light','One amber bakery window fills the frame.','Pull back as every other light on the street goes dark.','A hand flips the sign to OPEN.'],
  ['A theater curtain','A red striped awning drops like a curtain as the last bus passes.','A burst of steam lifts it from below.','A tray of pastries slides out to the waiting night crew.'],
  ['The first customer','The street is pitch black. A paper bag glides along the pavement.','Follow it backward from a night worker to a shuttered counter.','A hatch flips up, spilling light and flour onto the street.']],
 ['sound',situations[3],
  ['Kitchen liftoff','Start with a close recording of the fridge hum.','Rub a wet finger along the rim of a glass for a climbing whine. Bring it up over the hum.','Cut both as a fork lifts off the counter. Leave a single tine ringing.'],
  ['A pressure valve','Shake rice in a sealed jar for a soft engine rattle.','Pour sparkling water near the mic. Swell the hiss until it covers the rattle.','Mute the hiss on a cupboard slam. Leave the rice spinning.'],
  ['The quiet launch','Start loud. Roll a whisk in a mixing bowl while drumming on a cutting board.','Slow both rhythms until the beats line up.','Drop the roar at liftoff. One grain of rice bounces in the bowl.']],
 ['writing',situations[5],
  ['Two minutes early','I used to set my alarm for two minutes before your call.','You gave me a reason to get up before I had somewhere to go.','Thank you for showing up every morning.'],
  ['The first shift','You took the first shift in my day.','Every morning, while I was looking for work, you clocked in just to listen.','Thank you for making time for me.'],
  ['My turn','Tomorrow morning, let me call you.','You carried me through those long months without a job, one call at a time.','Thank you. I want to hear how you’re doing.']],
 ['general',situations[4],
  ['Check the paper trail','Set the order list and delivery list side by side.','Match order IDs and run labels. Separate duplicate lines and check any protected delivery instructions.','Contact the supplier with only the missing or conflicting rows.'],
  ['A roll call','Read each expected order ID once.','Tick it off for one current delivery. Set repeat answers aside.','Check the unmarked IDs for typos before calling.'],
  ['Start at the dock','Start with the delivery receipts instead of the order sheet.','Trace each receipt back to one order and confirm the destination.','List any unclaimed orders separately from unexpected deliveries.']],
 ['motion','A five-second silent film for a bakery that opens only after midnight. Show the surprise from the street.',
  ['The last light','One rectangle of amber light lies across wet pavement.','A delivery bike cuts the light into moving spokes.','The rider passes. Steam has written OPEN on the glass.'],
  ['A stage curtain','Two strips of red dough hang in a dark window.','A baker pulls them apart like theater curtains.','A single pastry rises into a pool of light. The first customer takes a bow.'],
  ['The street wakes up','Every storefront rolls its shutter down in sequence.','The last shutter stops an inch from the ground. A floury hand catches it.','It flies back up. A line of night workers steps out of the shadows.']],
 ['business','Test a weekend bike repair business with $30. Find a way to get a paying customer before buying tools.',
  ['The squeaky wheel','Offer a $10 brake noise check to riders at the bike rack.','Ask five riders to pick a Saturday slot. Use borrowed equipment for the first job.','Spend only if two riders book and one pays for a completed check.'],
  ['A pit stop','Offer a single quick fix while the rider gets coffee.','Ask one café to host a trial. Offer two ten-minute chain cleanings using borrowed supplies.','Repeat only if both slots sell and the fee covers supplies.'],
  ['Let riders pick','Ask riders to name the one fix they keep putting off.','Quote just the most requested fix you can deliver with tools you can borrow.','Wait for a paid job before spending any of the $30.']],
 ['sound','Design the sound of an empty train station waking up. Use only everyday objects.',
  ['The ticket punch','Click a stapler once in a tiled hallway.','Move farther away with each click until the echo fills the gaps.','Stop clicking. A paper ticket slides under the door.'],
  ['Mechanical heartbeat','Tap a wooden spoon against a closed suitcase in pairs.','Layer a rolling coin between each pair. Shorten the gap like a pulse speeding up.','Cut the taps. A long zipper opens like a train door.'],
  ['Subtract the crowd','Start with keys shaking, shoes tapping and a kettle whistling together.','Silence one layer at a time as a drawer slides shut.','In the quiet, a single alarm buzzes inside a lunchbox. The first shift begins.']],
 ['writing','Write a tiny story about a tailor who finds a letter in a coat that has never been worn.',
  ['The extra stitch','I know my stitches. The last one on the pocket was my mother’s.','I snipped the thread and unfolded a letter addressed to the child I used to be.','She had left room in the sleeves for me to grow.'],
  ['A map in the lining','The letter read like directions. Two inches west from the heart.','My finger followed the seam to a brass key sewn into the hem.','Across the street, the old shop was still locked.'],
  ['Return to sender','The customer brought back the new coat without trying it on.','Inside the pocket was a letter offering me the job of my dreams.','I put on the coat. The interview had already begun.']],
 ['visual','Make a poster for a rooftop cinema. Use only black ink and the color of the paper.',
  ['The missing tooth','Draw a single strip of film with one torn sprocket hole.','Enlarge the tear until its edges form a city skyline.','Set the date in the one window still lit.'],
  ['A seat in the sky','Stack rows of folding chairs like a staircase.','Let the last chair break the roofline into empty paper.','Its rectangular backrest becomes the movie screen.'],
  ['The sky watches','Draw a huge pair of eyes where the screen should be.','Arrange a tiny audience along the bottom edge, facing us.','The city is reflected in each pupil.']],
 ['interface','Design an app that helps neighbors lend each other tools without a long signup form.',
  ['One missing drill','Open on a drill and the next time it is free.','Tap a return time and add a first name to request it.','Show “Request sent” with an option to withdraw before the owner replies.'],
  ['A checkout slip','Show each tool with a library slip and its due date.','Choose the next open date and stamp it with a tap.','Turn the slip over to show the request and a cancel button.'],
  ['Start with the job','Ask “What are you fixing?” before showing any tools.','Pick “Hang a shelf” and request a drill from the suggested kit.','Show who needs to confirm and when to check back.']],
 ['software','Plan a small offline tool to find duplicate photos without deleting anything.',
  ['Exact copies','Drop two copies of a photo with different filenames into a folder.','Group by file size, then compare each candidate byte for byte.','Show one match, keep both paths and leave both files intact.'],
  ['A contact sheet','Choose a folder of pictures, including two near-identical frames.','Lay similar thumbnails side by side for a person to compare.','Keep a near match separate from verified identical copies.'],
  ['Start with the exception','Choose one favorite photo that must stay exactly where it is.','Look only for copies of that photo and list their paths in a read-only report.','Rename a copy and scan again. It should still appear once.']],
 ['general',situations[2],
  ['Start at the table','Spend five minutes clearing the table where everyone will sit.','Give the sink ten minutes. Leave the drawers alone.','Use five minutes to wipe the table and put out water.'],
  ['Follow the guest','Walk from the door to the kitchen with a glass in hand.','Spend 15 minutes clearing only what gets in the way on that route.','Walk it again. Use the remaining time for the first round of drinks.'],
  ['Set the table first','Put out the plates and glasses before you start cleaning.','Clear one place at a time. Stack the dishes in a single tub.','Stop at the 20-minute mark. Leave the rest for after dinner.']],
 ['motion','A five-second animation of a paper airplane finding its way home in the rain.',
  ['One dry crease','A drop runs along a fold of blue paper.','The plane tilts, tracing the drop’s path between two balconies.','It lands in the only dry spot on a child’s windowsill.'],
  ['A migrating flock','Paper planes gather into a V above a bus stop.','The smallest one slips out of formation and glides toward a window.','The V closes behind it as two hands open below.'],
  ['Home comes to meet it','The plane hangs motionless in the rain.','An entire street folds up toward it like a pop-up book.','A bedroom window closes around the plane. It is already on the desk.']],
 ['business','I detail cars alone on weekends. Keep the price the same and help customers avoid losing their car for a day.',
  ['Give the keys back','Offer an exact handback time based on your last three similar jobs.','Quote one car at a time and record the actual finish.','Expand only after two customers book and get their keys on time.'],
  ['A house call','Offer the usual detail at the customer’s home for the same price.','Try one nearby driveway with permission, water, power and a safe work area.','Repeat if the customer books and travel still leaves the usual margin.'],
  ['Let the customer set the finish','Ask when the car has to be back before you offer a slot.','Work backward from that deadline, allowing a buffer. Offer only windows that fit the whole job.','Track confirmed jobs and missed deadlines for one weekend.']]
]
const names=['Detail','Analogy','Reversal']
const methods=['Build from one small detail.','Borrow how something else works.','Flip what people expect.']
const find=text=>starters.find(s=>s[1]===text.trim())
const sample=text=>!!find(text)
const domainFor=(text,plan)=>find(text)?.[0]||plan?.domain||'general'
let bag=[]
function shuffle(current){
 if(!bag.length)bag=starters.slice()
 if(bag.length===1&&bag[0][1]===current)bag=starters.slice()
 const choices=bag.filter(s=>s[1]!==current)
 const pick=choices[Math.floor(Math.random()*choices.length)]
 bag.splice(bag.indexOf(pick),1)
 return pick[1]
}
// Quick outlines for a visitor's own text. Keep the full brief for drafting and copying.
const recipes={
 motion:[
  ['Follow one detail','Open close enough to see a surface move.','Follow that movement in a single shot.','Pull back until the movement makes sense.'],
  ['Borrow a rhythm','Establish a rhythm the viewer can follow silently.','Match the camera move to that rhythm.','Break the pattern on the last frame.'],
  ['Run it backward','Open on the impossible last frame.','Trace the movement back to its source.','End with the smallest gesture that could have caused it.']],
 writing:[
  ['Plant a clue','Name one thing only the narrator would notice.','Let another person misread it.','Use that clue to give the opening line a second meaning.'],
  ['Borrow a structure','Start with a routine the reader recognizes.','Change one step each time the routine repeats.','Finish on the step the reader now expects but never gets.'],
  ['Switch narrators','Give the first line to the least powerful person in the room.','Let their version contradict the obvious explanation.','Give them the final choice.']],
 visual:[
  ['Magnify one mark','Crop in on a texture specific to the subject.','Turn its edges into the main silhouette.','Shrink the image until only that mark reads.'],
  ['Borrow a shape','Find a familiar shape with the same function.','Build the subject inside its outline using empty space.','Hide one clue in the gap between the two images.'],
  ['Reverse the figure','Leave the expected subject blank.','Place the surrounding objects tight against its edges.','Let the viewer discover the missing shape from a distance.']],
 business:[
  ['Find one friction point','Ask a customer where they almost walked away.','Change only that moment for the next five people.','Compare confirmed bookings with the last five.'],
  ['Borrow a service model','Find another service that solves the same delay.','Test its handoff with one customer at the current price.','Measure time saved and whether the customer returns.'],
  ['Put buyers in charge','Ask what a buyer would commit to before making an offer.','Work backward to the smallest version you can deliver.','Count real commitments before you spend.']],
 sound:[
  ['Isolate a texture','Record one short sound from the setting.','Repeat it at a different distance each time.','Cut the original and leave just its echo.'],
  ['Borrow a pulse','Choose a rhythm from an everyday movement.','Recreate it using a different material.','Remove the loudest hit and let the pause carry the beat.'],
  ['Start with the echo','Play a long decay before the source is heard.','Shorten each echo until it becomes a single impact.','End on the unprocessed sound.']],
 interface:[
  ['One decision','Show just the information needed for the first choice.','Make the next action a single tap.','Show what changed and how to undo it.'],
  ['A familiar gesture','Borrow a gesture from a physical version of this task.','Use the gesture to move one real item.','Let the changed position confirm the action.'],
  ['Show the result first','Start with an editable finished example.','Let the visitor replace one piece with their own.','Update the result beside the change.']],
 software:[
  ['One passing case','Write the smallest real input and expected output.','Build just the operation needed to connect them.','Test the normal case and one empty value.'],
  ['Borrow a workflow','Sketch the manual version with one real example.','Automate the most repetitive step.','Compare the output with the manual result.'],
  ['Fail first','Start with an interrupted operation.','Design a retry that preserves the last good result.','Repeat it twice and check for duplicates.']],
 general:[
  ['Choose one moment','Pick one concrete detail you can change today.','Make the smallest version you can try in ten minutes.','Decide what would make you keep it.'],
  ['Borrow a process','Find a familiar activity with the same challenge.','Try one step from that activity here.','Check whether the hard part became easier.'],
  ['Work backward','Describe what success would look like to someone else.','Remove one thing you assumed was necessary.','Try the last essential step first.']]
}
function treatments(text,plan,domain=domainFor(text,plan)){
 const starter=find(text)
 const ready=starter&&starter[0]===domain
 if(plan.scope==='preserve')return []
 const subject=text.trim().replace(/\s+/g,' ')
 const anchor=subject.length>85?subject.slice(0,82).replace(/\s+\S*$/,'')+'…':subject
 return names.map((name,i)=>{
  const [title,...parts]=ready?starter[i+2]:(recipes[domain]||recipes.general)[i]
  const rule=i?plan.directions[i].challenge.split(' Translate the principle')[0]:plan.question
  const hint=ready?methods[i]+' '+parts[0]:i===1?plan.directions[1].basis+' — '+rule:i===2?rule:methods[i]+' '+parts[0]
  const angle=ready?methods[i]+' '+parts.join(' '):[methods[i],rule,parts.join(' ')].join(' ')
  return {name,title,parts,ready:!!ready,angle,hint,anchor}
 })
}
const pair=text=>[...find(text)[2].slice(1),...find(text)[4].slice(1)]
window.fmpIdeas={sample,shuffle,treatments,names,domainFor,situations,pair}


const field=$('brief'),dest=$('directions'),status=$('direction-status')
let turn=0
function clear(){++turn;dest.hidden=true;dest.replaceChildren();status.textContent=''}
field.oninput=clear
const example=field.placeholder
starters.push(['motion',example,...find(situations[1]).slice(2)])
$('story-sample').onclick=()=>{
 if(field.value.trim()&&!sample(field.value)&&field.value!==example&&!confirm('Replace your idea with an example?'))return
 field.value=field.value.trim()?shuffle(field.value):example
 field.dispatchEvent(new Event('input',{bubbles:true}))
 $('brief-form').requestSubmit()
}
function make(tag,cls,text){
 const node=document.createElement(tag)
 node.className=cls;node.textContent=text
 return node
}
function action(label,fn){
 const b=make('button','link',label)
 b.type='button';b.onclick=fn
 return b
}
function copy(text){
 const b=action('Copy',async()=>{
   try{await navigator.clipboard.writeText(text);b.textContent='Copied'}
   catch{
    const box=make('textarea','route-copy',text)
    box.readOnly=true;box.setAttribute('aria-label','Select and copy this text')
    b.replaceWith(box);box.select()
   }
   setTimeout(()=>b.textContent='Copy',1800)
 })
 return b
}
$('brief-form').onsubmit=async e=>{
 e.preventDefault();clear()
 const id=turn,text=field.value.trim()
 if(!text){status.textContent='Add a few words about your idea first.';field.focus();return}
 try{
  const plan=await window.fmpPlan(text)
  if(id!==turn)return
  const ways=treatments(text,plan)
  const canTransfer=text.length<=700
  const edit=(i,label)=>action(label,()=>window.openFmpStudio(text,i,true))
  if(!ways.length){
   status.textContent='Keep the rest intact'
   dest.append(make('p','','Change only what you named. Keep everything else intact. Lock the parts you want to keep before rewriting.'))
   if(canTransfer)dest.append(edit(0,'Open in draft editor →'))
   dest.append(copy(text))
  }else{
   status.textContent=ways[0].ready?'Three versions of your idea':'Choose an approach for your idea'
   const list=make('div','route-list','')
   ways.forEach(({name,title,parts,hint,angle,ready},i)=>{
    const row=make('section','route','')
    row.append(make('span','route-name',name),make('h4','',title))
    if(!ready)row.append(make('p','route-rule',i===0?plan.question:hint))
    row.append(make('p','',parts.join(' ')))
    const foot=make('div','route-actions','')
    if(canTransfer)foot.append(edit(i,ready?'Edit this version →':'Open in editor →'))
    const save=copy(text+'\n\n'+name+' · '+title+'\n'+(ready?parts.join('\n'):angle))
    save.setAttribute('aria-label','Copy '+name+' with your idea')
    foot.append(save);row.append(foot);list.append(row)
   })
   dest.append(list,make('p','route-check',plan.verification))
  }
  if(!canTransfer)dest.append(make('p','route-limit','Copy a direction with your full idea here, or shorten your idea to 700 characters to use the draft editor.'))
  dest.hidden=false
  if(!$('angles').hidden&&e.submitter&&status.getBoundingClientRect().bottom>innerHeight*.68)
    status.scrollIntoView({block:'start'})
 }catch{status.textContent='Open this page over HTTPS to explore an idea, then try again.'}
}
})()
