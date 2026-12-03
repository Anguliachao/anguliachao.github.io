#!/usr/bin/env bash
# Verify the site. Build it, then check the output in public/.
# Each check prints one PASS or FAIL line. The exit code is not 0 if a check fails.
# To add a check: write a function that calls `pass` or `fail` one time, then call it at the end.
# This script uses bash and the Python standard library only. It does not use the network.

set -u
cd "$(dirname "$0")/.." || exit 2

# Work directory for the extra builds. It is a fixed path in the repository (see .gitignore).
# The script deletes only this literal path and `public`.
TMP=".verify-tmp"
rm -rf .verify-tmp
mkdir .verify-tmp
trap 'rm -rf .verify-tmp' EXIT
PASSED=0
FAILED=0
GISCUS_MARK='giscus.app/client.js'
ANALYTICS_MARK='cloud.umami.is/script.js'

pass() { PASSED=$((PASSED + 1)); echo "PASS  $1"; }
fail() { FAILED=$((FAILED + 1)); echo "FAIL  $1"; }

# HTML files below a directory ($1) that contain a fixed string ($2).
files_with() { grep -rlF --include='*.html' -- "$2" "$1" 2>/dev/null; }

check_build() {
  rm -rf public
  if HUGO_ENVIRONMENT=production hugo --gc --minify >"$TMP/build.log" 2>&1 \
     && ! grep -q '^ERROR' "$TMP/build.log"; then
    pass "1 production build: no errors ($(grep -c '^WARN' "$TMP/build.log") warnings)"
  else
    fail "1 production build: $(grep -m1 -E '^ERROR|rror' "$TMP/build.log")"
  fi
}

check_pages() {
  local missing="" p
  for p in index.html blog/index.html pubs/index.html projects/index.html \
           archives/index.html search/index.html tags/index.html news/index.html index.json; do
    [ -s "public/$p" ] || missing="$missing $p"
  done
  ls public/blog/posts/*/index.html >/dev/null 2>&1 || missing="$missing blog/posts/*/index.html"
  if [ -z "$missing" ]; then pass "2 key pages: all found"; else fail "2 key pages: missing$missing"; fi
}

check_links() {
  local out
  if out="$(python3 scripts/check_links.py public 2>&1)"; then
    pass "3 internal links: $out"
  else
    fail "3 internal links: $(echo "$out" | head -5 | tr '\n' ' ')"
  fi
}

check_giscus_scope() {
  local posts others
  posts="$(files_with public/blog/posts "$GISCUS_MARK" | wc -l | tr -d ' ')"
  others="$(files_with public "$GISCUS_MARK" | grep -v '^public/blog/posts/' | tr '\n' ' ')"
  if [ "$posts" -ge 1 ] && [ -z "$others" ]; then
    pass "4 giscus scope: on $posts blog post(s), on no other page"
  else
    fail "4 giscus scope: posts with giscus=$posts, other pages with giscus: ${others:-none}"
  fi
}

check_giscus_empty() {
  cat >"$TMP/no-giscus.yml" <<'EOF'
params:
  giscus:
    repo: ""
    repoId: ""
    category: ""
    categoryId: ""
  statsBoard:
    shareId: ""
EOF
  if ! HUGO_ENVIRONMENT=production hugo --config "config.yml,$TMP/no-giscus.yml" \
       --destination "$TMP/no-giscus" >"$TMP/no-giscus.log" 2>&1; then
    fail "5 giscus empty values: build failed"
    return
  fi
  local hits
  hits="$(grep -rlE --include='*.html' 'giscus\.app|class="?giscus|id="?comments' "$TMP/no-giscus" | wc -l | tr -d ' ')"
  if [ "$hits" -eq 0 ]; then
    pass "5 giscus empty values: no comment area rendered"
  else
    fail "5 giscus empty values: $hits page(s) still contain giscus markup"
  fi
}

