# CLAUDE.md — anguliachao.github.io

## Project
This is a personal academic homepage and blog.
It is a static Hugo site. It deploys to GitHub Pages at https://anguliachao.github.io/.
There is no backend and no database. All content is Markdown, YAML, and images in this repository.

## Language
- Write all repository content in English. This includes Markdown documents, code comments, commit messages, placeholder content, and UI text.
- Talk to me in Simplified Chinese. This includes plans, progress reports, questions, and approval requests.
- This rule applies to content that you write. If I write a blog post in Chinese, keep it in Chinese.

## Stack and environment
- Hugo v0.171.0. Use the standard edition. Hugo has no extended edition since v0.170. Local machine: macOS, Hugo from Homebrew.
- Themes are git submodules:
  - `themes/hugo-PaperMod` (base theme), pinned at commit `1181196`
  - `themes/PaperMod-academic-patch` (academic homepage patch), branch `main`, pinned at commit `692a195`
- Theme order in `config.yml`: `[PaperMod-academic-patch, hugo-PaperMod]`.
- Template directories use the new names: `layouts/_partials` and `layouts/_markup`. An override must have the same path as the theme file.
- Languages: Go templates (`layouts/`), Markdown (`content/`), YAML (`config.yml` and front matter), CSS (`assets/css/extended/`), and a small amount of plain JavaScript.
- Do not add a Node build chain or npm dependencies. Install temporary tools (for example, Playwright) in a temporary directory outside the repository.
- Deployment: `.github/workflows/deploy.yml` (GitHub Actions). A push to `main` builds and publishes the site.
- `HUGO_VERSION` in `deploy.yml` and in `links.yml` pins the Hugo version. Keep the two values the same as the local version.
- The KaTeX stylesheet version in `layouts/_partials/extend_head.html` must match the KaTeX version that `hugo env` prints.

## Commands
- Preview: `hugo server`, then open http://localhost:1313
- Production build: `hugo --gc --minify`
- Preview with drafts: `hugo server --buildDrafts`
- New content from an archetype: `hugo new content blog/posts/<name>.md` (also `pubs/`, `news/`, `projects/`)
- Get themes: `git submodule update --init --recursive`
- Show the theme pins: `git submodule status`
- Verify the site: `scripts/verify.sh` (prints one PASS or FAIL line for each check, and a summary)
- Check external links (uses the network): `hugo --gc --minify`, then `python3 scripts/check_external_links.py public`
- Test the SSH connection: `ssh -T git@github-personal` (expected output contains `Hi Anguliachao!`)
- Check the latest deployment (public API, no login):
  `curl -s "https://api.github.com/repos/Anguliachao/anguliachao.github.io/actions/runs?per_page=3"`
  Read the `status` and `conclusion` fields. For failed steps, read the `jobs_url` of the run.

## Directory layout
- `config.yml`: site settings, menu, social links, homepage profile (`params.profileMode`), comments, and analytics.
- `content/about.md`: homepage bio.
- `content/pubs/`: one file for each publication. `selected: true` shows it on the homepage. Thumbnails are in `content/pubs/preview/`.
- `content/news/`: one file for each news item.
- `content/blog/posts/`: blog posts. `draft: true` keeps a post unpublished.
- `content/projects/`: projects.
- `content/archives.md` and `content/search.md`: the Archive page and the Search page.
- `archetypes/`: front matter templates for `hugo new content` (`blog.md`, `pubs.md`, `news.md`, `projects.md`).
- `layouts/_partials/`, `layouts/_markup/`, and `assets/css/extended/`: site-level overrides and additions.
- `layouts/projects/`: list and single templates of the projects section.
- `assets/images/avatar.png`: the avatar (`params.profileMode.imageUrl`).
- `static/`: files that Hugo copies as they are.
  - `static/images/`: images for blog posts and projects. Refer to them as `/images/...`.
  - `static/demos/<name>/`: front-end demos. The URL is `/demos/<name>/`.
