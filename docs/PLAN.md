# PLAN.md — initial build of anguliachao.github.io

This file is the record of the initial build.
It contains the plan, the decision log, and the review results.
Do not update this file after the initial build. Use `docs/DESIGN.md` for later changes.

## Goal

- Build a personal academic homepage and a blog as a static Hugo site.
- The homepage follows the structure of https://www.rayleizhu.com/.
- The blog follows the look of https://lilianweng.github.io/.
- The site has giscus comments, Umami analytics, and a Pages CMS configuration.
- A push to `main` publishes the site to https://anguliachao.github.io/.
- All initial content is English placeholder content.

## Stack

- Hugo v0.171.0, standard edition.
- `themes/hugo-PaperMod`, pinned at commit `1181196` (2026-10-25).
- `themes/PaperMod-academic-patch`, branch `main`, pinned at commit `692a195` (2026-10-10).
- Theme order: `[PaperMod-academic-patch, hugo-PaperMod]`.

## Routes

| Menu item | URL | Source | Template |
|---|---|---|---|
| Home | `/` | `params.profileMode`, `content/about.md`, pubs, news | patch `home.html` |
| Publications | `/pubs/` | `content/pubs/*.md` | patch `publications.html` |
| Projects | `/projects/` | `content/projects/*.md` | `layouts/projects/list.html` |
| Blog | `/blog/` | `content/blog/posts/*.md` | PaperMod `list.html` |
| Archive | `/archives/` | `content/archives.md` | PaperMod `archives.html` |
| Search | `/search/` | `content/search.md`, `/index.json` | PaperMod `search.html` |
| Tags | `/tags/` | `tags` in blog posts | PaperMod `taxonomy.html` |

Other URLs:

- `/blog/posts/<file>/`: one blog post.
- `/projects/<file>/`: one project page.
- `/news/`: the full news list.
- `/demos/starfield/`: a front-end demo in `static/`.

A publication, a news item, and the About text have no page of their own.

## Work steps

1. Set the remote to the SSH alias. Add the two theme submodules.
2. Write `.gitignore`, `config.yml`, and `scripts/verify.sh`.
3. Build the modules in parallel:
   - Home: header and footer overrides, page widths, menu for narrow screens, placeholder publications and news.
   - Blog: placeholder posts, Archive, Search, math render hook, archetypes.
   - Comments and analytics: giscus partial, analytics partials, `extend_head.html`.
   - Projects: list and single templates, two placeholder projects, one static demo.
4. Write `.pages.yml` and `.github/workflows/deploy.yml`.
5. Write `README.md` and `docs/DESIGN.md`. Update `CLAUDE.md`.
6. Check the pages with screenshots. Fix the issues.
7. Ask an independent subagent for a review. Fix the issues. Do the review again.

## Tests

- `scripts/verify.sh` must print PASS for all checks.
- `hugo --gc --minify` must print no error and no warning.
- Screenshots: home, blog list, and one blog post at 1280 px and 390 px, in light mode and dark mode.
- Screenshots: Publications, Projects, Archive, Search, and Tags at 1280 px in light mode.
- Screenshots of parts: menu on a narrow screen, table of contents, comment area, math, and code block.
- Pagination: build with a temporary `pagination.pagerSize` of 1, then check the blog list.

## Commit plan

1. Do not commit during the build.
2. After the owner approves the result, make one initial commit: `Add Hugo academic homepage and blog`.
3. Ask for approval of the commit. Then ask for approval of the push.

## Decision log

