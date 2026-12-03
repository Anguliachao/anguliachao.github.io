# anguliachao.github.io

## What this is

This repository is a personal academic homepage and blog.
It is a static site that Hugo v0.171.0 builds.
GitHub Pages serves the site at https://anguliachao.github.io/.
The home page shows a profile, selected publications, news, experience, and awards.
The site also has a publication list, a project list, a blog, an archive, a search page, and tags.

All content is Markdown, YAML, and images in this repository.
For your content, change only `config.yml` and the files in `content/`, `static/`, and `assets/images/`.
`docs/DESIGN.md` describes how the site works.

## Local preview

1. Install Hugo v0.171.0 (standard edition). On macOS, run `brew install hugo`. Then run `hugo version` and make sure that it shows v0.171.0.
2. Clone the repository with the theme submodules:
   `git clone --recurse-submodules git@github-personal:Anguliachao/anguliachao.github.io.git`
3. If the `themes/` directories are empty, run `git submodule update --init --recursive`.
4. Run `hugo server` in the repository directory.
5. Open http://localhost:1313 in a browser.

The page reloads when you save a file.
`github-personal` is an SSH host alias. See "Set up on a new machine".
`hugo server` does not show drafts. To see drafts, run `hugo server --buildDrafts`.
`hugo server` does not load analytics scripts.

## Set up on a new machine

Do these steps one time on each computer.

1. Install Hugo v0.171.0 (standard edition). On macOS, run `brew install hugo`.
2. Run `hugo version`. Make sure that the output shows `v0.171.0`.
3. Make sure that an SSH key of the GitHub account Anguliachao is on this computer.
   If there is no key, create one with `ssh-keygen -t ed25519`. Then add the public key at https://github.com/settings/keys.
4. Add the SSH host alias `github-personal` to `~/.ssh/config`. Use the path of your key file:

   ```
   Host github-personal
       HostName github.com
       User git
       IdentityFile ~/.ssh/id_ed25519_personal
       IdentitiesOnly yes
   ```

5. Run `ssh -T git@github-personal`. Make sure that the output contains `Hi Anguliachao!`.
6. Clone the repository with the theme submodules:
   `git clone --recurse-submodules git@github-personal:Anguliachao/anguliachao.github.io.git`
7. Go into the repository directory: `cd anguliachao.github.io`.
8. If the `themes/` directories are empty, run `git submodule update --init --recursive`.
9. Set the commit identity for this repository only (do not use `--global`):
   `git config user.name "Anguliachao"`
   `git config user.email "Anguliachao@users.noreply.github.com"`
10. Run `git config user.email` and `git remote -v`. Make sure that both show the account Anguliachao.
11. Run `scripts/verify.sh`. Make sure that the last line of the output says `0 failed`.

`scripts/verify.sh` needs `hugo`, `bash`, and `python3`. It does not need a network connection.
If a check fails on a new clone, first compare the Hugo version with step 2.

## Blog posts

A blog post is one Markdown file in `content/blog/posts/`.
The file name without `.md` is the last part of the URL: `/blog/posts/<name>/`.
You can add, edit, or delete a blog post in three ways.

### Front matter of a blog post

| Field | Meaning |
|---|---|
| `title` | Title of the post. |
| `date` | Publication date. The site does not show a post with a future date. |
| `lastmod` | Date of a later change, as `YYYY-MM-DD`. The post then shows "(updated <date>)" after its date. Leave it empty for a new post. |
| `draft` | `true` keeps the post unpublished. Set `false` to publish it. |
| `author` | Author name below the title. |
| `tags` | List of tags, for example `["math", "tools"]`. |
| `series` | Name of a series, for example `"Light field notes"`. Leave it empty for a post that is not in a series. |
| `summary` | Text for the blog list. If it is empty, Hugo uses the start of the post. |
| `ShowToc` | `true` shows the table of contents. |
| `TocOpen` | `true` opens the table of contents by default. |
| `comments` | `false` turns comments off for this post. |
| `cite` | `false` removes the citation section at the end of the post. |
| `lang` | `zh` for a post in Chinese. |

### Way 1: command line

1. Run `hugo new content blog/posts/<name>.md`. Hugo fills the front matter from `archetypes/blog.md`.
2. Open `content/blog/posts/<name>.md` and write the post below the front matter.
3. Run `hugo server --buildDrafts` and check the post at http://localhost:1313/blog/.
4. Set `draft: false` in the front matter.
5. Do the steps in "Verify" and "Publish".

