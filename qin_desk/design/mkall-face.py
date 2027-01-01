"""Convert QinDesk ``face-*.svg`` master icons to transparent PNG assets.

Supports Inkscape 1.2–1.4+ (including explicit ``--export-background-opacity=0``
so clean SVG 1.1 files export with a transparent RGBA background), cross-platform
binary discovery (preferring ``inkscape.com`` on Windows), chunked batch export
inside an isolated temp directory with automatic per-file fallback, pre-export
SVG validation, post-export PNG integrity checks, and atomic file installation.
"""

from __future__ import annotations

import argparse
import fnmatch
import os
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from typing import Iterable, List, Optional, Sequence, Tuple
import xml.etree.ElementTree as ET
import zlib

SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_OUTPUT_DIR = SCRIPT_DIR.parent / "public" / "assets"
DEFAULT_DPI = 192
DEFAULT_BATCH_SIZE = 50
DEFAULT_BATCH_TIMEOUT = 120
DEFAULT_SINGLE_TIMEOUT = 30
SVG_PREFIX = "face-"
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
LENGTH_RE = re.compile(r"^\s*([0-9]+(?:\.[0-9]+)?)(?:px)?\s*$", re.IGNORECASE)


def _prefer_windows_console_binary(candidate: Path) -> Path:
    if os.name == "nt" and candidate.suffix.lower() == ".exe":
        sibling = candidate.with_suffix(".com")
        if sibling.is_file():
            return sibling
    return candidate


def _candidate_inkscape_paths(explicit: Optional[str] = None) -> List[Path]:
    candidates: List[Path] = []
    if explicit:
        candidates.append(Path(explicit))
    for env_var in ("INKSCAPE", "INKSCAPE_PATH"):
        env_val = os.environ.get(env_var)
        if env_val:
            candidates.append(Path(env_val))

    if os.name == "nt":
        for name in ("inkscape.com", "inkscape"):
            found = shutil.which(name)
            if found:
                candidates.append(Path(found))
        program_files = os.environ.get("ProgramFiles")
        program_files_x86 = os.environ.get("ProgramFiles(x86)")
        local_app_data = os.environ.get("LOCALAPPDATA")
        for base in (program_files, program_files_x86):
            if base:
                candidates.append(Path(base) / "Inkscape" / "bin" / "inkscape.com")
                candidates.append(Path(base) / "Inkscape" / "bin" / "inkscape.exe")
        if local_app_data:
            candidates.append(
                Path(local_app_data) / "Programs" / "Inkscape" / "bin" / "inkscape.com"
            )
            candidates.append(
                Path(local_app_data) / "Programs" / "Inkscape" / "bin" / "inkscape.exe"
            )
    else:
        found = shutil.which("inkscape")
        if found:
            candidates.append(Path(found))
        for raw in (
            "/Applications/Inkscape.app/Contents/MacOS/inkscape",
            "/usr/bin/inkscape",
            "/usr/local/bin/inkscape",
            "/snap/bin/inkscape",
            "/var/lib/flatpak/exports/bin/org.inkscape.Inkscape",
        ):
            candidates.append(Path(raw))

    unique: List[Path] = []
    seen = set()
    for path in candidates:
        resolved = _prefer_windows_console_binary(path)
        key = str(resolved).lower() if os.name == "nt" else str(resolved)
        if key not in seen:
            seen.add(key)
            unique.append(resolved)
    return unique


