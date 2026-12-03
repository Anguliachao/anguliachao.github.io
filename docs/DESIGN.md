# DESIGN.md — how the site works

This file describes the current state of the site.
If you change the architecture, a theme override, a custom parameter, or the content model, update this file.
`docs/PLAN.md` is the record of the initial build. Do not update it.

## 1. Architecture

- Hugo v0.171.0 builds all pages from `content/`, `config.yml`, `layouts/`, `assets/`, and `static/`.
- The base theme is `themes/hugo-PaperMod`. It supplies the blog, the archive, the search page, and the tags.
- `themes/PaperMod-academic-patch` supplies the home page, the publication list, and the news list.
- The theme order in `config.yml` is `[PaperMod-academic-patch, hugo-PaperMod]`.
- Hugo looks for a file first in the repository, then in the patch, then in PaperMod.
- GitHub Actions builds the site after each push to `main`. GitHub Pages serves the result.
- A second workflow checks the external links of the site one time each week.
- The browser of a visitor loads these external resources:
  - giscus (`giscus.app`) loads the comment area of a blog post.
  - Umami (`cloud.umami.is`) loads the analytics script.
  - jsDelivr (`cdn.jsdelivr.net`) supplies the KaTeX stylesheet for pages with math, and the Mermaid library for pages with a diagram.
  - Shields.io (`img.shields.io`) supplies the star badge of a publication. The patch adds the badge if `code` is a github.com URL.
  - The statistics board on the home page and the view count of a blog post read data from the Umami share API (`cloud.umami.is/analytics/us/api`).
  - A project page with `embed` loads that URL in an iframe. The placeholder project loads OpenStreetMap.
- Pages CMS (`app.pagescms.org`) is an editor. It reads `.pages.yml` and commits content to `main`.
- The site has no backend, no database, and no Node build chain.

| Menu item | URL | Source | Template |
|---|---|---|---|
| Home | `/` | `params.profileMode`, `content/about.md`, publications, news, newest blog posts | patch `home.html`, `home_recent_posts.html` |
| Publications | `/pubs/` | `content/pubs/*.md` | patch `publications.html` |
| Projects | `/projects/` | `content/projects/*.md` | `layouts/projects/list.html` |
| Blog | `/blog/` | `content/blog/posts/*.md` | PaperMod `list.html` |
| Archive | `/archives/` | `content/archives.md` | PaperMod `archives.html` |
| Search | `/search/` | `content/search.md`, `/index.json` | PaperMod `search.html` |
| Tags | `/tags/` | `tags` of blog posts | PaperMod `taxonomy.html` |

Other URLs are `/blog/posts/<file>/`, `/projects/<file>/`, `/news/`, `/series/<name>/`, and `/demos/<name>/`.
`content/pubs/_index.md` sets `type: publications`. `content/news/_index.md` sets `type: news`.

## 2. Theme overrides

Do not change files in `themes/`. A site file with the same path replaces a theme file.
The site and PaperMod use the directory names `layouts/_partials` and `layouts/_markup`.
The patch uses the old name `layouts/partials`. Hugo treats the two names as the same path.