To edit a post, change its file. Then do the steps in "Verify" and "Publish".
To delete a post, delete its file. Then do the steps in "Verify" and "Publish".

### Way 2: GitHub web editor

1. Open https://github.com/Anguliachao/anguliachao.github.io/tree/main/content/blog/posts.
2. To add a post, select "Add file" > "Create new file". Give the file a name that ends in `.md`.
3. Copy the front matter of an existing post into the new file. Change the values.
4. To edit a post, open its file and select the pencil icon.
5. To delete a post, open its file and select "..." > "Delete file".
6. Select "Commit changes" and commit to `main`.

Each commit to `main` publishes the site.

### Way 3: Pages CMS

1. Open https://app.pagescms.org and sign in with the GitHub account.
2. Select the repository `Anguliachao/anguliachao.github.io` and the branch `main`.
3. Select "Blog posts".
4. To add a post, select the button that adds an entry. Fill in the fields.
5. To edit a post, select it in the list and change the fields.
6. To delete a post, open the menu of the entry and select the delete command.
7. Clear "Draft (not published)" when the post is ready.
8. Save. Pages CMS commits the change to `main`, and the commit publishes the site.

Pages CMS also has the collections "Publications", "News", "Projects", and "About text (home page)".
Upload images in "Media". `.pages.yml` defines the collections and the fields.
Pages CMS cannot edit `config.yml`.

After a change in the GitHub web editor or in Pages CMS, run `git pull` in the local copy.

### A series of posts

1. Select a name for the series, for example `Light field notes`.
2. Put `series: "Light field notes"` in the front matter of each post of the series. Use the same name in each post.
3. Make sure that the dates of the posts are in the sequence of the parts. The oldest post is part 1.

- A series with 2 or more published posts shows a box at the start of each post, and links to the previous part and the next part at the end.
- Each series has a page at `/series/<name>/`. The box has a link to it.
- The two English placeholder posts are the series "Writing on this site".

### Related posts and the updated date

- The end of a post shows up to 3 "Related posts". These are the posts with the most tags in common. Use the same tags for posts on the same subject.
- After an important change of a published post, set `lastmod` in its front matter to the date of the change.
  The post then shows "(updated <date>)" below its title. The date must be a later day than `date`.

### Table of contents

- A post shows a table of contents if `ShowToc` is `true`.
- On a wide screen (1340 px or more) the table of contents is at the right of the text. It marks the current section.
- On a narrower screen it is above the text. `TocOpen: true` opens it at the start.

### A post in Chinese

1. Create the post as usual.
2. Set `lang: zh` in the front matter.
3. Add `中文` to `tags`.
4. Write `title`, `summary`, and the body in Chinese.

The post then shows the mark "中文" in the blog list. The page uses Chinese fonts and spacing.
`/tags/中文/` lists all posts in Chinese. `content/blog/posts/zhongwen-shili.md` is an example.

If no published post in Chinese remains (deleted, draft, or future date), also delete the line with the link `/tags/中文/` in `content/blog/_index.md`.
Without a published Chinese post, that tag page does not exist, and `scripts/verify.sh` finds a broken link.
### Citation section of a post

Each post ends with a "Citation" section. It has a text citation and a BibTeX entry.
The site makes both from the title, the date, and the URL of the post.

- The author name comes from `params.profileMode.title` in `config.yml`, in the form "Last, First".
- If that form is wrong for your name, set `params.citation.author`.
- To remove the section from one post, set `cite: false` in its front matter.
## Publications, news, and projects

### Add a publication

1. Run `hugo new content pubs/<year>-<name>.md`. Hugo uses `archetypes/pubs.md`.
2. Fill in `title`, `date`, and `authors`. The list shows the year of `date`.
3. Fill in the optional fields that apply: `venue`, `abbr`, `award`, `topics`, and the link fields.
4. The link fields are `full_text`, `html`, `code`, `poster`, and `website`.
5. To mark authors, put their names in `equal_contributors` or `corresponding_authors`.
6. To show the publication on the home page, set `selected: true`.
7. Put the thumbnail file in `content/pubs/preview/`.
8. Set `preview` to the file name only, for example `preview: "my-paper.png"`.
9. Write a one-line description below the front matter.

