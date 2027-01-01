"""Trusted structural fixtures. Incoming text is parsed only, never executed."""
import os, re, tempfile
from pathlib import Path
from structural import diagnosis, propose, unique, import_root

samples = {
'empty': 'def no_op(): pass',
'collision': 'scanned_items = None\n',
'array': """from collections.abc import Iterable
def dimensions(values):
    def walk(data):
        if not isinstance(data, Iterable):
            return [data], ()
        buffer = []
        kids, dimensions = zip(*[walk(x) for x in data])
        if len(set(dimensions)) != 1:
            raise ValueError('ragged')
        for y in kids:
            buffer.extend(y)
        return buffer, (len(dimensions),) + dimensions[0]
    return walk(values)
""",
'tag': """def flags(marker,optional):
    key = re.escape(marker)
    if optional:
        value = rf"({key}|{optional})\\b"
    else:
        value = rf"({key})\\b"
    return re.compile(value)
""",
'directory': """def inspect_place(entry):
    if os.path.isdir(entry):
        main = os.path.join(entry, '__init__.py')
    else:
        main = entry
    mode = resolver.is_namespace(info)
    if not mode:
        register(main)
    children(main, all_files=mode)
""",
'root': """def origin(item):
    root = os.path.realpath(os.path.expanduser(item))
    if not os.path.isdir(root):
        root = os.path.dirname(root)
    while True:
        if not os.path.exists(os.path.join(root, '__init__.py')):
            return root
        root = os.path.dirname(root)
def discover(directory):
    return origin(directory)
""",
}

def exercise(name, issue, rows):
    if name not in ('array', 'tag', 'directory'):
        raise KeyError(name)
    source = samples[name]
    if name == 'array':
        old = {}
        exec(source, old)
    files = {'catalog.py' if name == 'array' else 'pack/dispatch.py': source}
    payload = dict(files=files, issue=issue, diagnosis=diagnosis(issue, files), observedFailure=True)
    edits = propose(payload)['edits']
    e = edits[0]
    actual = []
    if name != 'directory':
        fixed = {'re': re} if name == 'tag' else {}
        exec(source.replace(e['before'], e['after'], 1), fixed)
        if name == 'array':
            for mode, value in rows:
                fn = (old if mode == 'original' else fixed)['dimensions']
                try:
                    actual.append(repr(fn(iter(value) if mode == 'iterator' else value)))
                except ValueError:
                    actual.append(None)
        elif name == 'tag':
            for tag, option, texts in rows:
                rx = fixed['flags'](tag, option)
                actual.append([bool(rx.match(t)) for t in texts])
    return dict(payload=payload, edits=edits, actual=actual)

def paths():
    src = samples['root']
    fn, e = import_root(src, 'discover', 'directory', 'm.py')
    ns = {'os': os}
    exec(src.replace(e['before'], e['after']), ns)
    get = ns['discover']
    with tempfile.TemporaryDirectory() as tmp:
        parent = Path(tmp).resolve()
        folder = parent/'sound'
        folder.mkdir()
        roots = [get(folder)]
        module = folder/'sound.py'
        module.touch()
        roots.extend([get(folder), get(module)])
        (folder/'__init__.py').touch()
        roots.append(get(folder))
    return dict(fn=fn, source=src, parent=str(parent), folder=str(folder), roots=roots)

bindings = dict(exercise=exercise, paths=paths, sample=samples.__getitem__, diagnosis=diagnosis,
                propose=propose, unique=lambda *args: unique(*args)[:3], import_root=import_root)