| Site file | Relation to the themes | Reason |
|---|---|---|
| `layouts/_partials/header.html` | Overrides `header.html` of the patch and of PaperMod. Copy of the PaperMod file plus a menu button. A menu item is also active on the pages below its URL. | The patch header is for an old PaperMod. It breaks the theme toggle and the menu style. |
| `layouts/_partials/footer.html` | Overrides `footer.html` of the patch and of PaperMod. Copy of the PaperMod file plus the build date and a credit for the patch. | The patch footer is for an old PaperMod. It breaks the theme toggle and the scroll-to-top button. PaperMod caches the footer, thus the footer shows the build date and not a page date. |
| `layouts/_partials/extend_footer.html` | Overrides `extend_footer.html` of the patch. | It has the script that opens and closes the menu on narrow screens, and the script that sends Umami click events. |
| `layouts/_partials/stats_board.html` | New. `footer.html` calls it on the home page only. | Markup of the statistics board. The home page template is in the patch, thus the board attaches to the footer partial. |
| `assets/js/stats-board.js` | New. | It reads the Umami share API, draws the three panels as SVG, and keeps the board hidden if a request fails. |
| `assets/js/cite.js` | New. `extend_head.html` loads it on the home page and the publication list. | It adds a "Cite" button to each publication card that has a BibTeX entry. The cards are in the patch, thus a script adds the button. |
| `layouts/_partials/extend_head.html` | Overrides the empty PaperMod hook. | It loads the KaTeX stylesheet on pages with math. It calls `analytics.html`. It writes the BibTeX data and loads `cite.js` on the home page and the publication list. It writes the site verification tag. It loads the post scripts on blog posts and project pages. It writes the settings of the view count on blog posts. It calls `mermaid.html` on pages with a diagram. |
| `assets/js/post-toc.js` | New. `extend_head.html` joins the files `assets/js/post-*.js` to one file and loads it on blog posts and project pages. | On a wide screen it opens the table of contents and marks the link of the current section. |
| `layouts/_partials/comments.html` | Overrides the empty PaperMod partial. | It loads giscus with an inline script. A `MutationObserver` keeps the comment theme the same as the site theme. |
| `layouts/_partials/extend_post_content.html` | Overrides the empty PaperMod hook. | End of a blog post. Links to the previous part and the next part of a series. Citation section: a text citation and a BibTeX entry, made from the title, the date, and the URL. "Related posts": up to 3 blog posts with tags in common. |
| `layouts/blog/single.html` | New. Hugo uses it for the `blog` section and not PaperMod `single.html`. Copy of the PaperMod file with one addition. | It calls `series.html` between the table of contents and the text. PaperMod has no hook at this position. |
| `layouts/_partials/series.html` | New. `layouts/blog/single.html` calls it. | Series box of a post: the number of the part, and a list of all parts of the series. |
| `layouts/_partials/analytics.html` | New. | It calls one partial for each key in `params.analytics`, only in a production build. |
| `layouts/_partials/analytics/umami.html` | New. | Umami script. It renders nothing if `websiteId` is empty. |
| `layouts/_partials/analytics/baidu.html` | New. | Baidu Tongji script. It renders nothing if `id` is empty. |
| `layouts/_markup/render-passthrough.html` | New. | It renders math at build time with `transform.ToMath`. It sets the `hasMath` flag in the page store. |
| `layouts/_markup/render-codeblock-mermaid.html` | New. | A code block with the language `mermaid` becomes `<pre class="mermaid">`. It sets the `hasMermaid` flag in the page store. |
| `layouts/_partials/mermaid.html` | New. `extend_head.html` calls it on a page with the `hasMermaid` flag. | It loads the Mermaid library from jsDelivr and draws the diagrams. It draws them again when the site theme changes. |
| `layouts/_markup/render-link.html` | Overrides `render-link.html` of the patch. | The patch file adds white space in each link. An external link opens in a new tab. |
| `layouts/_markup/render-image.html` | Overrides `render-image.html` of PaperMod. | An image that is alone in a paragraph and has a title becomes a figure with a caption. |
| `layouts/projects/list.html` | New. Hugo uses it for the `projects` section and not PaperMod `list.html`. | Card grid, sorted by `weight`, then by `date` (newest first). |
| `layouts/projects/single.html` | New. Hugo uses it for the `projects` section and not PaperMod `single.html`. | Back link, title, summary, link buttons, optional iframe, body. It has no comment area. |
| `layouts/404.html` | Overrides `404.html` of PaperMod. | The PaperMod page shows only "404". The site page has a message and links to the home page, the blog, and the search page. |
| `layouts/baseof.html` | Overrides `baseof.html` of PaperMod. Copy of the PaperMod file with two changes. | A page with `lang: zh` gets `<html lang="zh-CN">`. The home page gets the "Recent Posts" section after the main block. |
| `layouts/_partials/home_recent_posts.html` | New. `baseof.html` calls it on the home page only. | "Recent Posts" section: date and title of the newest blog posts, and a link to the blog list. It uses the class names of the patch, thus it looks the same as "Latest News". |
| `layouts/_partials/post_meta.html` | Overrides `post_meta.html` of PaperMod. Copy of the PaperMod file with two additions. | A post with `lang: zh` gets the mark "中文" before the date. The mark links to `/tags/中文/`. A post with a later `lastmod` gets the text "(updated <date>)" after the date. The mark between two items permits a line break after it. |
| `layouts/_partials/breadcrumbs.html` | Overrides `breadcrumbs.html` of PaperMod. Copy of the PaperMod file with one addition. | A blog post gets the link "All posts" above its title. A project page has the same type of link in `layouts/projects/single.html`. |
| `assets/css/extended/custom.css` | Replaces `custom.css` of the patch (same file name). | The patch file styles the old header and makes blog pages 1072 px wide. The site file sets page widths and the menu for narrow screens. |
| `assets/css/extended/site.css` | New. | `[data-theme="dark"]` rules, because the patch uses the old `.dark` class. Plain background for the home page, the publication list, and the news list. |
| `assets/css/extended/blog.css` | New. | Scroll boxes for wide equations and wide tables. White background for SVG images in dark mode. |
| `assets/css/extended/comments.css` | New. | Style of the comment area. |
| `assets/css/extended/cite.css` | New. | Style of the "Cite" button, the BibTeX dialog, and the citation section of a blog post. |
| `assets/css/extended/cjk.css` | New. | Fonts, line height, and justification for a page with `lang="zh-CN"`. Style of the mark "中文". |
| `assets/css/extended/stats-board.css` | New. | Style of the statistics board. |
| `assets/js/post-views.js` | New. Part of the post script file. | It reads the page views of a blog post from the Umami share API and shows the number at the end of the meta line. |
| `assets/js/post-zoom.js` | New. Part of the post script file. | A click on an image in the text of a post or a project page opens the image in a dialog. |
| `assets/css/extended/post.css` | New. | Reading aids of a post page. On a screen of 1340 px or more, the table of contents is beside the text. Style of the image zoom dialog. Box of a Mermaid diagram. Series box and series links. "Updated" text and "Related posts" section. |
| `assets/css/extended/projects.css` | New. | Card grid, link buttons, and the iframe box. |

The site does not override `index_profile_academic.html` of the patch (see section 9).
To add an analytics provider, do the steps in the comment at the top of `layouts/_partials/analytics.html`.

## 3. Content model

The archetypes in `archetypes/` and the collections in `.pages.yml` use the same fields.
If you change a field, change the archetype, `.pages.yml`, and this section.

