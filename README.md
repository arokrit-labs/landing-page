# Arokrit Labs

Independent Research & Engineering. Canonical domain: https://arokrit.org.

Visual wordmarks use AROKRIT™ Labs for the organization and AROKRIT™ for
the umbrella brand, with a small superscript ™ immediately after AROKRIT.
Prose, headings, metadata, and footers use Arokrit Labs or Arokrit without ™.
The pending Indian trademark application No. 8169202 (Class 42, filed
7 December 2026) covers the word Arokrit, not Arokrit Labs.
Status: pending examination, not registered.

## Stack and preview

Plain HTML and shared CSS, with a self-hosted open-source Geologica font.
Small scripts handle copying contact details and project links, and a shared
sun/moon theme switch. The theme defaults to light until a choice is saved in
browser storage, and applies before rendering to avoid a flash.
No package dependencies or build step.

The shared stylesheet uses the brand kit palette: orange `#FF7130`,
charcoal `#151515`, and off-white `#FDFBFB`. Both themes use these colors,
with blended tones for secondary text, borders, and selections.

```sh
python3 preview.py
```

Open http://localhost:8000. Serve the repository root; directory URLs resolve
to their `index.html` files. Do not open the HTML directly as `file://` URLs.

## Validation

```sh
python3 scripts/validate.py
```

Checks local link targets and fragments, stylesheet assets, page metadata,
basic semantic structure, unique IDs, and sitemap coverage. Browser checks
are still needed for visual appearance and accessibility.

Optional browser smoke test (Node 22+ and Chromium, with the local server running):

```sh
node scripts/browser-check.mjs
```

Checks all five main pages and the custom 404 at 320, 390, 768, and 1440 pixels
for horizontal overflow, font loading, headings, and broken images. Also checks
both themes, sun/moon glyphs, accessible labels, and saved preferences.
Uses no npm packages.

## Content and migration

- The previous version of this repository was a single coming-soon page.
- The existing Navikarana Labs site was found at `../landing-page/` and
  inspected read-only. Ananta's technical content, concept illustration,
  recorded bring-up progress, and resource links were preserved here.
- Public pages use Arokrit Labs branding and `hello@arokrit.org`.
  Footer GitHub links point to https://github.com/arokrit-labs, while
  website-source links point to https://github.com/arokrit-labs/landing-page.
  Ananta links point to
  https://github.com/arokrit-labs/ananta, including its `main/PROGRESS.md`.
  Writing links use the `arokrit labs` tag on loke.sh and
  https://loke.sh/blog/arokrit-project-ananta/ with its build-log and
  introduction subpages.
- No old logo, favicon, or tracking scripts are reused. The deployment workflow
  and its safety helpers are adapted from the Navikarana site for Arokrit.
- No production redirects, external accounts, or old domain infrastructure
  have been changed.
- Font license and content provenance: `THIRD-PARTY-NOTICES.md`.
- Layout and link styling follow the original Navikarana site: offset
  homepage copy, 1:2 section columns, compact project entries, orange
  underlines, and the existing founder, writing, and newsletter links.
  Arokrit Labs retains its typography-only identity and brand colours.

## Manual configuration before launch

1. Configure and verify mailbox delivery for `hello@arokrit.org`, used
   throughout the website. The old site's idea submission URL is retained;
   confirm the form's operation.
2. Review Ananta's preserved development status against the latest build
   logs before publication. No new research results have been asserted.
3. Configure hosting/DNS/TLS for arokrit.org separately. Ensure the host
   serves directory index files. Include `.htaccess` and permit Apache
   `ErrorDocument` overrides (`AllowOverride FileInfo`) so missing paths
   serve `404.html` with HTTP 404, including nested missing paths.
   `preview.py` serves the custom 404 locally; it does not parse `.htaccess`.
   Verify error handling on Apache before launch.
   Keep navikarana.io infrastructure unchanged until a separate
   migration decision.
4. Include `public/`, `styles.css`, `theme.js`, all page directories, `robots.txt`, and
    `sitemap.xml` when publishing. See the deployment workflow below.
5. Verify the Arokrit repository, `PROGRESS.md`, writing tag, and blog links
   are available at the updated destinations. Decide old-domain redirects
   separately; changing this website does not migrate external services.

No commit, push, or deployment is part of the implementation.

## Deployment workflow

`.github/workflows/deploy.yml` deploys to **https://arokrit.org** over SSH.
Configure repository secrets `DEPLOY_HOST`, `DEPLOY_PORT`, `DEPLOY_USER`,
`DEPLOY_WEB_ROOT`, `DEPLOY_SSH_KEY`, and `DEPLOY_KNOWN_HOSTS` for Arokrit.
Do not reuse a `DEPLOY_WEB_ROOT` pointing at the Navikarana site.
Verify the SSH host key through a trusted channel before saving known hosts.

The remote host needs Linux with `renameat2` directory exchange, Python 3,
`tar`, and `sha256sum`. The existing document root must be a real directory
with a writable parent on the same filesystem. Configure DNS, TLS, and Apache
404 handling before deploying.

To deploy, push to `main` with `[deploy]` in the latest commit message, or run
the workflow manually on `main` and enter `DEPLOY` after checking the secrets.
Other pushes do not deploy. The workflow validates the site, uploads only
public files, verifies checksums, atomically swaps directories, and checks
the public build identifier.

The previous site remains in a sibling `.arokrit-release-<run>-<attempt>`
directory. Public verification failure does not automatically roll back:
inspect and recover manually. Only verified, unchanged Arokrit backups older
than one hour are eligible for daily cleanup. Original checkouts, unknown
builds, and Navikarana releases are not automatically removed.
