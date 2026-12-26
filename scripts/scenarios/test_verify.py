"""Exercise the release gate with local HTML fixtures only."""
import subprocess
import unittest
from unittest.mock import patch

import verify

URL = "https://example.org/products/one"
ROW = {"url": URL, "identity": "Model One"}


class Gate(unittest.TestCase):
    def setUp(self):
        verify.paused.clear()

    def run_fixture(self, *, row=ROW, status=200, dest=URL, canonical=URL, name="Model One",
                    stock="InStock", title="Shop"):
        page = (f'<title>{title}</title><link rel="canonical" href="{canonical}">'
                '<script type="application/ld+json">'
                '{"@type":"Product","name":"' + name + '","offers":{"availability":"https://schema.org/'
                + stock + '"}}</script>' + f'\n{status} {dest}')
        result = subprocess.CompletedProcess([], 0, stdout=page.encode())
        with patch("verify.subprocess.run", return_value=result), patch("verify.time.sleep"):
            return verify.verify(row)["ok"]

    def test_active_and_wrong_product(self):
        self.assertTrue(self.run_fixture())
        self.assertFalse(self.run_fixture(name="Model Two"))
        self.assertFalse(self.run_fixture(stock="OutOfStock"))
        self.assertFalse(self.run_fixture(status=404))

    def test_redirects(self):
        self.assertFalse(self.run_fixture(dest="https://example.org/"))
        self.assertFalse(self.run_fixture(dest="https://other.org/products/one"))
        self.assertFalse(self.run_fixture(canonical="https://example.org/products/two"))

    def test_source_title_with_trailing_slash(self):
        url = "https://example.org/product/one/"
        row = dict(ROW, url=url, identity="Item & Store", evidence="manufacturer-title")
        self.assertTrue(self.run_fixture(row=row, dest=url, canonical=url, title="Item &amp; Store"))
        self.assertFalse(self.run_fixture(row=row, dest=url, canonical=url, title="Other"))

    def test_pause_on_rate_limit(self):
        self.assertFalse(self.run_fixture(status=429))
        with patch("verify.subprocess.run") as call:
            self.assertFalse(verify.verify(ROW)["ok"])
            call.assert_not_called()


if __name__ == "__main__":
    unittest.main()