### Blog post: `content/blog/posts/<name>.md`

| Field | Required | Meaning |
|---|---|---|
| `title` | Yes | Title. |
| `date` | Yes | Publication date. Hugo does not build a post with a future date. |
| `lastmod` | No | Date of a later change. If its day is after the day of `date`, the post shows "(updated <date>)" after its date. Lists do not show it. |
| `draft` | No | `true` keeps the post unpublished. The archetype sets `true`. |
| `author` | No | Author name. The default is `params.author`. |
| `tags` | No | List of tags. |
| `series` | No | Name of a series. Posts with the same name are one series. The parts are in the sequence of `date`. |
| `summary` | No | Text for the blog list. Required in practice if the first paragraph has math. |
| `ShowToc`, `TocOpen` | No | Table of contents. The defaults are in `params`. |
| `comments` | No | `false` turns comments off for the post. The default is `params.comments`. |
| `cite` | No | `false` removes the citation section at the end of the post. |
| `lang` | No | `zh` for a post in Chinese. The post then needs the tag `中文`. No value means English. |

### Publication: `content/pubs/<year>-<name>.md`

| Field | Required | Meaning |
|---|---|---|
| `title` | Yes | Title. |
| `date` | Yes | Publication date. The list shows the year. |
| `authors` | No | List of names. The name equal to `params.profileMode.nameInPub` is bold. |
| `equal_contributors`, `corresponding_authors` | No | Lists of names from `authors`. The patch marks these names. |
| `venue`, `abbr`, `award` | No | Full venue name, venue badge, award badge. |
| `selected` | No | `true` shows the publication on the home page. |
| `topics` | No | List of topics for the "By Topic" view. |
| `preview` | No | File name of a thumbnail in `content/pubs/preview/`. |
| `full_text`, `html`, `code`, `poster`, `website` | No | URLs of the link buttons. |
| `bibtex` | No | BibTeX entry, as a multi-line text. If it is set, the card has a "Cite" button. Keep the text of the official source. |
| Body | No | One-line description. |

`content/pubs/preview/index.md` is a headless page. It makes the thumbnails page resources.

### News item: `content/news/<yyyy-mm-dd>-<name>.md`

| Field | Required | Meaning |
|---|---|---|
| `title` | Yes | For the file name in Pages CMS only. The site does not show it. |
| `date` | Yes | Date of the news item. The lists sort by this date. |
| Body | Yes | News text. |

The home page shows the 5 newest news items. `/news/` groups all news items by year.

### Project: `content/projects/<name>.md`

| Field | Required | Meaning |
|---|---|---|
| `title` | Yes | Title. |
| `date` | Yes | Date. It is the second sort key. |
| `summary` | No | Text on the card and below the title of the project page. |
| `image` | No | Card image, a path such as `/images/projects/<file>` in `static/`. |
| `weight` | No | Sort order. Small numbers come first. |
| `links` | No | List of buttons. Each entry has `label` and `url`. |
| `embed` | No | URL that the project page shows in an iframe. |
| `draft` | No | `true` keeps the project unpublished. The archetype sets `true`. |

A static demo is a directory `static/demos/<name>/` with an `index.html`. Its URL is `/demos/<name>/`.

### Single pages

- `content/about.md`: the bio on the home page. Its `build` front matter prevents a page of its own.
- `content/archives.md` (`layout: archives`) and `content/search.md` (`layout: search`) make the two PaperMod pages.
- The two files are in `content/`, not in `content/blog/`. In `content/blog/`, they would show as blog posts.

## 4. Configuration

All custom parameters are in `config.yml`.