| # | Decision | Reason |
|---|---|---|
| 1 | Use the newest PaperMod, not the old commit that the patch example pins. | The newest PaperMod builds on Hugo 0.171 with no warning. The old commit gives two deprecation warnings. |
| 2 | Override `header.html` and `footer.html` at site level. Base them on the PaperMod files. | The patch files are for an old PaperMod. They break the theme toggle, the menu style, and the scroll-to-top button. |
| 3 | Replace the patch `custom.css` with a site file of the same name. | The patch file styles the old header. It also makes blog pages 1072 px wide. |
| 4 | Add `[data-theme="dark"]` rules in `site.css`. | The patch uses the old `.dark` class in two rules. |
| 5 | Use `cascade.target` and `locale` in `config.yml`. | `cascade._target` is removed in Hugo 0.171. `languageCode` is deprecated. |
| 6 | Render math at build time with `transform.ToMath` (KaTeX). Load only the KaTeX CSS, and only on pages with math. | No math JavaScript is necessary. There is no render flash. |
| 7 | Use `$...$` and `\(...\)` for inline math. Use `$$...$$` and `\[...\]` for block math. | These are the delimiters of the reference blog. Write `\$` for a dollar sign in text. |
| 8 | Put `archives.md` and `search.md` in `content/`, not in `content/blog/`. | PaperMod lists the direct pages of a section. The two pages would show as blog posts. |
| 9 | Set `params.mainSections` to `[blog]`. | The archive, the post navigation, and the home list logic use this value. |
| 10 | Load giscus from `layouts/_partials/comments.html` with an inline script. Sync the theme with a `MutationObserver`. | The script can read the current theme. PaperMod sends no event when the theme changes. |
| 11 | Put analytics in `extend_head.html` behind `hugo.IsProduction`. Use one partial for each provider. | `hugo server` uses the development environment. A new provider needs one new file only. |
| 12 | Show the build date in the footer, not the page date. | PaperMod caches the footer. A page date would be wrong on most pages. |
| 13 | Do not override `index_profile_academic.html`. | It calls `hugo.IsExtended`, which gives only an INFO message in Hugo 0.171. The patch has no license file, thus a copy in this repository is not safe. Do the override before a Hugo upgrade that removes the function. |
| 14 | Do not copy code or example posts of the patch into this repository. Use the patch only as a submodule. | The patch repository has no license file. The placeholder post is adapted from the PaperMod example site (MIT). |
| 15 | Add the patch submodule with `-b main`. | The default branch of the patch repository is `exampleSite`. |
| 16 | Use new template directory names (`layouts/_partials`, `layouts/_markup`). | The newest PaperMod uses them. A site file must have the same path to override a theme file. |
| 17 | Use the URL `/pubs/` for publications and `/archives/` for the archive. | These are the default paths of the patch and of PaperMod. |
| 18 | In Pages CMS, make `preview` of a publication a text field with a file name. | The patch template reads the file from `content/pubs/preview/`. An image field would write a full path. |
| 19 | Do not let Pages CMS edit `config.yml`. | The CMS would remove the comments in the file. |
| 20 | Make one initial commit. | Intermediate states do not pass `scripts/verify.sh`. |

## Review results

The screenshot check found no broken layout and no horizontal overflow. It found these issues, and all are fixed:

- Each Markdown link had an underlined space after it. Fix: site-level `layouts/_markup/render-link.html`.
- A blog post did not mark "Blog" as active in the menu. Fix: prefix match in `header.html`.
- An image title did not show as a caption. Fix: site-level `layouts/_markup/render-image.html`.
- The star badge was white in dark mode. The footer was too high for its space on a narrow screen. Fix: `site.css`.

The independent review ran `scripts/verify.sh` (8 passed) and compared the code with the requirements. It found no blocking issue. These findings are fixed:

- `docs/DESIGN.md` did not list Shields.io and the embedded demo as external resources.
- The title size rule for the publication list and the news list had no effect.
- An unedited project archetype made an empty button.
- The RSS feeds of `/pubs/` and `/news/` had empty links. These two sections now have HTML output only.
- `scripts/verify.sh`: check 5 and check 7 failed on correct content. Check 3 and check 7 passed if the build output was missing.
- The menu on narrow screens: the Escape key now returns the focus, a click outside closes the menu, and the menu shows without JavaScript.
- The home page now puts the About text beside the avatar and uses the grey page background, as the reference site does.

These findings are not changed:

- Pages CMS uses a rich-text editor for the body of a post. This can change math or code block options. `docs/DESIGN.md` lists this as a known limit.
- The contact address below the comment area is a real address. The owner supplied it for this purpose.
- The workflow downloads Hugo without a checksum test.
- The embedded iframe has no `sandbox` attribute, because a general demo can need full permissions.