- `scripts/verify.sh` and `scripts/check_links.py`: checks of the built site.
- `scripts/check_external_links.py` and `.github/workflows/links.yml`: weekly check of external links. It does not block a deployment.
- `.pages.yml`: Pages CMS configuration. Keep its fields the same as the archetypes.
- `.github/workflows/deploy.yml`: build and deployment workflow.
- `README.md`: instructions for the site owner.
- `.claude/settings.json`: shared permission rules (ask before `git commit` and `git push`; deny force push, global git configuration, and `gh`). `.claude/settings.local.json` is for one computer only. Git ignores it.
- `layouts/_partials/stats_board.html`, `assets/js/stats-board.js`, `static/data/world-map.json`: statistics board on the home page. See `docs/DESIGN.md`, section 5.
- `layouts/baseof.html`, `layouts/404.html`, `assets/js/cite.js`, `scripts/og-card.html`: see the override table in `docs/DESIGN.md`, section 2.
- `layouts/_partials/home_recent_posts.html`: "Recent Posts" section of the home page.
- `assets/js/post-*.js`, `assets/css/extended/post.css`: reading aids of a post page. `extend_head.html` loads the scripts as one file.
- `layouts/_markup/render-codeblock-mermaid.html`, `layouts/_partials/mermaid.html`: Mermaid diagrams. The Mermaid version is in `mermaid.html`.
- `layouts/blog/single.html`, `layouts/_partials/series.html`: single template of a blog post, and the series box.
- `docs/DESIGN.md`: how the site works now. Read it before a change to structure, layout, or configuration.
- `docs/PLAN.md`: plan, decision log, and review results of the initial build. This is an archive. Do not update it after the initial build.

## Rules
- Do not change files in `themes/`. To change theme behavior, put a file with the same path in `layouts/` or `assets/`.
- When you add content, use the same front matter fields as existing files of the same type.
- Before a change, decide how to verify it. If the change adds behavior that a script can check, add the check to `scripts/verify.sh` first.
- After a change, run `scripts/verify.sh`. Report completion only when all checks pass.
- If a change makes an existing check wrong or out of date, update or remove that check in the same change. Tell me which checks you changed and why. Do not weaken a check only to make it pass.
- Keep `scripts/verify.sh` small. Check only stable behavior that a script can decide. Do not check visual details. Use screenshots for visual details.
- `scripts/verify.sh` uses shell or Python only. It checks the local build. It does not need a network connection.
- If you change the architecture, a theme override, a custom configuration parameter, or the content model, update `docs/DESIGN.md` in the same change.
- Never run `rm -rf` (or `rm -r`, `rm -fr`) on a path built from variables, or on any path outside the repository or a temporary directory.
- Delete only explicit, literal paths (absolute or relative) inside the repository or a temporary directory. Scripts in this repository follow the same rule.
- Before you run any `rm -rf`, `rm -r`, or `rm -fr` command, show me the exact command and wait for my approval.
- This repository is public. Do not write secrets, tokens, or private information into it. The giscus and Umami IDs are public values. You can put them in `config.yml`.

## Git and GitHub
- Use only the personal GitHub account Anguliachao.
- Remote: `git@github-personal:Anguliachao/anguliachao.github.io.git`. The SSH host alias `github-personal` uses the personal key. The passphrase is in the macOS keychain.
- Do not use `gh`. It can be signed in to a different account.
- Before you start work, run `git config user.email`, `git remote -v`, and `ssh -T git@github-personal`. If any of them does not show the personal account, stop and tell me.
- Do not change global git configuration. Do not change `~/.ssh/`.
- You must get my explicit approval before each `git commit` and each `git push`. Do this every time:
  1. Show me, in Chinese, a short summary of the changes.
  2. Show the exact commands that you will run.
  3. Stop. Ask me for approval in the chat.
  4. Wait for my reply. Run the commands only if I reply "同意".
  5. If I ask for changes, make them. Then start again at step 1.