| Parameter | Use |
|---|---|
| `params.profileMode` | Home page profile of the patch. `enabled` and `academic` must be `true`. |
| `params.profileMode.imageUrl` | Avatar path below `assets/`. `imageWidth`, `imageHeight`, and `imageTitle` belong to it. |
| `params.profileMode.title`, `subtitle`, `affiliation`, `email` | Name, position, affiliation, and email below the avatar. |
| `params.profileMode.nameInPub` | Author name that is bold in publication lists. |
| `params.profileMode.experience` | List of `period` and `description`. |
| `params.profileMode.awards` | List of `year`, `name`, and `organization`. |
| `params.profileMode.sideBySideAbout`, `showToc` | Layout options of the patch. The two values are `false`. |
| `params.socialIcons` | List of `name`, `title`, and `url`. The home page shows the icons. |
| `params.homeRecentPosts` | Number of posts in the "Recent Posts" section of the home page. `0` removes the section. The default is `5`. |
| `params.mainSections` | `[blog]`. The archive and the post navigation use only this section. |
| `params.footer.text` | Markdown text in the footer. It contains the "Site stats" link to the public Umami share page. To remove the link, delete the value. |
| `params.statsBoard.shareId` | The last part of the Umami share URL. If it is empty, the board is not rendered. |
| `params.statsBoard.apiBase` | Base URL of the Umami share API. The share URL redirects to a region path (`/analytics/us/`). Use that path. |
| `params.statsBoard.shareUrl` | Target of the "Full statistics" link in the board. |
| `params.statsBoard.timezone` | `Asia/Singapore`. A day in the board starts at 00:00 in this time zone. |
| `params.statsBoard.postViews` | `true` shows the view count below the title of a blog post. It uses `shareId` and `apiBase`. |
| `related` | Rules for "Related posts": the index is `tags`, and newer posts count too. Hugo sorts the posts by the number of tags in common. |
| `taxonomies.series` | `series` is a taxonomy, as `tags`. Hugo makes the page `/series/<name>/` for each series, and the list `/series/`. |
| `params.comments` | Main switch for comments. A post can set `comments: false`. |
| `params.images` | Default image of the social share card, a path below `static/`. PaperMod writes it to `og:image` and `twitter:image`. A post can set `cover.image`. |
| `params.siteVerification.google` | Code of the Google Search Console "HTML tag" method. `extend_head.html` writes the tag. Empty: no tag. |
| `params.citation.author` | Author name in the citation section of a post, as "Last, First". If it is empty, the site makes the name from `params.profileMode.title`. The last word is the family name. |
| `params.citation.journal` | Name after the title in the citation. If it is empty, the site uses the host name of `baseURL`. |
| `params.giscus` | giscus values (see section 5). |
| `params.analytics` | One key for each analytics provider (see section 5). |
| `cascade` | `build.render: never` and `build.list: local` for `/news/**` and `/pubs/**`. These items have no page of their own. |
| `markup.goldmark.extensions.passthrough` | Math delimiters: `$...$` and `\(...\)` inline, `$$...$$` and `\[...\]` block. |
| `markup.goldmark.renderer.unsafe` | `true`. Markdown files can contain HTML. |
| `markup.goldmark.parser.wrapStandAloneImageWithinParagraph` | `false`. `render-image.html` needs this value to make a figure. |
| `outputs.home` | `[HTML, RSS, JSON]`. The search page reads `/index.json`. |
| `pagination.pagerSize` | `10` posts on each page of the blog list. |

`cascade` uses `target`, because Hugo 0.171 has no `_target`. The site uses `locale`, because Hugo deprecated `languageCode`.

## 5. External services

### giscus

- `layouts/_partials/comments.html` renders the comment area. PaperMod `single.html` calls it if `comments` is true.
- The partial renders only on a blog post, and only if `repo`, `repoId`, `category`, and `categoryId` are set.
- giscus stores comments in GitHub Discussions of `params.giscus.repo`, in the category `params.giscus.category`.
- `mapping: pathname` connects a post to a discussion by its URL path. If a post gets a new file name, it loses its comments.
- `lightTheme` and `darkTheme` are the giscus themes for the two site themes.
- `discussionsUrl` and `contactEmail` supply the fallback line below the comment area.
- Switches: `comments` in a post, `params.comments`, and the four values in `params.giscus`.
- Preconditions on GitHub: Discussions is on, and the giscus app is installed on the repository.

### Umami and Baidu Tongji

- `extend_head.html` calls `analytics.html`. `analytics.html` does nothing unless `hugo.IsProduction` is true.
- `hugo server` uses the development environment, thus a local preview sends no analytics data.
- `params.analytics.umami` has `websiteId`, `scriptUrl`, and `domains`. An empty `websiteId` turns Umami off.
- `params.analytics.baidu.id` is empty. A value turns Baidu Tongji on.
- If a key in `params.analytics` has no partial, the build prints a warning.

### Umami click events

- A script in `extend_footer.html` sends an event to Umami for a click on an important link. `assets/js/cite.js` sends the cite events.
- The script does nothing if `window.umami` does not exist. Thus a local preview sends no events.

| Event | Click on | Data |
|---|---|---|
| `pub-link` | Paper, Code, Poster, or Website button of a publication, or the title link of the card (`type` is `Title`) | `title`, `type` |
| `pub-cite` | "Cite" button of a publication, and "Copy" in the dialog | `title`, `action` (`open` or `copy`) |
| `project-link` | Button of a project card or a project page | `title`, `label` |
| `social-link` | Social icon in the profile | `name` |

- To add an event, add a rule to the click handler in `extend_footer.html`.
### Pages CMS

- `.pages.yml` defines five entries: `blog`, `pubs`, `news`, `projects`, and `about`.
- It defines two media directories: `static/images` (output `/images`) and `content/pubs/preview`.
- `preview` of a publication is a text field. An image field would write a full path, not a file name.
- `settings.content.merge: true` keeps front matter keys that `.pages.yml` does not describe.
- Pages CMS does not edit `config.yml`. The CMS would remove the comments in the file.
- Precondition on GitHub: the Pages CMS GitHub app is installed on the repository.

### KaTeX stylesheet

- Hugo renders math to HTML at build time. The page needs only the KaTeX stylesheet.
- `extend_head.html` adds the stylesheet from jsDelivr only if the page has the `hasMath` flag.
- The version and the integrity hash are in `extend_head.html` (see section 9).

### Series of posts

- A blog post with `series: "Name"` is a part of the series "Name". The parts are in the sequence of `date`.
- If a series has 2 or more published parts, each part shows a box before the text: "Part 2 of 3 in the series Name".
  The box opens to a list of all parts and a link to the series page.
- At the end of the text, each part has links to the previous part and the next part.
  The PaperMod links to the previous post and the next post stay below these links.
  The PaperMod links go through all posts in the sequence of `date`.
- The series page `/series/<name>/` is a PaperMod list page. It shows the newest part first. The menu has no link to it.
- Hugo makes the URL and the title of the series page from the name. In the title, each word starts with a capital letter.
  The box in a post shows the name as the front matter has it.