check_analytics() {
  local prod dev
  prod="$(files_with public "$ANALYTICS_MARK" | wc -l | tr -d ' ')"
  if ! hugo --environment development --destination "$TMP/dev" >"$TMP/dev.log" 2>&1; then
    fail "6 analytics: development build failed"
    return
  fi
  dev="$(files_with "$TMP/dev" "$ANALYTICS_MARK" | wc -l | tr -d ' ')"
  if [ "$prod" -ge 1 ] && [ "$dev" -eq 0 ]; then
    pass "6 analytics: in production build ($prod pages), not in development build"
  else
    fail "6 analytics: production pages=$prod (want >=1), development pages=$dev (want 0)"
  fi
}

check_leftovers() {
  # Text in <pre> and <code> is ignored, thus a post can show template code.
  local hits
  if [ ! -s public/index.html ]; then
    fail "7 leftovers: public/index.html is missing"
    return
  fi
  hits="$(python3 - public <<'PY'
import os, re, sys
bad = re.compile(r"\{\{[-<% .$]|ZgotmplZ|<no value>|%!s\(|%!v\(|%!d\(|raw HTML omitted|HAHAHUGO")
code = re.compile(r"<(pre|code|script|annotation)\b.*?</\1>", re.S)
for folder, _, files in os.walk(sys.argv[1]):
    for name in files:
        if name.endswith(".html"):
            path = os.path.join(folder, name)
            text = open(path, encoding="utf-8", errors="replace").read()
            if bad.search(code.sub("", text)):
                print(path)
PY
)" || hits="the Python part of this check failed"
  hits="$(echo "$hits" | head -5 | tr '\n' ' ' | sed 's/ *$//')"
  if [ -z "$hits" ]; then
    pass "7 leftovers: no template placeholders or error text in HTML"
  else
    fail "7 leftovers: found in $hits"
  fi
}

check_math() {
  local rendered css_pages css_without_math="" f
  rendered="$(files_with public/blog/posts 'class="katex"' ; files_with public/blog/posts 'class=katex')"
  css_pages="$(files_with public 'katex.min.css')"
  for f in $css_pages; do
    grep -qE 'class="?katex' "$f" || css_without_math="$css_without_math $f"
  done
  if [ -n "$rendered" ] && [ -n "$css_pages" ] && [ -z "$css_without_math" ]; then
    pass "8 math: rendered at build time, KaTeX CSS only on pages with math"
  else
    fail "8 math: rendered posts=$(echo "$rendered" | grep -c .), CSS pages=$(echo "$css_pages" | grep -c .), CSS without math:${css_without_math:- none}"
  fi
}

check_stats_board() {
  # The board is on the home page only. With an empty shareId (the build of check 5) it is not rendered.
  local mark='id="?stats-board"?' others off map script
  others="$(grep -rlE --include='*.html' "$mark" public | grep -v '^public/index.html$' | tr '\n' ' ')"
  off="$(grep -rlE --include='*.html' "$mark" "$TMP/no-giscus" 2>/dev/null | wc -l | tr -d ' ')"
  map="$(python3 - public/data/world-map.json <<'PY'
import json, os, sys
path = sys.argv[1]
try:
    data = json.load(open(path, encoding="utf-8"))
    rows = data["rows"]
    dots = sum(row.count("1") for row in rows)
    missing = [code for code in ("CN", "US", "SG", "HK") if code not in data["points"]]
    numbers = all(isinstance(data[key], (int, float)) for key in ("step", "lonMin", "latMax"))
    points = all(isinstance(p, list) and len(p) == 2 and all(isinstance(v, (int, float)) for v in p)
                 for p in data["points"].values())
    if not numbers or not points:
        print("step, lonMin, latMax, or a position is not a number")
    elif len(set(len(row) for row in rows)) != 1 or len(rows[0]) * data["step"] != 360:
        print("rows do not have the same length or do not cover 360 degrees")
    elif not 500 <= dots <= 5000:
        print(f"land dots={dots}")
    elif missing:
        print("no position for " + ",".join(missing))
    elif os.path.getsize(path) > 60000:
        print("file is larger than 60 kB")
    else:
        print("ok")
except Exception as error:
    print(f"world-map.json: {error}")
PY
)"
  script="$(grep -oE 'src="?/js/stats-board[^" >]*' public/index.html | head -1 | sed -E 's/^src="?//')"
  if ! grep -qE "$mark" public/index.html; then
    fail "9 stats board: not on the home page"
  elif [ -z "$script" ] || [ ! -s "public$script" ]; then
    fail "9 stats board: the home page does not load the board script"
  elif [ -n "$others" ]; then
    fail "9 stats board: also on $others"
  elif [ ! -d "$TMP/no-giscus" ] || [ "$off" -ne 0 ]; then
    fail "9 stats board: rendered with an empty shareId ($off pages)"
  elif [ "$map" != "ok" ]; then
    fail "9 stats board: $map"
  else
    pass "9 stats board: on the home page only, off with an empty shareId, map data valid"
  fi
}

