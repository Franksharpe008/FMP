"""Test-only bindings to public repair functions, with explicit rejection semantics."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'skills/fmp/scripts'))
from trace_origin import locate, reserve, include, route
from owner_graph import inspect, prioritize, support, imported_owners
from appeal import questions, grade, schema, source_context, checked_examples
from feedback import classify
from scope24 import focus

operations = {f.__name__: f for f in (
    locate, reserve, include, route, inspect, prioritize, support, imported_owners,
    questions, grade, schema, source_context, checked_examples, classify, focus
)}
(op, args), = json.load(sys.stdin).items()
if op not in operations:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from structural_examples import bindings
    operations.update(bindings)
call = operations[op]
try:
    result = {'value': call(*args)}
except ValueError:
    result = {'rejected': True}
if call is reserve:
    result['after'] = args[1]
json.dump(result, sys.stdout)