def find_inkscape(explicit: Optional[str] = None) -> Tuple[str, str]:
    """Locate a working Inkscape executable and return ``(path, version_text)``."""
    attempts: List[str] = []
    for candidate in _candidate_inkscape_paths(explicit):
        if explicit and candidate == _prefer_windows_console_binary(Path(explicit)):
            # Allow explicit path error reporting even if missing.
            pass
        if not candidate.is_file():
            if explicit and candidate == _prefer_windows_console_binary(Path(explicit)):
                attempts.append(f"{candidate} (not found)")
            continue
        try:
            proc = subprocess.run(
                [str(candidate), "--version"],
                capture_output=True,
                text=True,
                timeout=15,
            )
        except (OSError, subprocess.SubprocessError) as exc:
            attempts.append(f"{candidate} ({exc})")
            continue
        if proc.returncode == 0:
            version_text = (proc.stdout or proc.stderr).strip().splitlines()
            label = version_text[0].strip() if version_text else "Inkscape (version unknown)"
            return str(candidate), label
        attempts.append(f"{candidate} (exit {proc.returncode}: {(proc.stderr or proc.stdout).strip()})")

    details = "\n  - ".join(attempts) if attempts else "no candidate executable found"
    raise RuntimeError(
        "Could not locate a working Inkscape CLI executable.\n"
        f"Checked:\n  - {details}\n"
        "Install Inkscape 1.2+ (1.4+ recommended), add it to PATH, set the INKSCAPE "
        "environment variable, or pass --inkscape <path>."
    )


def _parse_svg_length(raw: str, attr_name: str) -> float:
    match = LENGTH_RE.match(raw)
    if not match:
        raise ValueError(
            f"Unsupported SVG {attr_name} value '{raw}' (expected unitless or px user units)"
        )
    value = float(match.group(1))
    if value <= 0:
        raise ValueError(f"SVG {attr_name} must be positive, got {value}")
    return value


def validate_svg(svg_path: Path, dpi: int) -> Tuple[int, int]:
    """Validate SVG XML and return expected PNG ``(width, height)`` at ``dpi``."""
    if not svg_path.is_file():
        raise ValueError("file does not exist")
    if svg_path.stat().st_size == 0:
        raise ValueError("SVG file is empty (0 bytes)")
    try:
        tree = ET.parse(svg_path)
    except ET.ParseError as exc:
        raise ValueError(f"malformed XML: {exc}") from exc

    root = tree.getroot()
    local_tag = root.tag.split("}")[-1].lower()
    if local_tag != "svg":
        raise ValueError(f"root element must be <svg>, got <{local_tag}>")

    width_attr = root.attrib.get("width")
    height_attr = root.attrib.get("height")
    view_box_attr = root.attrib.get("viewBox") or root.attrib.get("viewbox")

    if width_attr is not None and height_attr is not None:
        svg_w = _parse_svg_length(width_attr, "width")
        svg_h = _parse_svg_length(height_attr, "height")
    elif view_box_attr is not None:
        parts = re.split(r"[\s,]+", view_box_attr.strip())
        if len(parts) != 4:
            raise ValueError(f"invalid viewBox '{view_box_attr}'")
        svg_w = float(parts[2])
        svg_h = float(parts[3])
        if svg_w <= 0 or svg_h <= 0:
            raise ValueError(f"viewBox dimensions must be positive, got '{view_box_attr}'")
    else:
        raise ValueError("SVG must define width/height or viewBox")

    expected_w = max(1, round(svg_w * dpi / 96.0))
    expected_h = max(1, round(svg_h * dpi / 96.0))
    return expected_w, expected_h


def has_valid_png_header(png_path: Path) -> bool:
    """Quickly verify a file starts with a valid PNG signature and non-zero IHDR."""
    try:
        with open(png_path, "rb") as fp:
            header = fp.read(33)
    except OSError:
        return False
    if len(header) < 29 or header[:8] != PNG_SIGNATURE:
        return False
    ihdr_len, ihdr_type = struct.unpack(">I4s", header[8:16])
    if ihdr_len != 13 or ihdr_type != b"IHDR":
        return False
    width, height = struct.unpack(">II", header[16:24])
    return width > 0 and height > 0


