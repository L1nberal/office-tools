import os
from pathlib import Path


def _int(name: str, default: int) -> int:
    return int(os.environ.get(name) or default)


MAX_BYTES = _int("MAX_FILE_MB", 20) * 1024 * 1024
MAX_PAGES = _int("MAX_PDF_PAGES", 100)
MAX_PIXELS = _int("MAX_IMAGE_MEGAPIXELS", 25) * 1_000_000
HARD_MAX_PIXELS = 120_000_000
TIMEOUT = _int("JOB_TIMEOUT_SECONDS", 90)
CONCURRENCY = _int("CONCURRENCY", 2)
MAX_QUEUE = _int("MAX_QUEUE", 8)
QUEUE_WAIT = _int("QUEUE_WAIT_SECONDS", 45)
JOBS_DIR = Path(os.environ.get("JOBS_DIR", "/tmp/jobs"))
MODEL_PATH = os.environ.get("MODEL_PATH", "/models/isnet-general-use.onnx")
