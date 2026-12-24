"""Temporary folders, the concurrency limit, and killable subprocesses."""

import asyncio
import contextlib
import os
import shutil
import signal
import tempfile
from pathlib import Path

from . import config
from .errors import ConvertError


# Documents can point at web addresses. Converters never need the network, so send them to a dead end.
NO_NETWORK = {name: "http://127.0.0.1:9" for name in ("http_proxy", "https_proxy", "ftp_proxy", "all_proxy")}


class Slots:
    """Runs a few jobs at once, lets a few wait, and turns the rest away."""

    def __init__(self, running: int, queue: int, wait: float):
        self._semaphore = asyncio.Semaphore(running)
        self._limit = running + queue
        self._wait = wait
        self._present = 0

    @contextlib.asynccontextmanager
    async def take(self):
        busy = ConvertError("busy", "The converter is busy right now. Try again in a minute.", 503)
        if self._present >= self._limit:
            raise busy
        self._present += 1
        try:
            try:
                await asyncio.wait_for(self._semaphore.acquire(), self._wait)
            except asyncio.TimeoutError:
                raise busy from None
            try:
                yield
            finally:
                self._semaphore.release()
        finally:
            self._present -= 1


def clear_leftovers() -> None:
    shutil.rmtree(config.JOBS_DIR, ignore_errors=True)
    config.JOBS_DIR.mkdir(parents=True, exist_ok=True)


@contextlib.contextmanager
def job_folder():
    path = Path(tempfile.mkdtemp(dir=config.JOBS_DIR))
    try:
        yield path
    finally:
        shutil.rmtree(path, ignore_errors=True)


async def run(*command: str, cwd: Path, env: dict[str, str] | None = None) -> int:
    """Runs a command and returns its exit code, killing it and its children on timeout."""
    process = await asyncio.create_subprocess_exec(
        *command,
        cwd=cwd,
        env={**os.environ, **NO_NETWORK, "HOME": str(cwd), "TMPDIR": str(cwd), **(env or {})},
        stdin=asyncio.subprocess.DEVNULL,
        stdout=asyncio.subprocess.DEVNULL,
        stderr=asyncio.subprocess.DEVNULL,
        start_new_session=True,
    )
    try:
        return await asyncio.wait_for(process.wait(), config.TIMEOUT)
    except asyncio.TimeoutError:
        raise ConvertError(
            "timeout", "This file took too long to convert. Try a shorter or simpler one.", 504
        ) from None
    finally:
        with contextlib.suppress(ProcessLookupError):
            os.killpg(process.pid, signal.SIGKILL)
        await process.wait()
