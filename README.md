# Arokrit Labs

Independent Research & Engineering. Live at: https://arokrit.org

### Local Preview

Plain HTML and CSS with a small Contact-page copy script. No dependencies or build step.

```sh
python3 preview.py
```

Then open http://localhost:8000.

Third-party assets (fonts, icons) and their licenses are listed in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

### Validation

Run `python3 scripts/validate.py` to check local links, assets, metadata,
and sitemap coverage. Routes declared by `RedirectMatch` in `.htaccess`
are accepted without a corresponding HTML file.

Run redirect regression checks with:

```sh
python3 -B -m unittest discover -s scripts -p 'test_*.py'
```

### Deployment

GitHub Actions deploys the site over SSH when the latest commit pushed to `main`
contains `[deploy]`. To deploy manually, run **Deploy static site** from the
Actions tab on `main` and enter `DEPLOY`.

The workflow stages and verifies the site before atomically replacing the live
directory. It retains the previous site for rollback; rollback is manual if
public verification fails. Recognized backups are cleaned up after at least an
hour. See `.github/workflows/deploy.yml` for configuration and included files.
