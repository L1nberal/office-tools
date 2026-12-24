import asyncio
import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse

from . import config
from .engines import ENGINES
from .errors import ConvertError
from .jobs import Slots, clear_leftovers, job_folder
from .source import fetch, too_large

log = logging.getLogger("uvicorn.error")
slots = Slots(config.CONCURRENCY, config.MAX_QUEUE, config.QUEUE_WAIT)
# Photos take a lot of memory and every core, so they run one at a time and never hold up documents.
image_slots = Slots(1, 3, config.QUEUE_WAIT)


@asynccontextmanager
async def lifespan(_: FastAPI):
    clear_leftovers()
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


@app.exception_handler(ConvertError)
async def convert_error(_: Request, error: ConvertError):
    return JSONResponse({"code": error.code, "message": error.message}, error.status)


async def read_body(request: Request) -> bytes:
    url = request.headers.get("x-source-url")
    body = bytearray(await asyncio.to_thread(fetch, url) if url else b"")
    async for chunk in request.stream():
        body += chunk
        if len(body) > config.MAX_BYTES:
            raise too_large()
    if not body:
        raise ConvertError("unsupported_type", "This file is empty.", 415)
    return bytes(body)


@app.get("/health")
async def health():
    return {"ok": True}


@app.post("/convert/{tool}")
async def convert(tool: str, request: Request):
    engine = ENGINES.get(tool)
    if engine is None:
        raise ConvertError("not_found", "There's no such tool.", 404)
    data = await read_body(request)
    async with (image_slots if tool == "remove-background" else slots).take():
        started = time.monotonic()
        outcome = "ok"
        try:
            with job_folder() as job:
                result, content_type = await engine(data, job)
            # Streamed, because some hosts cap the size of responses sent in one piece.
            chunks = (result[i : i + 65536] for i in range(0, len(result), 65536))
            return StreamingResponse(chunks, media_type=content_type)
        except ConvertError as error:
            outcome = error.code
            raise
        except Exception as error:
            # The type only: messages can quote the document.
            outcome = f"crash:{type(error).__name__}"
            raise ConvertError("failed", "Something went wrong converting this file.", 500) from None
        finally:
            log.info("%s %s bytes=%d seconds=%.1f", tool, outcome, len(data), time.monotonic() - started)
