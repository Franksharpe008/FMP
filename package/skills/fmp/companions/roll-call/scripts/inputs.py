"""Read identifiers from local sources without executing document content."""

from __future__ import annotations

import csv
import hashlib
import io
import json
import os
import re
import stat
from dataclasses import dataclass
from itertools import islice
from pathlib import Path
from zipfile import ZipFile

# Blood coverage-inputs. A one-character reader is the CSV delimiter.
TABLE = {"readers":{".txt":"lines",".csv":",",".tsv":"\t",".json":"json",".jsonl":"records",".ndjson":"records",".xlsx":"sheet"},"cells":{"e":[],"f":[],"n":["General","0"]},"columns":["key","revision","status"],"prefixes":"=+-@＝＋－＠","options":{"key":"exact ID column name (default id)","sheet":"XLSX worksheet name","revision":"version column in table (folders use file hashes)"},"sources":[["expected","expected_key","expected_revision","","expected_sheet"],["actual","actual_key","actual_revision","status_key","actual_sheet"]],"validation":[1,4,2,3]}
LIMIT = 100_000
MAX_SIZE = 32 * 1024 * 1024


class Invalid(ValueError):
    pass


@dataclass(slots=True)
class Entry:
    where: str
    key: str = ""
    revision: str = ""
    status: str = ""
    problem: str = ""


INVALID_CHARS = re.compile(
    r"[\x00-\x1f\x7f-\x9f\ud800-\udfff\u202a-\u202e\u2066-\u2069]"
)


def field(value):
    # An integer is safe only when its representation is unambiguous.
    if type(value) is int and abs(value) <= 2**53 - 1:
        return str(value)
    if not isinstance(value, str) or not (trimmed := value.strip()):
        raise Invalid("blank, non-text or unsafe identifier")
    if value != trimmed or len(value) > 1024 or INVALID_CHARS.search(value):
        raise Invalid("surrounding whitespace, hidden controls or over 1024 characters")
    return value


def stamp(s):
    return s.st_dev, s.st_ino, s.st_size, s.st_mtime_ns, s.st_ctime_ns


def fingerprint(path, digest):
    before = path.lstat()
    if not stat.S_ISREG(before.st_mode):
        raise Invalid("link or special file")
    with path.open("rb") as f:
        if stamp(os.fstat(f.fileno())) != stamp(before):
            raise Invalid("file changed while opening")
        if digest:
            h = hashlib.sha256()
            for block in iter(lambda: f.read(1024 * 1024), b""):
                h.update(block)
        else:
            f.read(1)
    if stamp(path.lstat()) != stamp(before):
        raise Invalid("file changed during check")
    return h.hexdigest() if digest else ""


def directory(root, digest):
    def denied(error):
        raise Invalid("cannot list a subfolder") from error

    for base, folders, files in os.walk(root, onerror=denied, followlinks=False):
        folders.sort()
        for name in list(folders):
            if (Path(base) / name).is_symlink():
                folders.remove(name)
                files.append(name)
        for name in sorted(files):
            path = Path(base) / name
            relative = path.relative_to(root).as_posix()
            entry = Entry(relative)
            try:
                entry.key = field(relative)
                entry.revision = fingerprint(path, digest)
            except (Invalid, OSError) as err:
                entry.problem = (
                    str(err) if isinstance(err, Invalid) else "cannot read file"
                )
            yield entry


def unique_fields(pairs):
    obj = {}
    for k, value in pairs:
        if k in obj:
            raise Invalid("duplicate object key")
        obj[k] = value
    return obj


def reject_constant(_):
    raise Invalid("invalid JSON constant")


def json_rows(text, suffix):
    def decode(s):
        return json.loads(
            s, object_pairs_hook=unique_fields, parse_constant=reject_constant
        )

    if TABLE["readers"].get(suffix) == "json":
        items = decode(text)
        if not isinstance(items, list):
            raise Invalid("JSON must contain an array of records")
        for i, obj in enumerate(items, 1):
            yield f"record {i}", obj
    else:
        for i, line in enumerate(text.split("\n"), 1):
            if line.strip():
                yield f"line {i}", decode(line)


def tabular(rows, columns):
    header = next(rows, None)
    if header is None:
        raise Invalid("missing header row")
    header = [field(c) for c in header]
    if len(set(header)) != len(header):
        raise Invalid("duplicate column header")
    if not set(columns).issubset(header):
        raise Invalid("choose an existing column. Headers are " + repr(header[:15]))
    slot = header.index(columns[0]) if len(columns) == 1 else None
    for i, row in enumerate(rows, 2):
        if not row or all(v is None for v in row):
            continue
        if len(row) != len(header):
            raise Invalid(f"row {i} has a different width from the header")
        record = {columns[0]: row[slot]} if slot is not None else dict(zip(header, row))
        yield f"row {i}", record


