"""Repeat a paired GreenLight Forge export in a temporary workspace."""
from pathlib import Path
import sys

def main():
    if __package__:
        from .race import exports
    else:
        sys.path.insert(0,str(Path(__file__).resolve().parent))
        try:
            from race import exports
        finally:
            sys.path.pop(0)
    exports(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(),7,22,640,3,True)

if __name__=='__main__':
    main()
