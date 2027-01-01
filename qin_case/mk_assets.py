"""Generate ``src/qin-assets.ts`` from the asset files in ``../qin_desk/public/assets``.

Works both standalone (from any working directory) and when executed via
``builder.py``'s ``exec(file.read(), globals())``.
"""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import re
import sys
from typing import Dict, List, Optional, Sequence

_IGNORED_FILENAMES = {"thumbs.db", "desktop.ini"}
_TEMP_SUFFIXES = (".tmp", ".bak", ".swp", "~")
_TOKEN_SPLIT_RE = re.compile(r"[^A-Za-z0-9]+")


def _is_valid_asset_file(path: Path) -> bool:
    name = path.name
    if not path.is_file():
        return False
    if name.startswith("."):
        return False
    lower = name.lower()
    if lower in _IGNORED_FILENAMES:
        return False
    if lower.endswith(_TEMP_SUFFIXES) or ".tmp." in lower:
        return False
    return True


def _to_enum_key(file_name: str) -> str:
    stem = os.path.splitext(file_name)[0]
    parts = [part for part in _TOKEN_SPLIT_RE.split(stem) if part]
    if not parts:
        raise ValueError(f"Cannot derive a TypeScript enum key from filename '{file_name}'")
    key = "".join(part.capitalize() for part in parts)
    if key[0].isdigit():
        key = "_" + key
    return key


def generate_qin_assets(
    assets_dir: os.PathLike[str] | str,
    output_file: os.PathLike[str] | str,
    check: bool = False,
) -> bool:
    """Generate ``QinAsset`` enum file. Returns ``True`` if output is up to date or written."""
    assets_path = Path(assets_dir).resolve()
    out_path = Path(output_file).resolve()

    if not assets_path.is_dir():
        raise FileNotFoundError(f"Assets directory does not exist: {assets_path}")

    file_names = sorted(
        entry.name for entry in assets_path.iterdir() if _is_valid_asset_file(entry)
    )
    if not file_names:
        raise ValueError(f"No valid asset files found in {assets_path}")

    seen_keys: Dict[str, str] = {}
    enum_members: List[str] = []
    for file_name in file_names:
        file_path = assets_path / file_name
        if file_path.stat().st_size == 0:
            raise ValueError(f"Empty (0-byte) asset file detected: {file_path}")
        enum_key = _to_enum_key(file_name)
        previous = seen_keys.get(enum_key)
        if previous is not None:
            raise ValueError(
                f"QinAsset enum key collision '{enum_key}' for '{previous}' and '{file_name}'"
            )
        seen_keys[enum_key] = file_name
        enum_members.append(f'    {enum_key} = "{file_name}",')

    ts_content = f"""/** Asset filenames exposed as typed desk resources. */
export enum QinAsset {{
{chr(10).join(enum_members)}
}}

/** Converts a QinAsset enum value to its public desk asset URL. */
export function getUrlOfAsset(asset: QinAsset): string {{
    return "/pub/qin_desk/assets/" + asset;
}}

/** Extracts a QinAsset value from a public desk asset URL. */
export function getAssetOfUrl(url: string): QinAsset {{
    const asset = url.substring(url.lastIndexOf("/") + 1);
    return asset as QinAsset;
}}
"""

    if out_path.is_file():
        existing = out_path.read_text(encoding="utf-8")
        if existing == ts_content:
            return True
    if check:
        return False

    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.parent / f".{out_path.name}.tmp.{os.getpid()}"
    try:
        with open(tmp_path, "w", encoding="utf-8", newline="\n") as fp:
            fp.write(ts_content)
        os.replace(tmp_path, out_path)
    finally:
        if tmp_path.exists():
            try:
                tmp_path.unlink()
            except OSError:
                pass
    return True


def _main(argv: Optional[Sequence[str]] = None) -> int:
    base_dir = Path(globals().get("__file__", ".")).resolve().parent
    parser = argparse.ArgumentParser(
        description="Generate src/qin-assets.ts from qin_desk/public/assets."
    )
    parser.add_argument(
        "--assets-dir",
        default=str(base_dir.parent / "qin_desk" / "public" / "assets"),
        help="Path to the assets directory (default: ../qin_desk/public/assets).",
    )
    parser.add_argument(
        "--output",
        default=str(base_dir / "src" / "qin-assets.ts"),
        help="Output TypeScript file path (default: src/qin-assets.ts).",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate and verify output is up to date without writing.",
    )
    args = parser.parse_args(argv)
    try:
        ok = generate_qin_assets(args.assets_dir, args.output, check=args.check)
    except (FileNotFoundError, ValueError, OSError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    if not ok:
        print(f"Out of date: {args.output}", file=sys.stderr)
        return 1
    return 0


_CURRENT_FILE_NAME = Path(globals().get("__file__", "")).name
if __name__ == "__main__" and _CURRENT_FILE_NAME == "mk_assets.py":
    sys.exit(_main())
elif __name__ in ("__main__", "builder"):
    _BASE_DIR = Path(globals().get("__file__", ".")).resolve().parent
    generate_qin_assets(
        _BASE_DIR.parent / "qin_desk" / "public" / "assets",
        _BASE_DIR / "src" / "qin-assets.ts",
    )