def validate_exported_png(png_path: Path, expected_w: int, expected_h: int) -> None:
    """Verify exported PNG dimensions, alpha channel, non-blank ink, and transparency."""
    if not png_path.is_file():
        raise ValueError("output PNG was not created")
    data = png_path.read_bytes()
    if len(data) < 33 or data[:8] != PNG_SIGNATURE:
        raise ValueError("invalid PNG signature")

    pos = 8
    width = height = bit_depth = color_type = interlace = None
    idat = bytearray()
    saw_iend = False
    while pos + 12 <= len(data):
        length = struct.unpack(">I", data[pos : pos + 4])[0]
        ctype = data[pos + 4 : pos + 8]
        chunk_end = pos + 8 + length
        if chunk_end + 4 > len(data):
            raise ValueError("truncated PNG chunk")
        chunk = data[pos + 8 : chunk_end]
        pos = chunk_end + 4
        if ctype == b"IHDR":
            if len(chunk) != 13:
                raise ValueError("invalid IHDR chunk length")
            width, height, bit_depth, color_type, _comp, _flt, interlace = struct.unpack(
                ">IIBBBBB", chunk
            )
        elif ctype == b"IDAT":
            idat.extend(chunk)
        elif ctype == b"IEND":
            saw_iend = True
            break

    if width is None or not saw_iend or not idat:
        raise ValueError("incomplete PNG structure (missing IHDR/IDAT/IEND)")
    if (width, height) != (expected_w, expected_h):
        raise ValueError(
            f"unexpected PNG dimensions {width}x{height} (expected {expected_w}x{expected_h})"
        )
    if bit_depth != 8 or color_type not in (4, 6):
        raise ValueError(
            f"expected 8-bit PNG with alpha channel (type 4 or 6), got bit_depth={bit_depth}, color_type={color_type}"
        )
    if interlace != 0:
        raise ValueError(f"unsupported interlaced PNG (interlace={interlace})")

    channels = 4 if color_type == 6 else 2
    stride = width * channels
    try:
        raw = zlib.decompress(bytes(idat))
    except zlib.error as exc:
        raise ValueError(f"corrupt PNG IDAT stream: {exc}") from exc

    expected_len = height * (1 + stride)
    if len(raw) != expected_len:
        raise ValueError(f"unexpected decoded PNG size {len(raw)} (expected {expected_len})")

    min_alpha = 255
    max_alpha = 0
    prev = bytearray(stride)
    offset = 0
    for _y in range(height):
        flt_type = raw[offset]
        offset += 1
        row = bytearray(raw[offset : offset + stride])
        offset += stride
        if flt_type == 1:
            for i in range(channels, stride):
                row[i] = (row[i] + row[i - channels]) & 0xFF
        elif flt_type == 2:
            for i in range(stride):
                row[i] = (row[i] + prev[i]) & 0xFF
        elif flt_type == 3:
            for i in range(stride):
                left = row[i - channels] if i >= channels else 0
                up = prev[i]
                row[i] = (row[i] + ((left + up) >> 1)) & 0xFF
        elif flt_type == 4:
            for i in range(stride):
                a = row[i - channels] if i >= channels else 0
                b = prev[i]
                c = prev[i - channels] if i >= channels else 0
                p = a + b - c
                pa = abs(p - a)
                pb = abs(p - b)
                pc = abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                row[i] = (row[i] + pr) & 0xFF
        elif flt_type != 0:
            raise ValueError(f"unknown PNG filter type {flt_type}")

        for i in range(channels - 1, stride, channels):
            alpha = row[i]
            if alpha < min_alpha:
                min_alpha = alpha
            if alpha > max_alpha:
                max_alpha = alpha
        prev = row

    if max_alpha == 0:
        raise ValueError("exported PNG is completely blank/transparent (check bounds/clipping)")
    if min_alpha == 255:
        raise ValueError(
            "exported PNG has no transparent pixels (expected transparent background)"
        )


def _match_target(svg_name: str, targets: Sequence[str]) -> bool:
    stem = svg_name[:-4]
    for raw in targets:
        pat = raw.strip()
        if not pat:
            continue
        pat_name = Path(pat).name
        has_glob = any(ch in pat_name for ch in "*?[")
        if has_glob:
            candidates = [pat_name]
            if not pat_name.lower().endswith(".svg"):
                candidates.append(f"{pat_name}.svg")
            if not pat_name.startswith(SVG_PREFIX):
                candidates.append(f"{SVG_PREFIX}{pat_name}")
                if not pat_name.lower().endswith(".svg"):
                    candidates.append(f"{SVG_PREFIX}{pat_name}.svg")
            if any(fnmatch.fnmatch(svg_name, c) for c in candidates):
                return True
        else:
            norm = pat_name[:-4] if pat_name.lower().endswith(".svg") else pat_name
            if norm == stem or f"{SVG_PREFIX}{norm}" == stem:
                return True
    return False