The author name that is equal to `params.profileMode.nameInPub` in `config.yml` is bold.
The publication list at `/pubs/` groups publications by `topics` or by year.
A publication has no page of its own.

To add a "Cite" button to a publication, add the field `bibtex` to its front matter:

```yaml
bibtex: |
  @InProceedings{Key_2026,
      author = {...},
      title  = {...}
  }
```

Copy the entry from the official source (for example CVF Open Access, DBLP, or arXiv). Do not change its text.
Indent each line of the entry by two spaces. A publication without `bibtex` has no button.
### Add a news item

1. Run `hugo new content news/<yyyy-mm-dd>-<name>.md`. Hugo uses `archetypes/news.md`.
2. Set `date`.
3. Write the news text below the front matter. Keep it short.

The home page shows the 5 newest news items. `/news/` shows all news items.
The site does not show the `title` of a news item.

### Add a project

1. Run `hugo new content projects/<name>.md`. Hugo uses `archetypes/projects.md`.
2. Fill in `title`, `date`, and `summary`. The card and the project page show `summary`.
3. Put the card image in `static/images/projects/`. Set `image` to `/images/projects/<file>`.
4. Set `weight`. A project with a small number comes first.
5. Add one `links` entry for each button. Each entry has a `label` and a `url`.
6. Write the description below the front matter.
7. Set `draft: false`.

To add a static demo that this repository hosts:

1. Create `static/demos/<name>/index.html`. Put the other files of the demo in the same directory.
2. Add a `links` entry with the `url` `/demos/<name>/`.

`static/demos/starfield/` and `content/projects/starfield-demo.md` are an example.
Hugo copies the demo files as they are. A demo needs no build step.

To embed a demo that a different server hosts:

1. Set `embed` to the full URL of the demo. The project page shows the URL in an iframe.
2. If the other server does not permit an iframe, remove `embed`. Add a `links` entry as an alternative.

`content/projects/external-demo.md` is an example.

## Where to change personal data

| Item | File | Field or location |
|---|---|---|
| Name | `config.yml` | `title`, `params.author`, `params.profileMode.title`, `params.profileMode.nameInPub`, `params.profileMode.imageTitle`, `params.description` |
| Position | `config.yml` | `params.profileMode.subtitle` |
| Affiliation | `config.yml` | `params.profileMode.affiliation` |
| Email | `config.yml` | `params.profileMode.email`, and the `email` entry in `params.socialIcons` |
| Avatar | `assets/images/avatar.png` | Replace the file. `params.profileMode.imageUrl` is the path below `assets/`. |
| Avatar size | `config.yml` | `params.profileMode.imageWidth`, `params.profileMode.imageHeight` |
| Bio | `content/about.md` | Text below the front matter. Do not change the front matter. |
| Experience | `config.yml` | `params.profileMode.experience`: a list of `period` and `description` |
| Awards | `config.yml` | `params.profileMode.awards`: a list of `year`, `name`, and `organization` |
| Social links | `config.yml` | `params.socialIcons`: a list of `name` (icon), `title`, and `url` |
| Menu | `config.yml` | `menu.main` |
| Number of posts in "Recent Posts" on the home page | `config.yml` | `params.homeRecentPosts`. `0` removes the section. |
| Default author in Pages CMS | `.pages.yml` | `default` of the `author` field in the `blog` collection |
| Author of existing posts | `content/blog/posts/*.md` | `author` |

The two placeholder posts still use the name `Your Name`.

## Math and images in blog posts

### Math

Hugo renders math when it builds the site. The browser needs no math script.

| To write | Use | Example |
|---|---|---|
| Inline math | `$...$` or `\(...\)` | `$e^{i\pi} + 1 = 0$` |
| Block math | `$$...$$` or `\[...\]` | `$$ \int_0^1 x^2 \, dx = \frac{1}{3} $$` |
| A dollar sign in text | `\$` | `The price is \$5.` |

- If the first paragraph of a post has math, fill in `summary` in the front matter.
- If a formula has an error, the build fails. The error message gives the file and the line.
- `content/blog/posts/markdown-and-math-showcase.md` has examples of all elements.

### Images

