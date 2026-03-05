#!/usr/bin/env python
import argparse
import asyncio
import contextlib
import io
import json
import os
import re
import sys
from urllib.parse import quote_plus

from crawl4ai import AsyncWebCrawler

os.environ.setdefault("PYTHONIOENCODING", "utf-8")
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


def to_plain_text(markdown: str) -> str:
    text = markdown.replace("\r", "")
    text = re.sub(r"`{1,3}.*?`{1,3}", "", text, flags=re.S)
    text = re.sub(r"\[(.*?)\]\((.*?)\)", r"\1", text)
    text = re.sub(r"[#>*_~\-]{1,3}", "", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


async def do_search(query: str) -> dict:
    url = f"https://duckduckgo.com/html/?q={quote_plus(query + ' lyrics')}"
    sink = io.StringIO()
    with contextlib.redirect_stdout(sink), contextlib.redirect_stderr(sink):
        async with AsyncWebCrawler(verbose=False) as crawler:
            result = await crawler.arun(url=url)
    if not result or not result.success:
        return {"ok": False, "candidates": [], "error": "Search crawl failed"}

    markdown = (result.markdown or "")[:12000]
    lines = [line.strip() for line in markdown.splitlines() if line.strip()]
    candidates = []
    seen = set()
    for idx, line in enumerate(lines):
        if "http" not in line:
            continue
        if "lyrics" not in line.lower():
            continue
        match = re.search(r"\((https?://[^)]+)\)", line)
        url = match.group(1) if match else None
        if not url or url in seen:
            continue
        seen.add(url)
        title = re.sub(r"\(https?://[^)]+\)", "", line).strip(" -")
        snippet = lines[idx + 1] if idx + 1 < len(lines) else ""
        candidates.append(
            {
                "id": f"cand-{len(candidates)+1}",
                "title": title[:160] or query,
                "url": url,
                "snippet": snippet[:260],
                "source": "duckduckgo",
            }
        )
        if len(candidates) >= 8:
            break
    return {"ok": True, "candidates": candidates}


async def do_fetch(url: str, title: str) -> dict:
    sink = io.StringIO()
    with contextlib.redirect_stdout(sink), contextlib.redirect_stderr(sink):
        async with AsyncWebCrawler(verbose=False) as crawler:
            result = await crawler.arun(url=url)
    if not result or not result.success:
        return {"ok": False, "draft": None, "error": "Page crawl failed"}

    markdown = result.markdown or ""
    plain = to_plain_text(markdown)
    # Keep to a sane size and favor lines that look like lyrics.
    filtered = []
    for raw in plain.splitlines():
        line = raw.strip()
        if not line:
            continue
        if len(line) > 180:
            continue
        if line.lower().startswith(("http", "cookie", "privacy", "terms")):
            continue
        filtered.append(line)
        if len(filtered) >= 220:
            break
    lyrics = "\n".join(filtered)
    if not lyrics:
        return {"ok": False, "draft": None, "error": "No lyric text found"}

    draft = {
        "title": title.strip() or "Imported Song",
        "artist": "",
        "ccliNumber": "",
        "copyright": "",
        "lyrics": lyrics,
        "sourceUrl": url,
    }
    return {"ok": True, "draft": draft}


async def main() -> int:
    parser = argparse.ArgumentParser()
    subparsers = parser.add_subparsers(dest="command", required=True)

    search = subparsers.add_parser("search")
    search.add_argument("--query", required=True)

    fetch = subparsers.add_parser("fetch")
    fetch.add_argument("--url", required=True)
    fetch.add_argument("--title", default="")

    args = parser.parse_args()
    try:
        if args.command == "search":
            payload = await do_search(args.query.strip())
        else:
            payload = await do_fetch(args.url.strip(), args.title.strip())
    except Exception as exc:
        payload = {"ok": False, "candidates": [], "draft": None, "error": str(exc)}

    sys.stdout.write(json.dumps(payload))
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
