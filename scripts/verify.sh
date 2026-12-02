#!/usr/bin/env bash
# Verify the site. Build it, then check the output in public/.
# Each check prints one PASS or FAIL line. The exit code is not 0 if a check fails.
# To add a check: write a function that calls `pass` or `fail` one time, then call it at the end.
# This script uses bash and the Python standard library only. It does not use the network.

set -u
cd "$(dirname "$0")/.." || exit 2

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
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
)"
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

check_build
check_pages
check_links
check_giscus_scope
check_giscus_empty
check_analytics
check_leftovers
check_math

echo "----"
echo "SUMMARY  $PASSED passed, $FAILED failed"
[ "$FAILED" -eq 0 ]