1. Put the image file in `static/images/`, for example `static/images/blog/figure.png`.
2. Refer to the image with a path that starts with `/images/`.

Example: `![Alternative text](/images/blog/figure.png "Caption text")`

### Diagrams

- To add a diagram, write a code block with the language `mermaid`. The syntax is on https://mermaid.js.org/.
- The browser draws the diagram. It needs JavaScript and a connection to `cdn.jsdelivr.net`.
- `content/blog/posts/markdown-and-math-showcase.md` has an example.
- If a diagram has a syntax error, the page shows an error picture in its place. The build does not fail.

### Image zoom

- A click on an image in a post opens the image in a large view. A second click shows it at full size, if that is larger.
  If full size is not larger, the second click closes the large view.
- To close the large view, click the background, press Escape, or click the "Close" button.
- An image that is a link does not open the large view.
- To exclude an image, put it in an HTML element with the class `no-zoom`: `<div class="no-zoom">` + image + `</div>`.

## Comments (giscus)

giscus stores the comments in GitHub Discussions of this repository.
Only blog posts have a comment area.
The values are in `config.yml` below `params.giscus`.
The four necessary values are `repo`, `repoId`, `category`, and `categoryId`.

To get the values again:

1. Make sure that Discussions is on: repository "Settings" > "General" > "Features" > "Discussions".
2. Make sure that the giscus app is installed on the repository: https://github.com/apps/giscus.
3. Open https://giscus.app.
4. Type the repository name `Anguliachao/anguliachao.github.io`.
5. Select the mapping "pathname" and the category "Announcements".
6. Copy `data-repo-id` to `params.giscus.repoId`.
7. Copy `data-category-id` to `params.giscus.categoryId`.

To turn comments off:

- For one post: set `comments: false` in the front matter of the post.
- For all posts: set `params.comments` to `false`, or set `params.giscus.repo` to `""`.

## Analytics (Umami)

The values are in `config.yml` below `params.analytics.umami`.
`websiteId` is the ID of the site. `scriptUrl` is the URL of the tracking script.
`domains` limits tracking to the host names in the list.
Analytics scripts load only in a production build. The deployment workflow makes a production build.

To get the values again:

1. Sign in to Umami Cloud at https://cloud.umami.is.
2. Select "Websites".
3. Select "Edit" for the site.
4. Copy "Website ID" to `params.analytics.umami.websiteId`.
5. Read the tracking code. Copy the value of `src` to `params.analytics.umami.scriptUrl`.

To turn Umami off, set `params.analytics.umami.websiteId` to `""`.

`params.analytics.baidu.id` is a reserved switch for Baidu Tongji. It is empty, thus Baidu Tongji is off.
To turn Baidu Tongji on, set `params.analytics.baidu.id` to the ID of the site.

### Click events

The site sends an event to Umami for a click on these links: the buttons of a publication (Paper, Code, Cite),
the buttons of a project, and the social icons. Read the numbers in Umami Cloud on the "Events" page of the website.
A local preview sends no events.
### Public statistics link

The footer has a "Site stats" link. It opens the public Umami share page.

1. To get the URL again, open the website settings in Umami Cloud. Turn on "Share URL". Copy the URL.
2. Put the URL in `params.footer.text` in `config.yml`.
3. To remove the link, delete `params.footer.text`.

### Statistics board on the home page

The end of the home page shows a board with three panels: trend, top pages, and map.
The browser reads the data from the Umami share page API. The board uses the same share URL as the footer link.

- The values are in `params.statsBoard` in `config.yml`.
- If Umami gives no data, the board does not show. The other parts of the home page do not change.

To change the share URL:

1. Open the website settings in Umami Cloud. Turn on "Share URL". Copy the URL.
2. Put the last part of the URL in `params.statsBoard.shareId`.
3. Put the full URL in `params.statsBoard.shareUrl` and in `params.footer.text`.
4. Open the share URL in a browser. Look at the address after the redirect, for example `https://cloud.umami.is/analytics/us/share/...`.
5. If the part before `/share/` is different from `params.statsBoard.apiBase` without `/api`, change `apiBase`.

To turn the board off, set `params.statsBoard.shareId` to `""`.
Check 9 of `scripts/verify.sh` then fails, because it looks for the board. Change that check in the same change.

### View count of a blog post