def _discover_svgs(source_dir: Path, targets: Sequence[str]) -> List[Path]:
    all_svgs = sorted(
        p for p in source_dir.iterdir()
        if p.is_file() and p.name.startswith(SVG_PREFIX) and p.name.lower().endswith(".svg")
    )
    if not targets:
        return all_svgs
    return [p for p in all_svgs if _match_target(p.name, targets)]


def _is_up_to_date(svg_path: Path, png_path: Path) -> bool:
    if not png_path.is_file():
        return False
    try:
        if png_path.stat().st_mtime < svg_path.stat().st_mtime:
            return False
    except OSError:
        return False
    return has_valid_png_header(png_path)


def _atomic_install(src_png: Path, dest_png: Path) -> None:
    dest_png.parent.mkdir(parents=True, exist_ok=True)
    tmp_dest = dest_png.parent / f".{dest_png.name}.tmp.{os.getpid()}"
    try:
        shutil.copy2(src_png, tmp_dest)
        os.replace(tmp_dest, dest_png)
    finally:
        if tmp_dest.exists():
            try:
                tmp_dest.unlink()
            except OSError:
                pass


def _export_single(
    inkscape_bin: str,
    staged_svg: Path,
    staged_png: Path,
    dpi: int,
    expected_size: Tuple[int, int],
    timeout: int,
) -> Optional[str]:
    cmd = [
        inkscape_bin,
        str(staged_svg),
        "-C",
        "-d",
        str(dpi),
        "--export-background-opacity=0",
        "-o",
        str(staged_png),
    ]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return f"Inkscape timed out after {timeout}s"
    except OSError as exc:
        return f"failed to launch Inkscape: {exc}"
    if proc.returncode != 0:
        detail = (proc.stderr or proc.stdout).strip()
        return f"Inkscape exited with code {proc.returncode}: {detail or 'no details'}"
    try:
        validate_exported_png(staged_png, expected_size[0], expected_size[1])
    except ValueError as exc:
        return f"PNG validation failed: {exc}"
    return None


def _export_chunk(
    inkscape_bin: str,
    items: Sequence[Tuple[Path, Path, Tuple[int, int]]],
    output_dir: Path,
    dpi: int,
    batch_timeout: int,
    single_timeout: int,
) -> Tuple[int, List[Tuple[str, str]]]:
    """Export one chunk inside an isolated temp directory, falling back per file."""
    exported = 0
    failures: List[Tuple[str, str]] = []

    with tempfile.TemporaryDirectory(prefix="mkall-face-") as tmp_raw:
        tmp_dir = Path(tmp_raw)
        staged: List[Tuple[Path, Path, Path, Path, Tuple[int, int]]] = []
        for svg_path, dest_png, expected_size in items:
            staged_svg = tmp_dir / svg_path.name
            staged_png = tmp_dir / f"{svg_path.stem}.png"
            shutil.copy2(svg_path, staged_svg)
            staged.append((svg_path, dest_png, staged_svg, staged_png, expected_size))

        batch_err: Optional[str] = None
        if len(staged) > 1:
            cmd = [
                inkscape_bin,
                "-C",
                "-d",
                str(dpi),
                "--export-background-opacity=0",
                "--export-type=png",
                *[str(entry[2]) for entry in staged],
            ]
            try:
                proc = subprocess.run(
                    cmd,
                    cwd=str(tmp_dir),
                    capture_output=True,
                    text=True,
                    timeout=batch_timeout,
                )
                if proc.returncode != 0:
                    detail = (proc.stderr or proc.stdout).strip()
                    batch_err = f"batch exit {proc.returncode}: {detail or 'no details'}"
            except subprocess.TimeoutExpired:
                batch_err = f"batch timed out after {batch_timeout}s"
            except OSError as exc:
                batch_err = f"batch launch error: {exc}"

            if batch_err:
                print(f"Batch export fallback ({batch_err}); retrying items individually...")

        for svg_path, dest_png, staged_svg, staged_png, expected_size in staged:
            needs_single = batch_err is not None or len(staged) == 1
            if not needs_single:
                try:
                    validate_exported_png(staged_png, expected_size[0], expected_size[1])
                except ValueError:
                    needs_single = True

            if needs_single:
                err = _export_single(
                    inkscape_bin, staged_svg, staged_png, dpi, expected_size, single_timeout
                )
                if err is not None:
                    failures.append((svg_path.name, err))
                    continue

            try:
                _atomic_install(staged_png, dest_png)
            except OSError as exc:
                failures.append((svg_path.name, f"failed to install {dest_png}: {exc}"))
                continue

            print(f"Exported {svg_path.name} -> {dest_png.name} ({expected_size[0]}x{expected_size[1]})")
            exported += 1

    return exported, failures


