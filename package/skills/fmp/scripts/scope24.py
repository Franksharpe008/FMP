"""FMP scope, exact replacements and source context. No source execution."""
from pathlib import Path
import ast, json, re, hashlib
def ticket(files):
 if not files or len(files)>5000:raise ValueError('empty or excessive source set')
 entries=[]
 for name,text in sorted(files.items()):
  if not re.fullmatch(r'[a-zA-Z0-9_][a-zA-Z0-9_./-]*\.py',name)or '..'in Path(name).parts or '//'in name or '/./'in name or not isinstance(text,str):raise ValueError('invalid source')
  if text.strip():entries.append((name,hashlib.sha256(text.encode()).hexdigest()))
 if not entries:raise ValueError('no files')
 return dict(snapshot=hashlib.sha256(json.dumps(entries,separators=(',',':')).encode()).hexdigest(),files=[p for p,h in entries],permission=False)
def select(files,prior,ids):
 if prior!=ticket(files)or prior.get('permission')is not False:raise ValueError('Stale file list or changed source')
 if type(ids)is not list or not 1<=len(ids)<=3 or not all(type(i)is int and 1<=i<=len(prior['files'])for i in ids)or len(set(ids))!=len(ids):raise ValueError('Invalid selection')
 return [prior['files'][i-1]for i in ids]
def qualify(src,old,new,owner):
 if not old or '\0'in old or '\0'in new:raise ValueError('Invalid anchor')
 i=src.find(old)
 if i<0:raise ValueError('Source mismatch')
 if not owner:
  if src.find(old,i+1)>=0:raise ValueError('Missing precise owner')
  return old,new
 lines=src.splitlines(keepends=True)
 owners=[]
 def visit(v,path):
  if isinstance(v,(ast.ClassDef,ast.FunctionDef,ast.AsyncFunctionDef)):
   path=path+[v.name]
   if '.'.join(path)==owner:
    first=min([v.lineno]+[d.lineno for d in v.decorator_list])-1
    owners.append((sum(map(len,lines[:first])),sum(map(len,lines[:v.end_lineno]))))
  for child in ast.iter_child_nodes(v):visit(child,path)
 visit(ast.parse(src),[])
 if len(owners)!=1:raise ValueError('Missing or duplicate owner')
 a,b=owners[0]
 pos=src.find(old,a,b)
 if pos<0 or src.find(old,pos+1,b)>=0:raise ValueError('Owner conflict')
 end=pos+len(old)
 for distance in (0,48,180,768,3000,12000,24000):
  left=src[max(0,pos-distance):pos];right=src[end:end+distance]
  key=left+old+right
  if src.find(key)==src.rfind(key) and len(key.encode())<=65536 and len((left+new+right).encode())<=65536:
   return key,left+new+right
 raise ValueError('No unique bounded context')
def prepare(proposal,original):
 files=original.copy();edits=[]
 for op in proposal['edits']:
  k=op['file']
  if k not in files:raise ValueError('Unassigned file')
  a,b=qualify(files[k],op['before'],op['after'],op['owner'])
  files[k]=files[k].replace(a,b,1)
  edits.append(dict(file=k,before=a,after=b))
 return dict(proposal,edits=edits)
def resolve(source,owner):
 if not owner or '.' in owner:return owner
 names=[]
 def visit(node,scope):
  if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)):
   scope=scope+[node.name]
   if owner==node.name:names.append('.'.join(scope))
  for child in ast.iter_child_nodes(node):visit(child,scope)
 visit(ast.parse(source),[])
 if len(names)!=1:raise ValueError('Ambiguous or missing owner')
 return names[0]
def normalize(proposal,original):
 edits=[]
 for change in proposal['edits']:
  if change['file']not in original:raise ValueError('Out of scope')
  edits.append(dict(change,owner=resolve(original[change['file']],change['owner'])))
 return dict(proposal,edits=edits)