check_extras() {
  # Small features: one line of output for each fault. To add a test, add it to the Python part.
  local problems
  problems="$(python3 - <<'PY'
import glob, os, re

def read(path):
    try:
        return open(path, encoding="utf-8").read()
    except OSError:
        return ""

faults = []

# "Cite" button: if a publication has a BibTeX entry, the home page and the publication list have the data and the script.
with_bibtex = [f for f in glob.glob("content/pubs/*.md") if re.search(r"^bibtex:\s*(\||>|\S*@)", read(f), re.M)]
titles = {}
for source in glob.glob("content/pubs/*.md"):
    found = re.search(r'^title:\s*"?(.*?)"?\s*$', read(source), re.M)
    if found:
        titles.setdefault(" ".join(found.group(1).lower().split()), []).append(source)
for same in titles.values():
    if len(same) > 1:
        faults.append("publications with the same title: " + ", ".join(sorted(same)))
if with_bibtex:
    for page in ("public/index.html", "public/pubs/index.html"):
        html = read(page)
        if "pub-bibtex" not in html or "/js/cite.min." not in html:
            faults.append("no BibTeX data in " + page)

# Citation section: each blog post in the build has it, unless the post sets `cite: false`.
for source in glob.glob("content/blog/posts/*.md"):
    text = read(source)
    page = "public/blog/posts/%s/index.html" % os.path.basename(source)[:-3].lower()
    if not os.path.isfile(page):
        continue   # Hugo did not build this post (draft, future date, or expired)
    has = "post-citation" in read(page)
    off = bool(re.search(r"^cite:\s*false", text, re.M))
    if has == off:
        faults.append(("citation section in " if has else "no citation section in ") + page)

# Share card: the image is in the build, and the home page and each blog post refer to it or to their own image.
if not os.path.isfile("public/images/og-card.png"):
    faults.append("public/images/og-card.png is missing")
for page in ["public/index.html"] + glob.glob("public/blog/posts/*/index.html"):
    if not re.search(r'property="?og:image"?', read(page)):
        faults.append("no og:image in " + page)

# 404 page: the site page, with a link to the home page.
missing = read("public/404.html")
if "not-found-page" not in missing or not re.search(r'not-found-button"? href="?https?://', missing):
    faults.append("public/404.html is not the site 404 page")

print("; ".join(faults))
PY
)" || problems="${problems:-the Python part of this check failed}"
  if [ -z "$problems" ]; then
    pass "10 extras: cite data, post citation, share card, and 404 page are correct"
  else
    fail "10 extras: $problems"
  fi
}

check_chinese() {
  # A post with `lang: zh` has <html lang="zh-CN">, the mark, and the tag. A post without it has no mark.
  # If the build has a Chinese post, the tag page exists.
  local problems
  problems="$(python3 - <<'PY'
import glob, os, re
from urllib.parse import unquote

def read(path):
    try:
        return open(path, encoding="utf-8").read()
    except OSError:
        return ""

faults = []
count = 0
for source in glob.glob("content/blog/posts/*.md"):
    text = read(source)
    page = "public/blog/posts/%s/index.html" % os.path.basename(source)[:-3].lower()
    if not os.path.isfile(page):
        continue   # Hugo did not build this post (draft, future date, or expired)
    chinese = bool(re.search(r"^lang:\s*[\"']?zh[\"']?\s*(#.*)?$", text, re.M))
    count += chinese
    html = read(page)
    tag = re.search(r"<html[^>]*>", html)
    is_zh = bool(tag and re.search(r'lang="?zh-CN', tag.group(0)))
    mark = "lang-badge" in html
    if chinese != is_zh or chinese != mark:
        faults.append("wrong lang attribute or mark in " + source)
    # The tag page of Chinese posts must list the post. This works for each YAML form of `tags`.
    # A link to a post with a Chinese file name has percent codes. Decode the page before the comparison.
    if chinese and ("/blog/posts/%s/" % os.path.basename(source)[:-3].lower()) not in unquote(read("public/tags/中文/index.html")):
        faults.append("no tag 中文 in " + source)
# With no Chinese post in the build, there is nothing more to test.
if count and "lang-badge" not in read("public/blog/index.html"):
    faults.append("no mark in the blog list")
if count and not os.path.isfile("public/tags/中文/index.html"):
    faults.append("no tag page /tags/中文/")
print("; ".join(faults))
PY
)" || problems="${problems:-the Python part of this check failed}"
  if [ -z "$problems" ]; then
    pass "11 Chinese posts: lang attribute, mark, and tag page are correct"
  else
    fail "11 Chinese posts: $problems"
  fi
}