### Mermaid diagrams

- A code block with the language `mermaid` in a post is a diagram. The browser draws it. The build does not.
- `layouts/_partials/mermaid.html` loads Mermaid `12.4.1` as an ES module from jsDelivr, only on a page with a diagram.
- The diagram uses the Mermaid theme `default` in light mode and `dark` in dark mode.
- On a narrow screen a diagram becomes smaller, to 75% of its size at most. Then its box scrolls.
- Without JavaScript or without a connection to jsDelivr, the page shows the source text of the diagram.

### Search engines and share cards

- PaperMod writes the description, the canonical URL, Open Graph tags, and X card tags in a production build.
- Hugo makes `sitemap.xml`. PaperMod makes `robots.txt`, which points to the sitemap.
- The default share image is `static/images/og-card.png` (1200 x 630 px). `scripts/og-card.html` is its source.
- `params.siteVerification.google` holds the Google Search Console code.
### Chinese posts

- The site has one language (English). A blog post can be in Chinese.
- `lang: zh` in the front matter of a post changes three things: `<html lang>`, the mark "中文" in the meta line, and the giscus language.
- The entry for readers who want only Chinese posts is the tag page `/tags/中文/`. The blog list has a link to it.
- `hasCJKLanguage: true` in `config.yml` makes Hugo count Chinese characters for the reading time and the summary.
### Statistics board

- The board is at the end of the home page. It has three panels: trend, top pages, and map.
- The browser reads the data. The build does not contact Umami.
- The requests, in sequence:
  1. `GET <apiBase>/share/<shareId>` gives `websiteId` and a temporary `token`.
  2. `GET <apiBase>/websites/<websiteId>/stats`, `/pageviews`, and `/metrics` give the data.
     Each request has the headers `x-umami-share-token: <token>` and `x-umami-share-context: 1`.
- The script keeps the results in `sessionStorage` for 10 minutes.
- The board has the `hidden` attribute at the start. The script shows the board after the first successful request.
- The script starts the requests when the visitor scrolls near the end of the page.
- If a request of the first load fails or takes more than 8 seconds, the board stays hidden. The other parts of the home page do not change.
- If a later change of the period fails, the board keeps the last data and shows a short message.
- The previous period is the same number of full days before the start of the period. If these two requests fail, the board shows no comparison.
- The numbers in the top pages panel and in the map are visitors. The trend panel shows page views.
- The day arithmetic is correct for a time zone with a fixed offset, such as `Asia/Singapore`.
- The Map panel loads `static/data/world-map.json` when a visitor opens it for the first time.
- The trend panel shows a bar for each day and a trend line. For 30 and 90 days the line is the mean of the last 7 days.
- The trend line shows only if 3 or more days of the selected period have page views. The days do not have to be consecutive.
  With fewer days, the board hides the line, its legend item, and its tooltip line. The bars and the axes stay.
- The top pages panel shows page titles, not paths. The partial writes a path-to-title table of all pages into the home page.
  A path that is not a page of the site shows as a path.
- The map is a dot grid of the land. It has no borders. One circle shows the visitors of one country or region.
- The 8 largest countries each get a colour (`--stats-c0` to `--stats-c7` in `stats-board.css`). The other countries are grey.
  The circle, the text label beside the circle, and the bar in the list use the same colour. `US` is always blue and `SG` is always violet.
- `scripts/build_world_map.py` makes `world-map.json` from Natural Earth data (public domain). Run it only to make the file again.
- Country names come from `Intl.DisplayNames` of the browser. If there is no name, the board shows the code.
- To turn the board off, set `params.statsBoard.shareId` to an empty value. Check 9 of `scripts/verify.sh` then fails. Change the check in the same change.

### View count of a blog post

- The meta line below the title of a blog post ends with the number of page views, for example "16 views".
- `assets/js/post-views.js` reads the number in the browser. It makes the same two requests as the statistics board:
  `GET <apiBase>/share/<shareId>`, then `GET <apiBase>/websites/<websiteId>/stats` with the parameter `path` of the post.
- The number is the page views of the last 180 days. The free Umami plan keeps data for 6 months.
  A note below the number says "Page views in the last 6 months". The script draws the note.
  The note shows while the pointer is on the number, while the number has the keyboard focus, and after a tap.
  `Escape` hides the note.
- The script keeps the number in `sessionStorage` for 10 minutes.
- If a request fails or the number is 0, the meta line does not change.
- A local preview shows the numbers of the published site.
- To turn the view count off, set `params.statsBoard.postViews` to `false`. Check 12 reads this value.

## 6. Deployment

`.github/workflows/deploy.yml` runs on a push to `main` and on a manual start (`workflow_dispatch`).

Job `build`:

1. Checkout the repository with the theme submodules.
2. Configure GitHub Pages (`actions/configure-pages`).
3. Download Hugo `HUGO_VERSION` (linux-amd64) from the Hugo releases and add it to the path.
4. Print the Hugo version.
5. Run `scripts/verify.sh`. If a check fails, the workflow stops here.
6. Run `hugo --gc --minify --baseURL <Pages base URL>/` with `HUGO_ENVIRONMENT=production` and `TZ=Asia/Singapore`.
7. Upload `public/` as the Pages artifact.

