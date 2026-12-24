"""Fetches a file the site has put in private storage, for hosts that cap request sizes."""

import urllib.error
import urllib.request
from urllib.parse import urlsplit

from . import config
from .errors import ConvertError

SCHEME = "https"
HOST_SUFFIX = ".blob.vercel-storage.com"


class _NoRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


_opener = urllib.request.build_opener(_NoRedirects)


def _allowed(url: str) -> bool:
    parts = urlsplit(url)
    return parts.scheme == SCHEME and (parts.hostname or "").endswith(HOST_SUFFIX)


def too_large() -> ConvertError:
    return ConvertError("too_large", f"Files can be up to {config.MAX_BYTES // (1024 * 1024)} MB.", 413)


def fetch(url: str) -> bytes:
    if not _allowed(url):
        raise ConvertError("bad_upload", "That upload isn't valid. Choose the file again.", 400)
    try:
        with _opener.open(url, timeout=30) as response:
            data = response.read(config.MAX_BYTES + 1)
    except (urllib.error.URLError, OSError):
        raise ConvertError("bad_upload", "The upload didn't arrive. Choose the file again.", 400) from None
    if len(data) > config.MAX_BYTES:
        raise too_large()
    return data