check_posts() {
  # Features of blog posts and the "Recent Posts" section. One line of output for each fault.
  # The tests read the front matter of the posts, thus they do not depend on the names of the posts.
  # A test runs only on the posts that use its feature. With no such post, that test finds no fault.
  local problems
  problems="$(EMPTY_BUILD="$TMP/no-giscus" python3 - <<'PY'
import glob, os, re
from urllib.parse import unquote

def read(path):
    try:
        return open(path, encoding="utf-8").read()
    except OSError:
        return ""

def split_post(text):
    """Return the front matter and the body of a post."""
    found = re.match(r"\A---[ \t]*\n(.*?\n)---[ \t]*(?:\n|\Z)", text, re.S)
    return (found.group(1), text[found.end():]) if found else ("", text)

def value(matter, name):
    """Return the value of a front matter field as text. A list gives its first item. No field gives None."""
    found = re.search(r"^%s:[ \t]*(.*)$" % re.escape(name), matter, re.M)
    if not found:
        return None
    text = found.group(1).strip()
    if not text or text.startswith("#"):
        # A list with one item on each line.
        item = re.search(r"^%s:[ \t]*(?:#.*)?\n[ \t]*-[ \t]+(.*)$" % re.escape(name), matter, re.M)
        text = item.group(1).strip() if item else ""
    if text.startswith("["):
        text = text.strip("[]").split(",")[0].strip()
    if text and text[0] in "\"'":
        end = text.find(text[0], 1)
        text = text[1:end] if end > 0 else text[1:]
    else:
        text = re.sub(r"\s+#.*$", "", text)
    return text.strip()

faults = []

# The blog posts that Hugo built. A post is a file <name>.md or a directory <name>/index.md.
# A post with "slug" or "url" has a URL that does not come from its name. The tests do not include such a post.
posts = []
sources = [p for p in glob.glob("content/blog/posts/*.md") if os.path.basename(p) != "_index.md"]
sources += glob.glob("content/blog/posts/*/index.md")
for source in sorted(sources):
    name = os.path.basename(os.path.dirname(source)) if source.endswith("/index.md") else os.path.basename(source)[:-3]
    matter, body = split_post(read(source))
    if value(matter, "slug") or value(matter, "url"):
        continue
    page = "public/blog/posts/%s/index.html" % name.lower()
    if not os.path.isfile(page):
        continue   # Hugo did not build this post (draft, future date, or expired), or the URL has a different form
    date = re.match(r"\d{4}-\d{2}-\d{2}", value(matter, "date") or "")
    posts.append({"source": source, "matter": matter, "body": body, "html": read(page),
                  "url": "/blog/posts/%s/" % name.lower(), "date": date.group(0) if date else ""})
built = [p for p in glob.glob("public/blog/posts/*/index.html") if os.path.basename(os.path.dirname(p)) != "page"]
# Some tests are correct only if the list has all posts of the build.
complete = len(posts) == len(built)
config = read("config.yml")

# "Recent Posts": the home page lists the newest posts. params.homeRecentPosts is the number; 0 removes the section.
count = re.search(r"^[ \t]+homeRecentPosts:[ \t]*[\"']?(-?\d+)", config, re.M)
count = int(count.group(1)) if count else 5
home = read("public/index.html")
section = re.search(r'<section id="?recent-posts.*?</section>', home, re.S)
links = [unquote(link) for link in re.findall(r'home-recent-link"? href="?([^" >]+)', section.group(0))] if section else []
want = max(0, min(count, len(built)))
if len(links) != want:
    faults.append("the home page lists %d recent post(s), want %d" % (len(links), want))
elif want and complete and all(p["date"] for p in posts):
    newest = max(p["date"] for p in posts)
    first = [p for p in posts if p["url"] == links[0]]
    if not first or first[0]["date"] != newest:
        faults.append("the first recent post on the home page is not the newest post")

# Post scripts: each blog post loads the joined file assets/js/post-*.js, and the file is in the build.
for post in posts:
    script = re.search(r'src="?(/js/post\.min\.[0-9a-f]+\.js)', post["html"])
    if not script or not os.path.isfile("public" + script.group(1)):
        faults.append("no post script in " + post["url"])

# Mermaid: a post with a mermaid code block has the diagram block and loads the library.
# A page loads the library only if it has a diagram block.
def has_mermaid(body):
    """True if the text has a code block with the language "mermaid" that is not in a different code block."""
    fence = None   # the character and the length of the mark of the open code block
    for line in body.splitlines():
        # \x60 is the backtick. A backtick in this text breaks the shell parser of bash 3.2 (macOS).
        found = re.match(r" {0,3}(\x60{3,}|~{3,})[ \t]*([^\s\x60]*)", line)
        if not found:
            continue
        mark, info = found.group(1), found.group(2)
        if fence is None:
            if info.lower() == "mermaid":
                return True
            fence = (mark[0], len(mark))
        elif mark[0] == fence[0] and len(mark) >= fence[1] and not info:
            fence = None
    return False

for post in posts:
    block = bool(re.search(r'<pre class="?mermaid', post["html"]))
    library = "mermaid.esm.min.mjs" in post["html"]
    if has_mermaid(post["body"]) and not (block and library):
        faults.append("mermaid block=%s library=%s in %s, want both" % (block, library, post["url"]))
for folder, _, files in os.walk("public"):
    for name in files:
        if name.endswith(".html"):
            html = read(os.path.join(folder, name))
            if ("mermaid.esm.min.mjs" in html) != bool(re.search(r'<pre class="?mermaid', html)):
                faults.append("Mermaid library and diagram block do not agree in " + os.path.join(folder, name))

# Series: the posts with the same "series" value are one series. With 2 or more parts, each part has the series box
# with its number and the number of parts, and a link to the series page. A post that is not in a series has no box.
groups = {}
for post in posts:
    # Hugo makes one series of names that differ only in letter case, spaces, or punctuation.
    post["series"] = re.sub(r"[^\w]+", "-", (value(post["matter"], "series") or "").lower()).strip("-")
    if post["series"]:
        groups.setdefault(post["series"], []).append(post)
for post in posts if complete else []:
    parts = sorted(groups.get(post["series"], []), key=lambda p: p["date"])
    box = re.search(r"Part (\d+) of (\d+) in the series", post["html"])
    if len(parts) < 2:
        if box:
            faults.append("series box in " + post["url"] + ", but the post is not in a series of 2 or more parts")
        continue
    dates = [p["date"] for p in parts]
    number = parts.index(post) + 1 if all(dates) and len(set(dates)) == len(dates) else None   # no test of the number if two dates are equal
    if not box or int(box.group(2)) != len(parts) or (number and int(box.group(1)) != number):
        faults.append("wrong series box in " + post["url"])
        continue
    link = re.search(r'post-series-all"? href="?([^" >]+)', post["html"])
    target = unquote(link.group(1)).strip("/") if link else ""
    if not target or not os.path.isfile(os.path.join("public", target, "index.html")):
        faults.append("no series page for " + post["url"])
    if "post-series-nav" not in post["html"]:
        faults.append("no series links at the end of " + post["url"])

# "Updated" date: a post shows it if the day of "lastmod" is after the day of "date", and not in other cases.
for post in posts:
    if not post["date"] or value(post["matter"], "modified"):
        continue
    changed = value(post["matter"], "lastmod") or ""
    day = re.match(r"\d{4}-\d{2}-\d{2}", changed)
    if changed and not day:
        continue   # a date form that this test does not read
    want = bool(day and day.group(0) > post["date"])
    if want != ("post-updated" in post["html"]):
        faults.append("wrong updated date in " + post["url"])

# "Related posts": each link is a blog post in the build, and not the post itself.
urls = set(os.path.dirname(p)[len("public"):].replace(os.sep, "/") + "/" for p in built)
for post in posts:
    section = re.search(r'<section class="?post-related.*?</section>', post["html"], re.S)
    for link in re.findall(r'href="?([^" >]+)', section.group(0)) if section else []:
        if unquote(link) == post["url"] or unquote(link) not in urls:
            faults.append("wrong related post %s in %s" % (link, post["url"]))

# View count: with params.statsBoard.postViews and a shareId, each blog post has the settings of the view count.
# No other page has them. The build with an empty shareId (check 5) has none.
board = re.search(r"^  statsBoard:\n((?:    .*\n|\s*\n)+)", config, re.M)
board = board.group(1) if board else ""
views_on = bool(re.search(r"^\s+postViews:\s*(true|yes|on)\b", board, re.M | re.I)) and bool(re.search(r"^\s+shareId:\s*[\"']?[A-Za-z0-9]", board, re.M))
mark = "post-views-config"
for path in built:
    if (mark in read(path)) != views_on:
        faults.append("view count settings in %s: %s, want %s" % (path, mark in read(path), views_on))
for root, wanted in (("public", None), (os.environ.get("EMPTY_BUILD", ""), False)):
    if not root:
        continue
    if not os.path.isdir(root):
        faults.append("the build with an empty shareId is missing")
        continue
    for folder, _, files in os.walk(root):
        for name in files:
            if not name.endswith(".html"):
                continue
            path = os.path.join(folder, name)
            is_post = bool(re.match(r"^public/blog/posts/[^/]+/index\.html$", path.replace(os.sep, "/")))
            if mark in read(path) and (wanted is False or not is_post or "/page/" in path.replace(os.sep, "/")):
                faults.append("view count settings in " + path)

print("%d|%s" % (len(posts), "; ".join(faults)))
PY
)" || problems="the Python part of this check failed"
  # The output is "<number of posts>|<faults>".
  local count="${problems%%|*}"
  problems="${problems#*|}"
  if [ -z "$problems" ]; then
    pass "12 post features: no fault in $count blog post(s) and the home page"
  else
    fail "12 post features: $problems"
  fi
}