Job `deploy` publishes the artifact with `actions/deploy-pages`.
A new run waits for a run that is in progress. The workflow does not cancel a run that is in progress.

Version pins:

- Hugo: `HUGO_VERSION: 0.171.0` in the workflow. `CLAUDE.md` states the same version for the local computer.
- `themes/hugo-PaperMod`: submodule commit `1181196`.
- `themes/PaperMod-academic-patch`: branch `main`, submodule commit `692a195`.
- To see the pins, run `git submodule status`. A theme changes only if you commit a new submodule pointer.
- In GitHub "Settings" > "Pages", "Source" must be "GitHub Actions".

- The workflow runs `scripts/verify.sh` after it installs Hugo and before it builds the site.
  If a check fails, the workflow stops. GitHub Pages then keeps the last published version.
- If you turn off comments, analytics, or the statistics board, change the related check in the same change.
  If you do not, the check fails and the workflow does not publish the site.

### Weekly check of external links

`.github/workflows/links.yml` runs each Monday at 01:00 UTC (09:00 in Singapore) and on a manual start.
It does not publish the site.

1. Checkout the repository with the theme submodules.
2. Download Hugo `HUGO_VERSION` and build the site.
3. Run `python3 scripts/check_external_links.py public`. The output goes to the summary of the run.

- The script requests each external link of the build. It tries a link 3 times.
- `BROKEN`: status 404 or 410, or a host name that does not exist. The run fails.
- `NOT CHECKED`: the server refused the request, had an error, did not answer, or has a certificate that Python cannot verify.
  The run does not fail for these links.
- GitHub sends an email to the repository owner if a scheduled run fails.
- `HUGO_VERSION` is in `deploy.yml` and in `links.yml`. Keep the two values the same. Check 13 compares them.

## 7. Visual design

| To change | File |
|---|---|
| Colours, fonts, and spacing for the full site | `assets/css/extended/site.css`. Override the PaperMod variables there. |
| The PaperMod variables (read only) | `themes/hugo-PaperMod/assets/css/core/theme-vars.css` (`--gap`, `--radius`, `--theme`, `--primary`, `--main-width`, `--nav-width`, and others) |
| The font family (read only) | `themes/hugo-PaperMod/assets/css/core/reset.css`. Override `body { font-family }` in `site.css`. |
| Link colour in dark mode on patch pages | `--link-color` in `assets/css/extended/site.css` |
| Page widths | `assets/css/extended/custom.css`, part "Page widths" |
| Menu breakpoint for narrow screens | `assets/css/extended/custom.css`, `@media screen and (max-width: 860px)` |
| Blog post details (equations, tables, SVG images) | `assets/css/extended/blog.css` |
| Table of contents beside the text | `assets/css/extended/post.css`. The breakpoint (1340 px) is also in `assets/js/post-toc.js`. |
| Comment area | `assets/css/extended/comments.css` |
| Statistics board | `assets/css/extended/stats-board.css`. `--stats-series` is the colour of the bars and the map circles. |
| Project cards, buttons, and iframe box | `assets/css/extended/projects.css`. The grid changes at 600 px. |
| Home page, publication list, news list | Styles are in the patch (`academic_home.css`, `publications.css`, `publication_item.css`, `news.css`). Add overrides to `site.css`. The patch files load after `site.css`, thus an override needs a more specific selector (for example, a `.main` prefix). |

- Blog pages use the PaperMod width `--main-width` (720 px).
- The home page, the publication list, the news list, and the project list are 900 px wide.
- The header and the footer use `--nav-width` (1024 px).
- Dark mode uses the attribute `data-theme="dark"` on the `<html>` element. `params.defaultTheme` is `auto`.
- On a screen of 1340 px or more, the table of contents of a post is at the right of the text. It stays in view during scrolling.
  On a narrower screen it is above the text, as in PaperMod.
- A click on an image in a post opens the image in a dialog that fills the window. A second click shows the image at full size, if that is larger.
  An image in a link and an image in an element with the class `no-zoom` do not open the dialog.
- After a style change, check screenshots at 1280 px and 390 px, in light mode and dark mode.
  For the table of contents beside the text, also use 1440 px.

## 8. Verification

`scripts/verify.sh` builds the site and checks the output in `public/`.
It uses bash and the Python standard library. It does not use the network.
It prints one `PASS` or `FAIL` line for each check, then a `SUMMARY` line.
The exit code is not 0 if a check fails.

