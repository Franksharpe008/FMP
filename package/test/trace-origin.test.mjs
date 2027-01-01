import {repairs,roleCases} from './repair-api.mjs'
repairs(41)
const view='def view(): return 1\n'
roleCases(50,{
 files:{'a.py':view,'b.py':view,'c.py':view,'total.py':'def cost(n):\n    return n + 1\n'},
 script:'standin.py',
 baseline:'from total import cost;assert cost(1)==2',
 target:'from total import cost;assert cost(5)==10,"price-incorrect"'
})