check_tools() {
  # The external link check (scripts/check_external_links.py) runs one time each week in .github/workflows/links.yml.
  # This check does not use the network: it makes sure that the script finds the links of the build,
  # and that the two workflows use the same Hugo version.
  local count deploy links
  count="$(python3 scripts/check_external_links.py public --list 2>/dev/null | tail -1 | grep -oE '^[0-9]+' || true)"
  deploy="$(sed -nE 's/^[[:space:]]+HUGO_VERSION:[[:space:]]*([^[:space:]]+).*/\1/p' .github/workflows/deploy.yml | head -1)"
  links="$(sed -nE 's/^[[:space:]]+HUGO_VERSION:[[:space:]]*([^[:space:]]+).*/\1/p' .github/workflows/links.yml | head -1)"
  if [ -z "$count" ] || [ "$count" -lt 1 ]; then
    fail "13 tools: the external link script finds no links in the build"
  elif [ -z "$deploy" ] || [ "$deploy" != "$links" ]; then
    fail "13 tools: HUGO_VERSION is '$deploy' in deploy.yml and '$links' in links.yml"
  else
    pass "13 tools: the external link script finds $count links, the workflows use one Hugo version"
  fi
}

check_build
check_pages
check_links
check_giscus_scope
check_giscus_empty
check_analytics
check_leftovers
check_math
check_stats_board
check_extras
check_chinese
check_posts
check_tools

echo "----"
echo "SUMMARY  $PASSED passed, $FAILED failed"
[ "$FAILED" -eq 0 ]
