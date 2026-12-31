"""Read named examples from Python syntax trees only. Never import project code."""
import ast,json,sys,textwrap
def extract(data):
    parsed={}
    examples=[]
    for request in data['names']:
        file=request['file']
        src=data['files'][file]['source']
        if file not in parsed:
            parsed[file]=ast.parse(src)
        node=parsed[file]
        names=request['symbols']
        for i,name in enumerate(names):
            match=[n for n in node.body if getattr(n,'name',None)==name]
            if len(match)!=1:
                raise ValueError()
            node=match[0]
            expected=(ast.FunctionDef,ast.AsyncFunctionDef) if i==len(names)-1 else ast.ClassDef
            if not isinstance(node,expected):
                raise ValueError()
        start=min([node.lineno]+[d.lineno for d in node.decorator_list])
        example=textwrap.dedent('\n'.join(src.split('\n')[start-1:node.end_lineno]))
        if not example or len(example)>8192:
            raise ValueError()
        examples.append(example)
    return examples
if __name__=='__main__':
    try:
        sys.stdout.write(json.dumps(extract(json.load(sys.stdin))))
    except Exception:
        sys.exit(2)
