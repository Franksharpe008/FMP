import {createRates} from '../../skills/fmp/scripts/rates.mjs'
const review=createRates()
const terms={rows:[['001','East',700],['002','East',700],['003','West',700]],region:'East',old:700,new:800,protected:['002']}
const initial=review({revision:null,open:[{id:'invoice',terms,proposal:[800,800,700]}],final:false})
console.log('First checked prices',initial.results[0].prices)
const final=review({revision:initial.revision,patch:[{id:'invoice',protected:['001'],proposal:[700,800,700]}],final:true})
console.log('Final prices after the exception changed',final.results[0].prices)