def sheet_rows(tab):
    width = None
    for row in tab.iter_rows():
        if len(row) > 2048:
            raise Invalid("worksheet too wide")
        values = []
        for cell in row:
            allowed = TABLE["cells"].get(cell.data_type)
            safe = allowed is None or (allowed and cell.number_format in allowed)
            values.append(cell.value if safe else False)
        if all(v is None for v in values):
            yield []
            continue
        # Trailing empty cells may be absent from the worksheet XML.
        if width is None:
            width = len(values)
        yield values + [None] * (width - len(values))


def excel_rows(data, sheet, columns):
    try:
        import openpyxl
        from openpyxl.xml import DEFUSEDXML
    except ImportError:
        raise Invalid(
            "XLSX needs the optional requirements.txt packages or a CSV export"
        ) from None
    if not DEFUSEDXML:
        raise Invalid("enable defusedxml for XLSX")
    try:
        with ZipFile(io.BytesIO(data)) as z:
            if (
                len(z.infolist()) > 4000
                or sum(f.file_size for f in z.infolist()) > 64 * 1024**2
            ):
                raise Invalid("workbook exceeds the inspection limit")
        book = openpyxl.load_workbook(
            io.BytesIO(data), read_only=True, data_only=False, keep_links=False
        )
        try:
            if sheet is None and len(book.worksheets) != 1:
                raise Invalid(
                    "choose a worksheet. Available sheets are "
                    + repr(book.sheetnames[:15])
                )
            if sheet is not None and sheet not in book.sheetnames:
                raise Invalid("worksheet not found")
            tab = book[sheet] if sheet is not None else book.worksheets[0]
            tab.reset_dimensions()

            yield from tabular(sheet_rows(tab), columns)
        finally:
            book.close()
    except Invalid:
        raise
    except Exception as e:  # noqa: BLE001 - convert workbook reader errors into incomplete checks
        raise Invalid(f"cannot read workbook ({type(e).__name__})") from None


def load(path, key=None, rev=None, status=None, sheet=None, digest=False):
    if path.is_symlink():
        raise Invalid("choose a real path, not a symbolic link")
    if path.is_dir():
        if key or rev or status or sheet:
            raise Invalid("folders use relative paths, without column or sheet options")
        return bounded(directory(path, digest))
    if not path.is_file():
        raise Invalid("source missing or unreadable")
    before = path.stat()
    if before.st_size > MAX_SIZE:
        raise Invalid("table exceeds 32 MiB")
    ext = path.suffix.lower()
    if sheet and TABLE["readers"].get(ext) != "sheet":
        raise Invalid("worksheet options require XLSX")
    data = path.read_bytes()
    if stamp(path.stat()) != stamp(before):
        raise Invalid("table changed while reading")
    return bounded(records(data, ext, key, rev, status, sheet))


def records(data, ext, key, rev, status, sheet):
    reader = TABLE["readers"].get(ext)
    if not reader:
        raise Invalid("use a folder, TXT, CSV, TSV, JSON, JSONL or XLSX")
    if reader == "lines":
        if key or rev or status:
            raise Invalid("text lists take one ID per line without column options")
        rev = status = None
    selectors = [(field(name), attr) for name, attr in
                 zip((key or "id", rev, status), TABLE["columns"], strict=True)
                 if name is not None]
    columns = [name for name, _ in selectors]
    if len(columns) != len(set(columns)):
        raise Invalid("choose distinct ID, revision and status columns")
    if reader == "sheet":
        rows = excel_rows(data, sheet, columns)
    else:
        text = data.decode("utf-8-sig")
        if reader == "lines":
            lines = text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
            rows = ((f"line {i}", {"id": line}) for i, line in enumerate(lines, 1) if line)
        elif len(reader) == 1:
            stream = csv.reader(io.StringIO(text, newline=""), delimiter=reader, strict=True)
            rows = tabular(stream, columns)
        else:
            rows = json_rows(text, ext)
    for where, row in rows:
        entry = Entry(where)
        if not isinstance(row, dict):
            entry.problem = "expected a record object"
        else:
            for name, attr in selectors:
                try:
                    setattr(entry, attr, field(row.get(name)))
                except Invalid as err:
                    entry.problem = str(err) if reader == "lines" else f"{attr} unavailable ({err})"
                    break
        yield entry


def bounded(items):
    result = list(islice(items, LIMIT + 1))
    if len(result) > LIMIT:
        raise Invalid("over 100,000 items in one input")
    return result
