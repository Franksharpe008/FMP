// Shared by the studio and its worker. This is a wording check, never a claim about meaning.
;(()=>{
 const norm=s=>s.normalize('NFC').toLowerCase().replace(/\s+/gu,' ').trim()
 const word=c=>/[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}]/u.test(c)
 self.hasFmpDetail=(part,phrase)=>{
   const text=norm(part),key=norm(phrase)
   if(!key)return false
   for(let i=text.indexOf(key);i>=0;i=text.indexOf(key,i+1)){
     if(word(key[0])&&word(text[i-1]||''))continue
     if(word(key.at(-1))&&word(text[i+key.length]||''))continue
     return true
   }
   return false
 }
})()