The script makes its extra builds in `.verify-tmp/` in the repository. Git ignores this directory.
The script deletes only the two literal paths `public` and `.verify-tmp`. It does not delete a path from a variable.
| # | Check | What it does |
|---|---|---|
| 1 | Production build | Deletes `public/`. Runs `hugo --gc --minify` in the production environment. Fails on an error. Prints the number of warnings. |
| 2 | Key pages | Makes sure that the main pages, `index.json`, and one or more blog posts are in `public/`. |
| 3 | Internal links | Runs `scripts/check_links.py public`. Each internal `href`, `src`, `poster`, `data-src`, and `srcset` target must be a file. |
| 4 | giscus scope | The giscus script is on one or more blog posts and on no other page. |
| 5 | giscus empty values | Builds with empty giscus values. No page contains giscus markup. |
| 6 | Analytics | The Umami script is in the production build and not in a development build. |
| 7 | Leftovers | No HTML file contains template placeholders or Hugo error text. |
| 8 | Math | Hugo rendered math in one or more blog posts. Only pages with math load the KaTeX stylesheet. |
| 9 | Stats board | The board markup is on the home page only. The home page loads the board script. A build with an empty `shareId` has no board. `static/data/world-map.json` has a correct structure. |
| 10 | Extras | If a publication has `bibtex`, the home page and the publication list have the BibTeX data and the cite script. No two publications have the same title. Each blog post in the build has the citation section, unless it sets `cite: false`. The share card image is in the build, and the home page and the blog posts have `og:image`. `404.html` is the site page. |
| 11 | Chinese posts | A post with `lang: zh` has `<html lang="zh-CN">`, the mark, and the tag `中文`. Other posts have no mark. If the build has a Chinese post, the blog list has the mark and `/tags/中文/` exists. |
| 12 | Post features | The home page lists the newest blog posts in "Recent Posts". The number is `params.homeRecentPosts`. Each blog post loads the post script file. A post with a `mermaid` code block has the diagram block and loads the Mermaid library. No other page loads the library. In a series of 2 or more parts, each part has the series box with the correct numbers, the series links, and a link to an existing series page. A post that is not in such a series has no box. A post shows the "updated" text if the day of `lastmod` is after the day of `date`, and not in other cases. Each link in "Related posts" is a different blog post in the build. The settings of the view count are on each blog post and on no other page, and not in a build with an empty `shareId`. |
| 13 | Tools | `scripts/check_external_links.py --list` finds one or more external links in the build. It does not use the network. `deploy.yml` and `links.yml` have the same `HUGO_VERSION`. |

`scripts/check_links.py` does not check external links. `scripts/check_external_links.py` checks them one time each week (see section 6).
Check 4 and check 6 fail if you turn giscus or Umami off in `config.yml`. Update the check in the same change.

To add a check:

1. Write a function `check_<name>` in `scripts/verify.sh`.
2. Call `pass "<n> <text>"` or `fail "<n> <text>"` one time in the function.
3. Add a call of the function before the `SUMMARY` lines at the end of the script.
4. Keep the check independent of the network and of visual details.

## 9. Known limits

- `index_profile_academic.html` of the patch calls `hugo.IsExtended`. Hugo 0.171 prints an INFO message for this call.
  The message shows only with `hugo --logLevel info`. The build has no warning.
  Before an upgrade to a Hugo version that removes the function, override the partial at site level.
- The patch repository has no license file. Do not copy patch code or patch example content into this repository.
  Use the patch only as a submodule.
- Pages CMS edits the body of a post in a rich-text editor. The editor can change math, footnotes, or code block options.
  After the first edit of a post with math in Pages CMS, examine the commit diff.
- The statistics board and the view count use the API of the Umami share page. This API has no public documentation.
  If Umami changes it, the board stays hidden and the posts show no view count. Then compare the requests of the share page with `assets/js/stats-board.js` and `assets/js/post-views.js`.
- The view count is not a total. It is the page views of the last 180 days, because the free Umami plan keeps data for 6 months.
  The number of an old post can decrease.
- The view count comes after the page is ready. On a narrow screen the meta line can then need one more line, and the text below moves down.
- The checks test the HTML that Hugo makes. They do not run JavaScript. They cannot find a fault in `cite.js`, in the click events, or in the post scripts.
- The table of contents beside the text uses the PaperMod structure `.post-single > details.toc`. PaperMod does not have this layout.
  If PaperMod changes the structure, the table of contents stays above the text. Without JavaScript it is closed at the start and has no mark.
- The "Cite" script finds a card by its title. Two publications must not have the same title.
- The "Cite" button of a publication needs JavaScript. `assets/js/cite.js` finds the cards by the patch class names
  `.publication-item`, `.publication-title`, and `.publication-links`. After an update of the patch, test the button.
- `layouts/baseof.html`, `layouts/blog/single.html`, `layouts/_partials/post_meta.html`, and `layouts/_partials/breadcrumbs.html` are also copies of PaperMod files with small changes.
  After an update of the PaperMod submodule, compare them with the new PaperMod files.
- The tag `中文` is a tag as the others. Thus "Related posts" of a Chinese post can show a different Chinese post that has no other tag in common.
- Only blog posts can be in Chinese. The menu, the dates, and labels such as "Table of Contents" stay in English.
  On a page that is not Chinese, Chinese text uses the Chinese fonts at the end of the font list of the site.
- If no published Chinese post remains (deleted, draft, or future date), `/tags/中文/` no longer exists. Then also delete the link to it in `content/blog/_index.md`.
- The "Recent Posts" section is at the end of the home page. The site cannot put it between two sections of the patch.
- Check 10 and check 11 find a post by its file name in `content/blog/posts/`. They do not test a post with `slug` or `url`, or a post that is a directory. A file name can have Chinese characters.
- Check 12 finds a post by its file name or by its directory name (`<name>/index.md`). It does not test a post with `slug` or `url`.
  Each test of check 12 uses the posts that have its feature. If no post has the feature, the test finds no fault.
- `layouts/_partials/header.html` and `footer.html` are copies of PaperMod files with small additions.
  After an update of the PaperMod submodule, compare them with the new PaperMod files.