- My approval covers only the commands that you showed. If the commands change, ask again.
- Ask for the commit and the push separately.
- The permission prompt from `.claude/settings.json` is an additional check. The rules match the start of a command, thus they do not catch all forms. It does not replace my approval in the chat. If no permission prompt appears, still do steps 1 to 4.
- Commit messages use the Conventional Commits format: `<type>: <subject>`.
  - Write the subject in English, in the imperative mood. Start it with a lowercase letter. Use 72 characters or fewer.
  - Types: `feat` (new function), `fix` (correction), `docs` (documentation), `content` (blog posts, publications, news, projects), `style` (style only), `refactor`, `ci` (deployment workflow), `chore` (other work, for example a theme update or `.gitignore`).
  - For a small change, write the subject line only.
  - For a large change, add an empty line, then a body of 3 to 5 list items.
  - Example: `feat: add blog list layout`.
- If `git push` fails with an authentication error, stop. Show me the error and do not retry with a different method.
- Never force push. Never rewrite pushed history.

## Way of working
- For a large task, start in plan mode. Wait for my approval of the plan. After approval, work without stopping.
- During work, stop only in these cases:
  1. Before `git commit` or `git push`.
  2. The git or SSH identity is not the personal account.
  3. A step that only I can do (for example, a setting on a website).
  4. A decision that you cannot make yourself and that is costly to get wrong.
- When you stop for a step that only I can do, tell me in Chinese:
  1. What I must do and why.
  2. Numbered steps, one action in each step.
  3. What I must send back to you.
  If you can continue with a placeholder, continue and give me the steps at the end.
- Make implementation decisions yourself. Record important decisions in a "Decision log" section. During the initial build, use `docs/PLAN.md`. After the initial build, use `docs/DESIGN.md`.
- Use the available skills and subagents.
- After a large change, ask a subagent that did not do the work to review it. The reviewer must:
  1. Run `scripts/verify.sh`.
  2. Compare the change with the requirements.
  3. Check the code and the screenshots.
  4. Report the issues that it finds.
  Fix the issues. Then run `scripts/verify.sh` again.
- After a change to page style or layout, check it with Playwright screenshots:
  1. Ask a subagent to look at the screenshots. Do not look at them in the main session.
  2. The subagent reports the result in text only.
  3. Take viewport (first screen) screenshots. If you must check one part, take a screenshot of that element only. Do not take full-page screenshots.
  4. Use desktop width (1280 px) and mobile width (390 px), in light mode and dark mode. Check only the pages that the change affects.
  5. After a fix, take screenshots again only of the pages that the fix affects.

## Context use
- Read a file only when the current task needs it. Do not read all documents at the start of a session.
- Read `docs/DESIGN.md` only before a change to structure, layout, or configuration. Read only the sections that the change needs.
- Do not read `docs/PLAN.md` unless I ask. It is an archive.
- Read `README.md` only when you change it or when I ask about it.
- Do not read files in `themes/` in full. Search first (for example, with `grep`). Then read only the part that you need.
- Do not show long command output. Show only errors and a short summary. For example, pipe `hugo` output through `tail`.
- Give each subagent only the files and facts that its task needs.
- After you look at a screenshot, write the result in text. Do not open the same screenshot again.

## Documentation style (README, docs/, and this file)
These rules follow the principles of ASD-STE100 Simplified Technical English:
- Write one instruction or one fact in each sentence.
- Keep procedure sentences to 20 words or fewer. Keep descriptive sentences to 25 words or fewer.
- Write procedures as numbered steps. Start each step with a verb in the imperative.
- Put the condition before the instruction: "If X, do Y."
- Use the active voice and simple tenses.
- Use one term for one thing. For example, always write "front matter".
- Put commands, paths, and field names in code format.
