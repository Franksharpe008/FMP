import {roleCases} from './repair-api.mjs'
roleCases(49,{
 files:{'price.py':'class Price:\n    def quote(self, n):\n        return n + 1\n'},
 script:'role.py',
 baseline:'from price import Price; assert Price().quote(1)==2',
 target:"from price import Price; assert Price().quote(5)==10, 'wrong-price'"
})
