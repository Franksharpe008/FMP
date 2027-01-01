import {contracts} from './contracts.mjs'
import * as shop from '../skills/fmp/scripts/shop.mjs'
contracts(1,shop,{cli:['shop'],check:['shop','--verify'],revise:['shop','--revise'],recheck:['shop','--verify-revision'],review:['shop','--review'],checkReview:['shop','--verify-review']})
