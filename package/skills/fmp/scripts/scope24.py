"""FMP scope, exact replacements and source context. No source execution."""
import ast, json, re, hashlib
from feedback import policy
FUNCTIONS=(ast.FunctionDef,ast.AsyncFunctionDef)
OWNERS=FUNCTIONS+(ast.ClassDef,)
def members(source,kinds=OWNERS):
 tree=ast.parse(source) if isinstance(source,str) else source
 return (node for node in ast.walk(tree) if isinstance(node,kinds))
def start(node):
 return min([node.lineno]+[d.lineno for d in node.decorator_list])-1
def sha(data):return hashlib.sha256(data).hexdigest()
def pack(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))
def digest(v):return sha(pack(v).encode())
def ticket(files,node=None):
 if not files or len(files)>5000:raise ValueError('empty or excessive source set')
 if not all(isinstance(t,str) and isinstance(p,str) and p.isascii() for p,t in files.items()):raise ValueError('invalid source')
 rows=[(p,sha(t.encode()) if t.strip() else '') for p,t in sorted(files.items())]
 if sum(len(p) for p,_ in rows)>2400000:
  # Some filesystems allow a full inventory larger than a single worker message.
  entries=[]
  for i in range(0,len(rows),64):
   page=rows[i:i+64]
   entries.extend(page[j] for j in policy('repair-page',page,node))
  if not entries:raise ValueError('no files')
  return dict(snapshot=digest(entries),files=[p for p,_ in entries],permission=False)
 t=policy('repair-ticket',rows,node)
 return dict(snapshot=t['snapshot'],files=[rows[i][0] for i in t['slots']],permission=t['permission'])
def select(files,prior,ids):
 if prior!=ticket(files)or prior.get('permission')is not False:raise ValueError('Stale file list or changed source')
 paths=prior['files']
 slots=[i if type(i)is int and i.bit_length()<64 else 0 for i in ids] if type(ids)is list and len(ids)<=3 else []
 return [paths[i] for i in policy('repair-choice',dict(count=len(paths),ids=slots))]
def definitions(source):
 def visit(v,path):
  if isinstance(v,OWNERS):
   path=path+[v.name]
   yield '.'.join(path),v
  for child in ast.iter_child_nodes(v):yield from visit(child,path)
 yield from visit(ast.parse(source),[])
def qualify(src,old,new,owner):
 ranges=[]
 if owner and old and old in src and '\0' not in old+new:
  ranges=[dict(start=start(v),stop=v.end_lineno) for name,v in definitions(src) if name==owner]
 return tuple(policy('repair-owner-lines',dict(source=src,before=old,after=new,named=bool(owner),owners=ranges)))
def replacements(proposal,original,owners=None):
 files=original.copy();edits=[]
 for i,op in enumerate(proposal['edits']):
  k=op['file']
  if k not in files:raise ValueError('Unassigned file')
  a,b=qualify(files[k],op['before'],op['after'],owners[i] if owners is not None else op['owner'])
  if files[k].count(a)!=1:raise ValueError('Unclear owner')
  files[k]=files[k].replace(a,b,1)
  edits.append(dict(file=k,before=a,after=b))
 return dict(proposal,edits=edits),files
def prepare(proposal,original):return replacements(proposal,original)[0]
def edit_plan(proposal,original):
 hold=proposal.get('decision')=='hold'
 edits=proposal.get('edits')
 count=0 if hold else len(proposal['edits'])
 requests=[];owners={}
 if 1<=count<=20:
  for change in edits:
   file,owner=change['file'],change['owner']
   requests.append(dict(file=file,owner=owner))
   if file in original and owner and '.' not in owner and file not in owners:
    owners[file]=[name for name,_ in definitions(original[file])]
 return policy('repair-intent',dict(hold=hold,empty=edits==[],count=count,context=proposal.get('missing_context'),
  missing='missing_context' not in proposal,files=list(original),requests=requests,owners=owners))
def normalize(proposal,original):
 plan=edit_plan(proposal,original)
 return dict(proposal,edits=[dict(op,owner=k) for op,k in zip(proposal['edits'],plan['owners'],strict=True)])
def apply(proposal,original):return prepare(normalize(proposal,original),original)
token=re.compile(r'[A-Za-z_]\w{2,55}')
def words(s):return [v.lower() for v in token.findall(s)]
def terms(s):return set(words(s))

def related(corpus,files,symbols,recipe):
 if not symbols:return ''
 out=[];names=set(symbols);radius=recipe['radius']
 for fname,source in corpus.items():
  if fname in files or not any(k+'(' in source for k in names):continue
  rows=source.splitlines()
  for i,line in enumerate(rows):
   if line.strip().startswith(('#','def ','class '))or not any(k+'(' in line for k in names):continue
   out.append((int('import 'in line),fname,i,'\n'.join(rows[max(i-radius,0):i+radius+1])[:900]));break
 return '\n'.join(f+'\n'+t for _,f,_,t in sorted(out)[:recipe['callers']])
def spans(lines,query,names,cap,units=None):
 title=list(terms(query.splitlines()[0]))
 words=list(terms(query[:4000 if units is not None else 2500]))
 vocab={v:i+len(names) for i,v in enumerate(dict.fromkeys(words+title))}
 keys={v:i for i,v in enumerate(names)}
 hits=[]
 for i,line in enumerate(lines if units!=[] else []):
  ids=set(token.findall(line));lower={v.lower() for v in ids}
  row=[keys[x] for x in ids & keys.keys()]+[vocab[x] for x in lower & vocab.keys()]
  if row:hits.append([i,int(line.lstrip().startswith(('def ','class '))),*row])
 return policy('repair-windows',dict(lengths=list(map(len,lines)),hits=hits,names=names,words=words,
  title=title,query=query,budget=max(0,cap),units=units))
def numbered(text,query,symbols,cap):
 lines=text.splitlines()
 ranges=spans(lines,query,list(set(symbols)),cap) if len(text)>=cap else [[0,len(lines)]]
 return '\n'.join(('...\n' if i==a and a else '')+str(i+1)+'|'+lines[i] for a,b in ranges for i in range(a,b))
def focus(source,query,names,cap):
 if len(source)<=cap:return source
 try:tree=ast.parse(source)
 except (SyntaxError,ValueError,RecursionError):return source[:cap]
 lines=source.splitlines(keepends=True)
 identifiers=list({n.split('.')[-1] for n in names})
 units=[]
 for v in members(tree):
  units.append(dict(line=v.lineno,start=start(v),end=v.end_lineno,isClass=isinstance(v,ast.ClassDef),
   name=v.name,folded=v.name.lower(),labels=list(terms(v.name.replace('_',' ')))))
 ranges=spans(lines,query,identifiers,cap,units)
 if ranges is None:return re.sub(r'(?m)^\d+\|','',numbered(source,query,identifiers,cap))
 return '\n[omitted unrelated region]\n'.join(''.join(lines[a:b]) for a,b in ranges)