- A blog post shows its page views below the title, for example "16 views". The number is for the last 6 months.
- To see a note about the 6 months, put the pointer on the number or tap the number.
- The number comes from Umami. A new post shows no number before its first visit.
- To turn it off, set `params.statsBoard.postViews` to `false` in `config.yml`.

## Share card and search engines

A link to the site shows a card with an image on social platforms. The default image is `static/images/og-card.png`.

To change the text of the image:

1. Change the text in `scripts/og-card.html`.
2. Open the file in a browser window of 1200 x 630 px and take a screenshot. Or ask Claude Code to make the image again.
3. Save the screenshot as `static/images/og-card.png`.

To use a different image for one post, set `cover.image` in its front matter.
A platform keeps an old image for some time. A new image does not show immediately.

To verify the site in Google Search Console:

1. Open https://search.google.com/search-console and add the property `https://anguliachao.github.io/` (type "URL prefix").
2. Select the verification method "HTML tag". Copy the value of `content`.
3. Put the value in `params.siteVerification.google` in `config.yml`. Publish the site.
4. Select "Verify" in Search Console.
5. Open "Sitemaps" and submit `sitemap.xml`.
## Verify

1. Run `scripts/verify.sh`.
2. Make sure that each line starts with `PASS`.
3. Make sure that the last line of the output says `0 failed`.

The script builds the site into `public/` and checks the result. It does not use the network.
If a line starts with `FAIL`, correct the problem before you publish.

## Weekly check of external links

GitHub checks the external links of the site each Monday (workflow "Check external links").

- If a link is broken, the run fails and GitHub sends you an email.
- To see the result, open https://github.com/Anguliachao/anguliachao.github.io/actions/workflows/links.yml and open the newest run.
  The summary of the run lists the links that are `BROKEN` and the links that are `NOT CHECKED`.
- `BROKEN`: the page does not exist. Correct or remove the link in the content file, then publish.
- `NOT CHECKED`: the server gave no result. Many sites refuse automatic requests. Open the link in a browser if you are not sure.
- To start a check at any time, open the workflow page and select "Run workflow".
- To run the check on your computer: run `hugo --gc --minify`, then `python3 scripts/check_external_links.py public`.
- GitHub stops the weekly schedule after 60 days with no change in the repository. To start it again, open the workflow page and select "Enable workflow".

## Publish

A push to `main` publishes the site.

1. Run `git status` and `git diff` to see the changes.
2. Run `git add <files>`.
3. Run `git commit -m "<message>"`. Write the message in English, in the imperative mood.
4. Run `git push origin main`.

The remote is `git@github-personal:Anguliachao/anguliachao.github.io.git`.
The workflow `.github/workflows/deploy.yml` builds the site and deploys it to GitHub Pages.
A deployment usually takes a few minutes.

To check the deployment:

1. Open https://github.com/Anguliachao/anguliachao.github.io/actions.
2. Make sure that the newest run of "Deploy site to GitHub Pages" has a green mark.
3. As an alternative, run this command and read `status` and `conclusion` of the first run:
   `curl -s "https://api.github.com/repos/Anguliachao/anguliachao.github.io/actions/runs?per_page=3"`
4. If a run fails, open the run and read the log of the failed step.
5. Open https://anguliachao.github.io/ and make sure that the change is there.

### If the deployment stops at the step "Verify"

The workflow runs `scripts/verify.sh` before it builds the site. If a check fails, the site keeps the last published version.

1. Open the failed run on the Actions tab. Open the step "Verify". Read the `FAIL` lines.
2. Run `scripts/verify.sh` in the local copy. Correct the fault.
3. Commit and push again.

If you turned off comments, analytics, or the statistics board on purpose, change the related check in `scripts/verify.sh`.
## First-time setup

Do these steps one time for the repository on GitHub.

1. Open repository "Settings" > "Pages". Set "Source" to "GitHub Actions".
2. Turn on Discussions: "Settings" > "General" > "Features" > "Discussions".
3. Install the giscus app on the repository: https://github.com/apps/giscus.
4. Open https://app.pagescms.org and sign in with GitHub.
5. Install the Pages CMS GitHub app on the repository when Pages CMS asks for it.
6. Add the site in Umami Cloud with the domain `anguliachao.github.io`.

This repository is public. Do not put secrets in it.
The giscus IDs and the Umami website ID are public values.
