"""Regression checks for local links backed by Apache redirects."""

import unittest

from validate import is_redirect, redirect_patterns


class RedirectTests(unittest.TestCase):
    def test_configured_routes(self):
        patterns = redirect_patterns()
        for route in ("ideas", "github", "gh", "newsletter", "writing", "blog"):
            for suffix in ("", "/"):
                with self.subTest(route=route, suffix=suffix):
                    self.assertTrue(is_redirect(f"/{route}{suffix}", patterns))
                    self.assertTrue(is_redirect(f"https://arokrit.org/{route}{suffix}", patterns))

    def test_unknown_routes_still_fail(self):
        patterns = redirect_patterns()
        for url in ("/missing-page", "/ideas/extra", "/ideas-wrong",
                    "https://example.com/ideas", "mailto:hello@arokrit.org"):
            with self.subTest(url=url):
                self.assertFalse(is_redirect(url, patterns))


if __name__ == "__main__":
    unittest.main()
