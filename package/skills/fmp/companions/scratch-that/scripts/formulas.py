"""A deliberately small Excel subset. No eval, macros, external links or Excel process."""

import re
from operator import add, sub, mul, truediv
from decimal import ROUND_HALF_UP, Decimal

CELL = re.compile(r"[A-Z]{1,3}[1-9][0-9]{0,6}")
TOKEN = re.compile(
    r"\$?[A-Z]{1,3}\$?[1-9][0-9]{0,6}|[0-9]+(?:\.[0-9]+)?|ROUND|SUM|[(),:+*/-]|(\S)"
)

# Blood companion-formula and sheet-functions define precedence and arguments.
BINDING = {"+":1,"-":1,"*":2,"/":2}
CALLS = {"(":[["expression",")"]],"SUM":[["literal",":"],["literal",")"]],"ROUND":[["expression",","],["literal",")"]]}
BINARY = {"+": add, "-": sub, "*": mul, "/": truediv}


class Unknown(ValueError):
    """There isn't enough trustworthy evidence for a verdict."""


def numeric(value):
    if type(value) not in (Decimal, int, float):
        raise Unknown("expected a numeric spreadsheet cell")
    n = Decimal(str(value))
    if not n.is_finite() or len(n.as_tuple().digits) > 15 or abs(n.adjusted()) > 100:
        raise Unknown("unsupported spreadsheet precision")
    return n


class Formula:
    def __init__(self, formula, read):
        self.read = read
        self.tokens = []
        source = formula[1:].upper().strip()
        if not source or len(source) > 512:
            raise Unknown("empty or oversized formula")
        for m in TOKEN.finditer(source):
            if m[1]:
                raise Unknown("unsupported Excel expression")
            self.tokens.append(m[0].replace("$", ""))
        self.i = 0

    def peek(self):
        return self.tokens[self.i] if self.i < len(self.tokens) else None

    def take(self, token=None):
        result = self.peek()
        if result is None or (token is not None and token != result):
            raise Unknown("unsupported formula structure")
        self.i += 1
        return result

    def atom(self):
        item = self.take()
        if item in ("+", "-"):
            return self.atom() * (-1 if item == "-" else 1)
        if item in CALLS:
            if item == "SUM":
                from openpyxl.utils import rows_from_range, range_boundaries
            if item != "(":
                self.take("(")
            args = []
            for kind, delimiter in CALLS[item]:
                args.append(self.expr() if kind == "expression" else self.take())
                self.take(delimiter)
            if item == "(":
                return args[0]
            if item == "ROUND":
                n, places = args
                if not places.isdigit() or int(places) > 10:
                    raise Unknown("unsupported rounding precision")
                return n.quantize(Decimal(1).scaleb(-int(places)), rounding=ROUND_HALF_UP)
            start, stop = args
            if not (CELL.fullmatch(start) and CELL.fullmatch(stop)):
                raise Unknown("SUM needs a rectangular range")
            span = start + ":" + stop
            x, y, x2, y2 = range_boundaries(span)
            if x > x2 or y > y2 or (x2 - x + 1) * (y2 - y + 1) > 1000:
                raise Unknown("unsupported SUM range")
            return sum(self.read(key) for row in rows_from_range(span) for key in row)
        if CELL.fullmatch(item):
            return self.read(item)
        if item[0].isdigit():
            return numeric(Decimal(item))
        raise Unknown("unsupported Excel operand")

    def expr(self, level=0):
        n = self.atom()
        while (power := BINDING.get(self.peek(), 0)) > level:
            n = BINARY[self.take()](n, self.expr(power))
        return n

    def result(self):
        n = self.expr()
        if self.peek() is not None or not n.is_finite():
            raise Unknown("unsupported formula")
        return n


def calculate(sheet, cached, addr):
    """Recompute numeric dependencies and surface contradictory stored results."""
    from openpyxl.utils import coordinate_to_tuple

    memo = {}
    active = set()
    conflicts = []

    def read(key):
        if key in memo:
            return memo[key]
        if key in active or len(active) >= 40 or len(memo) >= 3000:
            raise Unknown("cyclic or oversized dependency chain")
        if not CELL.fullmatch(key):
            raise Unknown("unsupported cell reference")
        row, col = coordinate_to_tuple(key)
        if col > 16384 or row > 1048576:
            raise Unknown("cell outside Excel grid")
        active.add(key)
        cell = sheet[key]
        if cell.data_type == "f":
            if not isinstance(cell.value, str):
                raise Unknown("unsupported array formula")
            n = Formula(cell.value, read).result()
            saved = cached[key].value
            if saved is not None and numeric(saved) != n:
                conflicts.append(f"{key} stored {saved}, recomputed {n}")
        else:
            n = numeric(cell.value)
        active.remove(key)
        memo[key] = n
        return n

    result = read(addr)
    return result, conflicts
