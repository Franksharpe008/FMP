import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../skills/fmp/scripts/', import.meta.url))
function check(snippet) {
 assert.equal(execFileSync('python3',['-B','-c','from owner_graph import inspect,prioritize\n'+snippet+'\nprint(1)'],{cwd,encoding:'utf8'}).trim(),'1')
}
test('links an inherited dispatch method in an approved file',()=>check(`
a={'item.py':'class Item(Asset): pass','html.py':'def _visit_Asset(x): pass'}
assert inspect(a,['item.py'],['Item'],'render HTML')==[('html.py',['_visit_Asset'])]
`))
test('holds ambiguous cross-file destinations',()=>check(`
a={'a.py':'class Item:pass','a/html.py':'def _visit_Item(x): pass','b/html.py':'def _visit_Item(x): pass'}
assert inspect(a,['a.py'],['Item'],'render HTML')==[]
`))
test('never expands beyond the three-file cap',()=>check(`
a={'a.py':'class Item:pass','b.py':'','c.py':'','html.py':'def _visit_Item(x): pass'}
assert inspect(a,['a.py','b.py','c.py'],['Item'],'render HTML')==[]
`))
test('keeps dynamically built method names in context',()=>check(`
assert '_render_Invoice' in prioritize('def _render_Invoice(self,x): pass', ['Invoice'], 'print')
`))