def _run_check(svgs: Sequence[Path], output_dir: Path, dpi: int) -> int:
    ok = 0
    failures: List[Tuple[str, str]] = []
    for svg_path in svgs:
        png_path = output_dir / f"{svg_path.stem}.png"
        try:
            expected_w, expected_h = validate_svg(svg_path, dpi)
            if not png_path.is_file():
                raise ValueError(f"missing PNG: {png_path.name}")
            if png_path.stat().st_mtime < svg_path.stat().st_mtime:
                raise ValueError(f"out-of-date PNG (older than {svg_path.name})")
            validate_exported_png(png_path, expected_w, expected_h)
            ok += 1
        except ValueError as exc:
            failures.append((svg_path.name, str(exc)))

    print(f"Check complete — OK: {ok}, Issues: {len(failures)}")
    for name, reason in failures:
        print(f"  [ISSUE] {name}: {reason}", file=sys.stderr)
    return 1 if failures else 0


def convert_svg_to_png(
    source_dir: os.PathLike[str] | str = SCRIPT_DIR,
    output_dir: os.PathLike[str] | str = DEFAULT_OUTPUT_DIR,
    targets: Optional[Iterable[str]] = None,
    force: bool = False,
    only_changed: bool = False,
    dpi: int = DEFAULT_DPI,
    batch_size: int = DEFAULT_BATCH_SIZE,
    batch_timeout: int = DEFAULT_BATCH_TIMEOUT,
    single_timeout: int = DEFAULT_SINGLE_TIMEOUT,
    inkscape_bin: Optional[str] = None,
    dry_run: bool = False,
    check: bool = False,
) -> int:
    """Convert matching ``face-*.svg`` icons to validated transparent PNGs.

    Returns process exit code (``0`` on success, ``1`` on failure).
    """
    src_path = Path(source_dir).resolve()
    out_path = Path(output_dir).resolve()
    target_list = list(targets or [])

    if not src_path.is_dir():
        print(f"Error: source directory does not exist: {src_path}", file=sys.stderr)
        return 1
    if dpi <= 0:
        print(f"Error: --dpi must be positive, got {dpi}", file=sys.stderr)
        return 1
    if batch_size <= 0:
        print(f"Error: --batch-size must be positive, got {batch_size}", file=sys.stderr)
        return 1

    svgs = _discover_svgs(src_path, target_list)
    if not svgs:
        desc = f" matching {target_list}" if target_list else ""
        print(f"Error: no '{SVG_PREFIX}*.svg' files found{desc} in {src_path}", file=sys.stderr)
        return 1

    if check:
        return _run_check(svgs, out_path, dpi)

    # Incremental by default when scanning all icons; explicit targets re-export
    # unless --only-changed is passed.
    skip_up_to_date = (not force) and (only_changed or not target_list)

    to_export: List[Tuple[Path, Path, Tuple[int, int]]] = []
    skipped = 0
    failures: List[Tuple[str, str]] = []

    for svg_path in svgs:
        dest_png = out_path / f"{svg_path.stem}.png"
        if skip_up_to_date and _is_up_to_date(svg_path, dest_png):
            skipped += 1
            continue
        try:
            expected_size = validate_svg(svg_path, dpi)
        except ValueError as exc:
            failures.append((svg_path.name, f"invalid SVG: {exc}"))
            continue
        to_export.append((svg_path, dest_png, expected_size))

    if dry_run:
        print(
            f"Dry run — Would export: {len(to_export)}, Skipped: {skipped}, "
            f"Invalid: {len(failures)}"
        )
        for svg_path, dest_png, expected_size in to_export:
            print(f"  [WOULD EXPORT] {svg_path.name} -> {dest_png} ({expected_size[0]}x{expected_size[1]})")
        for name, reason in failures:
            print(f"  [FAILED] {name}: {reason}", file=sys.stderr)
        return 1 if failures else 0

    exported = 0
    if to_export:
        try:
            resolved_inkscape, version_label = find_inkscape(inkscape_bin)
        except RuntimeError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1
        print(f"Using {version_label} ({resolved_inkscape})")
        out_path.mkdir(parents=True, exist_ok=True)
        for idx in range(0, len(to_export), batch_size):
            chunk = to_export[idx : idx + batch_size]
            chunk_exported, chunk_failures = _export_chunk(
                resolved_inkscape,
                chunk,
                out_path,
                dpi,
                batch_timeout,
                single_timeout,
            )
            exported += chunk_exported
            failures.extend(chunk_failures)

    print(f"Summary — Exported: {exported}, Skipped: {skipped}, Failed: {len(failures)}")
    for name, reason in failures:
        print(f"  [FAILED] {name}: {reason}", file=sys.stderr)
    return 1 if failures else 0


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Export QinDesk face-*.svg icons to transparent PNG assets using Inkscape."
    )
    parser.add_argument(
        "targets",
        nargs="*",
        help="Optional icon names, SVG filenames, or glob patterns (e.g. face-abdesk-*).",
    )
    parser.add_argument(
        "-f",
        "--force",
        action="store_true",
        help="Re-export matching icons even if destination PNGs are up to date.",
    )
    parser.add_argument(
        "--only-changed",
        action="store_true",
        help="Skip up-to-date PNGs even when explicit targets are specified.",
    )
    parser.add_argument(
        "--source-dir",
        default=str(SCRIPT_DIR),
        help="Directory containing face-*.svg master files (default: script directory).",
    )
    parser.add_argument(
        "--output-dir",
        default=str(DEFAULT_OUTPUT_DIR),
        help="Directory where PNG assets are installed (default: ../public/assets).",
    )
    parser.add_argument(
        "--inkscape",
        default=None,
        help="Explicit path to Inkscape executable.",
    )
    parser.add_argument(
        "--dpi",
        type=int,
        default=DEFAULT_DPI,
        help=f"Export DPI (default: {DEFAULT_DPI}, 2x for 32x32 -> 64x64).",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=DEFAULT_BATCH_SIZE,
        help=f"Maximum SVGs per Inkscape batch invocation (default: {DEFAULT_BATCH_SIZE}).",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=DEFAULT_BATCH_TIMEOUT,
        help=f"Timeout in seconds per batch invocation (default: {DEFAULT_BATCH_TIMEOUT}).",
    )
    parser.add_argument(
        "--single-timeout",
        type=int,
        default=DEFAULT_SINGLE_TIMEOUT,
        help=f"Timeout in seconds per single-file retry (default: {DEFAULT_SINGLE_TIMEOUT}).",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Audit matching SVGs and existing PNGs without exporting.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what would be exported without running Inkscape.",
    )
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = _build_parser().parse_args(argv)
    return convert_svg_to_png(
        source_dir=args.source_dir,
        output_dir=args.output_dir,
        targets=args.targets,
        force=args.force,
        only_changed=args.only_changed,
        dpi=args.dpi,
        batch_size=args.batch_size,
        batch_timeout=args.timeout,
        single_timeout=args.single_timeout,
        inkscape_bin=args.inkscape,
        dry_run=args.dry_run,
        check=args.check,
    )


if __name__ == "__main__":
    sys.exit(main())
