#!/usr/bin/env python3
"""Check the external links of a built site.

Usage: check_external_links.py <public-dir> [--list] [--base-url URL]

The script reads every HTML file below <public-dir> and collects the http and https links
(the same attributes as check_links.py). It skips the links to the site itself (--base-url).
With --list it prints the links and does not use the network.
Without --list it requests each link and puts it in one of three groups:

  OK           The server gave the page.
  BROKEN       The page does not exist: status 404 or 410, or the host name does not exist.
  NOT CHECKED  No result: the server refused the request (for example status 403 or 429),
               had an error (5xx), did not answer in time, or has a certificate that Python
               cannot verify. Many sites refuse automatic requests. A browser can open a site
               with an incomplete certificate chain, thus a certificate fault is not BROKEN.

The output is Markdown. The exit code is 1 if a link is BROKEN, or if the script finds no links.
The script uses the Python standard library only.
"""
import argparse
import os
import socket
import ssl
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote, urldefrag, urlsplit

# Do not write a __pycache__ directory into the repository.
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_links import BASE_URL, LinkParser  # noqa: E402

USER_AGENT = "Mozilla/5.0 (compatible; site-link-check/1.0)"
TIMEOUT = 20          # seconds for one request
ATTEMPTS = 3          # requests for one link before the result is NOT CHECKED
PAUSE = 3             # seconds between two requests for the same link
WORKERS = 6
GONE = (404, 410)


def collect(root, base_url):
    """Return a dict: external link -> sorted list of the pages that contain it."""
    found = {}
    for folder, _, files in os.walk(root):
        for name in sorted(files):
            if not name.endswith(".html"):
                continue
            page = os.path.join(folder, name)
            parser = LinkParser()
            with open(page, encoding="utf-8", errors="replace") as handle:
                parser.feed(handle.read())
            for link in parser.links:
                link = urldefrag(link.strip())[0]
                if link.startswith("//"):
                    link = "https:" + link
                if not link.startswith(("http://", "https://")) or link.startswith(base_url):
                    continue
                if not urlsplit(link).netloc:
                    continue
                found.setdefault(link, set()).add(os.path.relpath(page, root))
    return {link: sorted(pages) for link, pages in found.items()}


def request(link):
    """Request a link one time. Return (group, text). The group is "ok", "broken", or "unsure"."""
    try:
        # Encode characters that a request line cannot contain (a space, or other than ASCII characters).
        address = quote(link, safe=":/?#[]@!$&'()*+,;=%~")
        query = urllib.request.Request(address, headers={"User-Agent": USER_AGENT, "Accept": "*/*"})
        with urllib.request.urlopen(query, timeout=TIMEOUT) as response:
            response.read(1024)
            return "ok", str(response.status)
    except urllib.error.HTTPError as error:
        if error.code in GONE:
            return "broken", "status %d" % error.code
        return "unsure", "status %d" % error.code
    except urllib.error.URLError as error:
        reason = error.reason
        if isinstance(reason, socket.gaierror):
            if reason.errno == socket.EAI_NONAME:
                return "broken", "the host name does not exist"
            return "unsure", "the name server gave no result"
        if isinstance(reason, ssl.SSLCertVerificationError):
            return "unsure", "Python cannot verify the certificate"
        return "unsure", str(reason)[:80]
    except (socket.timeout, TimeoutError):
        return "unsure", "no answer in %d seconds" % TIMEOUT
    except Exception as error:  # an unusual fault of one link must not stop the run
        return "unsure", "%s: %s" % (type(error).__name__, str(error)[:60])


def check(link):
    """Request a link up to ATTEMPTS times. A status 404 or 410 and an OK result are final."""
    group, text = "unsure", ""
    for attempt in range(ATTEMPTS):
        if attempt:
            time.sleep(PAUSE)
        group, text = request(link)
        if group == "ok" or (group == "broken" and text.startswith("status")):
            break
    return link, group, text


def main():
    parser = argparse.ArgumentParser(description="Check the external links of a built site.")
    parser.add_argument("root", help="directory of the built site, for example public")
    parser.add_argument("--list", action="store_true", help="print the links; do not use the network")
    parser.add_argument("--base-url", default=BASE_URL, help="links that start with this URL are internal")
    args = parser.parse_args()

    links = collect(os.path.abspath(args.root), args.base_url)
    if not links:
        print("No external links found. Is the build output missing?")
        return 1
    if args.list:
        for link in sorted(links):
            print(link)
        print("%d external links" % len(links))
        return 0

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        results = list(pool.map(check, sorted(links)))
    groups = {"ok": [], "broken": [], "unsure": []}
    for link, group, text in results:
        groups[group].append((link, text))

    print("## External links")
    print()
    print("%d links: %d OK, %d BROKEN, %d NOT CHECKED" % (
        len(results), len(groups["ok"]), len(groups["broken"]), len(groups["unsure"])))
    for group, title, note in (
            ("broken", "BROKEN", "Correct or remove these links."),
            ("unsure", "NOT CHECKED", "The server gave no result. Open these links in a browser if you are not sure.")):
        if not groups[group]:
            continue
        print()
        print("### %s" % title)
        print()
        print(note)
        print()
        for link, text in groups[group]:
            pages = links[link]
            more = " and %d more" % (len(pages) - 3) if len(pages) > 3 else ""
            print("- <%s> (%s), found in: %s%s" % (link, text, ", ".join(pages[:3]), more))
    return 1 if groups["broken"] else 0


if __name__ == "__main__":
    sys.exit(main())