def apply(proposal,original):return prepare(normalize(proposal,original),original)
stop=set('the is for will out get set from input code changes that with this given where all not only bug type none false python true behavior result exception and error print example new expected github current class def return file what when has have line import should using but self see can seems use does was repr one are function used change would just now want'.split())
token=re.compile(r'[A-Za-z_]\w{2,55}')
def terms(s):return {v.lower()for v in token.findall(s)}-stop
def digest(v):return hashlib.sha256(json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def numbered(text,query,symbols,cap):
 lines=text.splitlines()
 if len(text)<cap:chosen=set(range(len(lines)))
 else:
  key=set(symbols)
  words=terms(query.splitlines()[0]);other=terms(query[:2500])
  scores=[]
  for i,line in enumerate(lines):
   t=terms(line);ids=set(token.findall(line))
   score=12*len(ids&key)+5*len(t&words)+len(t&other)
   if re.match(r'\s*(?:def|class) ',line):score*=3
   if score:scores.append((-score,i))
  chosen=set(range(min(60,len(lines))))
  chars=sum(len(lines[i])+6 for i in chosen)
  for _,i in sorted(scores):
   if chars>=cap:break
   region=set(range(max(i-24,0),min(i+60,len(lines))))-chosen
   chars+=sum(len(lines[a])+6 for a in region);chosen|=region
 return '\n'.join(('...\n' if i and i-1 not in chosen else '')+str(i+1)+'|'+lines[i]for i in sorted(chosen))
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
def focus(source,query,names,cap):
 if len(source)<=cap:return source
 try:tree=ast.parse(source)
 except (SyntaxError,ValueError,RecursionError):return source[:cap]
 lines=source.splitlines(keepends=True)
 identifiers=set(n.split('.')[-1] for n in names)
 title=terms(query.splitlines()[0])
 tokens=terms(query[:4000])
 units=[]
 owners=sorted((c for c in ast.walk(tree) if isinstance(c,ast.ClassDef)),key=lambda c:-c.lineno)
 for node in ast.walk(tree):
  if not isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)):continue
  start=min([node.lineno]+[d.lineno for d in node.decorator_list])-1
  end=node.end_lineno
  if isinstance(node,ast.ClassDef):end=min(end,start+16)
  if end-start>700:end=start+700
  owner=node.name
  # Prefer the named class's implementation over other classes' identically named methods.
  qual=next((parent.name for parent in owners if parent.lineno < node.lineno <= parent.end_lineno),None)
  frag=''.join(lines[start:end])
  names_seen=set(token.findall(frag))
  name_terms=terms(owner.replace('_',' '))|{owner.lower()}
  score=(180*(owner in identifiers)+36*len(title&name_terms)+18*len(name_terms&tokens)+12*len(identifiers&names_seen)+len(tokens&terms(frag)))
  if qual and (qual in identifiers or qual.lower() in tokens):
   if owner in identifiers or owner in query or any(t in owner for t in tokens if '_' in t):
    score+=1600
  if owner in identifiers and not isinstance(node,ast.ClassDef):
   score+=900
  if owner.startswith(('_print_', '_visit_', '_render_', '_format_')):
   # Break up compound identifiers such as MatrixElement.
   chunks=set(re.findall('[A-Z][a-z0-9]+',owner))
   if chunks and all(word.lower() in tokens for word in chunks):score+=600
  if score:units.append((-score,start,end))
 chosen=set(range(min(len(lines),55)))
 used=sum(len(lines[i])for i in chosen)
 for _,a,b in sorted(units):
  block=set(range(a,b))-chosen
  extra=sum(len(lines[i])for i in block)
  if extra+used<=cap:chosen|=block;used+=extra
 if used<cap//3:
  return re.sub(r'(?m)^\d+\|','',numbered(source,query,sorted(identifiers),cap))
 return ''.join(('\n[omitted unrelated region]\n'if i and i-1 not in chosen else '')+lines[i]for i in sorted(chosen))