- The blog list shows pagination links only if there are more posts than `pagination.pagerSize` (10).
- The KaTeX stylesheet version in `layouts/_partials/extend_head.html` must be the KaTeX version of Hugo.
  The current version is `0.18.4`. After a Hugo upgrade, do these steps:
  1. Run `hugo env` and read the line `github.com/KaTeX/KaTeX`.
  2. If the version is different, change `$katexVersion` in `extend_head.html`.
  3. Change `$katexIntegrity` to the SHA-384 hash of the new `katex.min.css`.
- The Mermaid version is in `layouts/_partials/mermaid.html` (`$mermaidVersion`). The script has no integrity hash.
  Mermaid loads the code of each diagram type from more files, and a hash of the first file does not cover them.
  The version is exact, and jsDelivr does not change the files of a published version.
- GitHub stops a scheduled workflow after 60 days with no activity in the repository. GitHub sends an email before that.
  To start the weekly link check again, open the workflow on the Actions tab and select "Enable workflow".
- The weekly link check cannot test a site that refuses automatic requests. Such a link is `NOT CHECKED`.
  The check does not test the Mermaid library URL, because that URL is in a script and not in a link.
- The default branch of the patch repository is `exampleSite`. The submodule follows the branch `main`.
- A publication, a news item, and the About text have no page of their own. The search page does not find them.
- The search index (`/index.json`) contains blog posts and project pages.

## 10. Decision log

Record each important decision after the initial build as a new row in this table.
The decisions of the initial build are in `docs/PLAN.md`.

| Date | Decision | Reason |
|---|---|---|
| 2026-12-03 | Check external links one time each week in a separate workflow, with a script that uses only the Python standard library. Fail only for links that are surely broken. | An external link can break at any time, not only at a push. A check in the deployment workflow would stop a deployment because of a different site. Many sites refuse automatic requests, thus a refusal is not a fault. |
| 2026-12-03 | Show the view count of a blog post as "16 views". A note that the page draws says "Page views in the last 6 months". | The free Umami plan keeps data for 6 months, thus a total is not possible. The owner selected the short text. The note was the `title` text of the browser at first. It did not show in Safari in the check by the owner, and a `title` text does not show on a touch screen. |
| 2026-12-03 | Take the "updated" date of a post from `lastmod` in the front matter, not from git (`enableGitInfo`). | With git dates, each small correction and each change of front matter by a tool shows the post as updated. The owner decides when a change is an update. |
| 2026-12-03 | Make `series` a Hugo taxonomy. Show the series box before the text with a site copy of PaperMod `single.html` for the blog section. | A taxonomy gives each series a list page with no more code. A reader who opens part 2 from a search engine must see at the start that there is a part 1. PaperMod has no hook before the text. |
| 2026-12-03 | Keep the PaperMod links to the previous post and the next post on a post that is a part of a series. | The series links go only through the parts of the series. The PaperMod links go through all posts by date. Without the PaperMod links, a reader cannot go from a part to the adjacent post that is not in the series. The owner selected this. |
| 2026-12-03 | Draw Mermaid diagrams in the browser with the ES module from jsDelivr, with an exact version and no integrity hash. | Hugo cannot draw Mermaid diagrams at build time, and the repository has no Node build chain. The one-file build of Mermaid is 5.7 MB. The ES module loads only the code of the diagram types on the page. |
| 2026-12-03 | Put the table of contents beside the text with CSS and a script. Do not override `toc.html` of PaperMod. | One more copy of a PaperMod file needs a comparison after each PaperMod update. The CSS and the script fail safely: the table of contents then stays above the text. |
| 2026-12-03 | Put the "Recent Posts" section at the end of the home page, after the sections of the patch. | The home page template is in the patch, thus the site cannot put a section between two patch sections. The owner accepted this position. A script that moves the section makes the page jump. |
| 2026-12-03 | Run `scripts/verify.sh` in the deployment workflow before the build. | A push with a fault must not replace the published site. |
| 2026-12-03 | Support Chinese blog posts in the one-language site with `lang: zh` and the tag `中文`. Do not use the multilingual mode of Hugo. | The owner selected this. The multilingual mode needs two copies of the profile and the menu, and the patch has English headings in its templates. |
| 2026-12-03 | Add the "Cite" button of a publication with a script, not with a template override. | The card template is in the patch. The patch has no license file. |
| 2026-12-03 | Draw the trend line only if 3 or more days of the selected period have page views. | With 1 or 2 days of data, the line lies on the baseline and looks like an error. The owner confirmed this rule. |
| 2026-12-02 | Read the statistics in the browser from the Umami share API. | The free Umami plan has no API key. The share page cannot go into an iframe (`X-Frame-Options: SAMEORIGIN`). The share API permits cross-origin requests. Risk: the API is not documented. |
| 2026-12-02 | Call the statistics board from `footer.html`, on the home page only. | The home page template is in the patch. The patch has no license file, thus a copy in this repository is not safe. |
| 2026-12-02 | Draw the map as a dot grid of the land with one circle for each country or region. Do not draw borders. | The owner selected this design. The land grid comes from `ne_110m_land`. The positions come from the label point columns of `ne_10m_admin_0_countries`. The script does not use country shapes. |
| 2026-12-02 | Use the fixed time zone `Asia/Singapore` for the days in the board. | The owner selected this. All visitors then see the same numbers for one day. |
