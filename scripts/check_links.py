#!/usr/bin/env python3
"""Check that internal links and resources in a built site point to existing files.

Usage: check_links.py <public-dir> [base-url]
The script reads every HTML file below <public-dir>. It does not use the network.
It prints a one-line summary. It exits with 1 if a target is missing.
"""
import os
import sys
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

BASE_URL = "https://anguliachao.github.io/"
ATTRS = {"href", "src", "poster", "data-src"}
SKIP_SCHEMES = ("mailto:", "tel:", "javascript:", "data:", "#")


class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if not value:
                continue
            if name in ATTRS:
                self.links.append(value)
            elif name == "srcset":
                for part in value.split(","):
                    part = part.strip().split(" ")[0]
                    if part:
                        self.links.append(part)


def resolve(root, page_dir, link, base_url):
    """Return the file path for an internal link, or None for an external link."""
    if link.startswith(SKIP_SCHEMES):
        return None
    if link.startswith(base_url):
        link = "/" + link[len(base_url):]
    parts = urlsplit(link)
    if parts.scheme or parts.netloc:
        return None
    path = unquote(parts.path)
    if not path:
        return None
    if path.startswith("/"):
        target = os.path.join(root, path.lstrip("/"))
    else:
        target = os.path.join(page_dir, path)
    return os.path.normpath(target)


def exists(target):
    if os.path.isfile(target):
        return True
    return os.path.isdir(target) and os.path.isfile(os.path.join(target, "index.html"))


def main():
    root = os.path.abspath(sys.argv[1])
    base_url = sys.argv[2] if len(sys.argv) > 2 else BASE_URL
    checked = 0
    broken = []
    for folder, _, files in os.walk(root):
        for name in files:
            if not name.endswith(".html"):
                continue
            page = os.path.join(folder, name)
            parser = LinkParser()
            with open(page, encoding="utf-8", errors="replace") as handle:
                parser.feed(handle.read())
            for link in parser.links:
                target = resolve(root, folder, link, base_url)
                if target is None:
                    continue
                checked += 1
                if not exists(target):
                    broken.append(f"{os.path.relpath(page, root)} -> {link}")
    if broken:
        print(f"{len(broken)} broken of {checked} checked:")
        for item in sorted(set(broken))[:20]:
            print("  " + item)
        return 1
    if checked == 0:
        print("no links found; is the build output missing?")
        return 1
    print(f"{checked} checked, none broken")
    return 0


if __name__ == "__main__":
    sys.exit(main())
