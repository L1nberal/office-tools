"""Background removal with IS-Net."""

import io
import threading

import numpy as np
from PIL import Image, ImageChops, ImageFilter, ImageOps

from . import config
from .errors import ConvertError
from .validate import unsupported

Image.MAX_IMAGE_PIXELS = None  # We check the size ourselves, before decoding.
SIDE = 1024
HAZE = 0.02  # Less certain than this is background.
_lock = threading.Lock()
_session = None


def _model():
    global _session
    with _lock:
        if _session is None:
            import onnxruntime

            onnxruntime.disable_telemetry_events()

            options = onnxruntime.SessionOptions()
            options.enable_cpu_mem_arena = False
            _session = onnxruntime.InferenceSession(
                config.MODEL_PATH, options, providers=["CPUExecutionProvider"]
            )
        return _session


def _open(data: bytes) -> Image.Image:
    if data[4:8] == b"ftyp" and data[8:12] in (b"heic", b"heix", b"mif1", b"hevc", b"msf1"):
        raise unsupported("HEIC photos aren't supported yet. Export the photo as JPG first.")
    try:
        image = Image.open(io.BytesIO(data), formats=["JPEG", "PNG", "WEBP"])
    except Exception:
        raise unsupported("Choose a JPG, PNG or WebP image.") from None
    if image.width * image.height > config.HARD_MAX_PIXELS:
        raise ConvertError("too_large", "This image has too many pixels. Resize it first.", 413)
    try:
        image = ImageOps.exif_transpose(image)
        pixels = image.width * image.height
        if pixels > config.MAX_PIXELS:
            scale = (config.MAX_PIXELS / pixels) ** 0.5
            image = image.resize((int(image.width * scale), int(image.height * scale)))
        return image.convert("RGBA")
    except Exception:
        raise unsupported("This image is damaged and couldn't be read.") from None


def _solidify(mask: np.ndarray) -> Image.Image:
    """Turns the model's certainty, 0 to 1, into opacity.

    The model often finds a subject but is only half sure of it. Used directly, that makes the
    subject see-through. Here everything well inside it becomes solid, and its edge fades from
    solid to nothing however sure the model was, which keeps hair and fur soft.
    """
    # A quarter of the size is plenty for looking at what surrounds each pixel.
    small = Image.fromarray((mask * 255).astype(np.uint8)).resize((SIDE // 4, SIDE // 4), Image.Resampling.BOX)

    def full_size(image: Image.Image) -> np.ndarray:
        return np.asarray(image.resize((SIDE, SIDE), Image.Resampling.BILINEAR), dtype=np.float32) / 255

    nearby = full_size(small.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4)))
    edge = (mask - HAZE) / (np.maximum(nearby * 0.75, 0.15) - HAZE)

    # Closes small gaps, but only where the model saw a trace of something, so real holes stay open.
    found = small.point(lambda v: 255 if v > 25 else 0).filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.MinFilter(11))
    found = ImageChops.darker(found, small.point(lambda v: 255 if v > 10 else 0))
    inside = full_size(found.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1)))

    return Image.fromarray((np.clip(np.maximum(edge, inside), 0, 1) * 255).astype(np.uint8))


def remove_background(data: bytes) -> bytes:
    image = _open(data)
    rgb = Image.new("RGB", image.size, "white")
    rgb.paste(image, mask=image.getchannel("A"))

    small = np.asarray(rgb.resize((SIDE, SIDE), Image.Resampling.LANCZOS), dtype=np.float32)
    tensor = (small / max(float(small.max()), 1e-6) - 0.5).transpose(2, 0, 1)[None]
    model = _model()
    mask = model.run(None, {model.get_inputs()[0].name: tensor})[0][0, 0]
    mask = (mask - mask.min()) / max(float(mask.max() - mask.min()), 1e-6)

    alpha = _solidify(mask).resize(image.size, Image.Resampling.LANCZOS)
    image.putalpha(ImageChops.multiply(alpha, image.getchannel("A")))
    out = io.BytesIO()
    image.save(out, "PNG", compress_level=4)
    return out.getvalue()
