"""Dependency-free checks for the static AROKRIT site."""

from html.parser import HTMLParser
from pathlib import Path
import re
import shlex
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "https://arokrit.org"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = set()
        self.refs = []
        self.canonicals = []
        self.counts = {}
        self.description = False
        self.lang = False
        self.errors = []
        self.feed(path.read_text())
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.counts[tag] = self.counts.get(tag, 0) + 1
        if tag == "html":
            self.lang = attrs.get("lang") == "en"
        if "id" in attrs:
            if attrs["id"] in self.ids:
                self.errors.append(f"Duplicate ID: {attrs['id']}")
            self.ids.add(attrs["id"])
        if tag == "meta" and attrs.get("name") == "description":
            self.description = bool(attrs.get("content"))
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "img" and "alt" not in attrs:
            self.errors.append("Image missing alt attribute")
        for attr in ("href", "src"):
            if attr in attrs:
                self.refs.append(attrs[attr])


def resolve(source, url):
    parsed = urlsplit(url)
    if parsed.netloc and parsed.netloc != "arokrit.org":
        return None
    if parsed.scheme and parsed.scheme not in ("http", "https"):
        return None
    path = unquote(parsed.path)
    target = (ROOT / path.lstrip("/") if path.startswith("/")
              else source.parent / path if path else source)
    if target.is_dir():
        target /= "index.html"
    return target.resolve(), unquote(parsed.fragment)


def redirect_patterns():
    """Read the RedirectMatch routes served by Apache."""
    patterns = []
    for line in (ROOT / ".htaccess").read_text().splitlines():
        parts = shlex.split(line, comments=True)
        if parts and parts[0].lower() == "redirectmatch":
            if len(parts) != 4 or parts[1] not in ("301", "302", "303", "307", "308"):
                raise ValueError(f"Unsupported RedirectMatch directive: {line}")
            patterns.append(re.compile(parts[2]))
    return patterns


def is_redirect(url, patterns):
    parsed = urlsplit(url)
    if parsed.netloc and parsed.netloc != "arokrit.org":
        return False
    if parsed.scheme and parsed.scheme not in ("http", "https"):
        return False
    return any(pattern.search(unquote(parsed.path)) for pattern in patterns)


def validate():
    pages = {p.resolve(): Page(p) for p in ROOT.rglob("*.html")}
    redirects = redirect_patterns()
    errors = []
    for path, page in pages.items():
        label = path.relative_to(ROOT)
        page.errors.extend(
            f"Expected exactly one {tag}" for tag in ("html", "head", "title", "body", "main", "h1")
            if page.counts.get(tag) != 1
        )
        if not page.lang or not page.description:
            page.errors.append("Missing language or description")
        if path.name != "404.html":
            route = path.relative_to(ROOT).parent.as_posix()
            expected = DOMAIN + ("/" if route == "." else f"/{route}/")
            if page.canonicals != [expected]:
                page.errors.append(f"Canonical must be {expected}")
        for url in page.refs:
            resolved = resolve(path, url)
            if resolved is None:
                continue
            target, fragment = resolved
            if not target.is_file():
                if not is_redirect(url, redirects):
                    page.errors.append(f"Broken local link: {url}")
            elif fragment and target in pages and fragment not in pages[target].ids:
                page.errors.append(f"Missing fragment: {url}")
        errors.extend(f"{label}: {error}" for error in page.errors)

    for css in ROOT.glob("*.css"):
        for url in re.findall(r'url\(["\']?([^)"\']+)["\']?\)', css.read_text()):
            resolved = resolve(css, url)
            if resolved and not resolved[0].is_file():
                errors.append(f"{css.name}: Missing asset {url}")

    sitemap = ET.parse(ROOT / "sitemap.xml")
    urls = {node.text for node in sitemap.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")}
    expected = {url for page in pages.values() for url in page.canonicals}
    if urls != expected:
        errors.append("Sitemap does not match canonical page URLs")
    if f"Sitemap: {DOMAIN}/sitemap.xml" not in (ROOT / "robots.txt").read_text():
        errors.append("robots.txt is missing the sitemap")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"PASS: {len(pages)} HTML pages; local links, fragments, assets, metadata, and sitemap.")


if __name__ == "__main__":
    validate()
