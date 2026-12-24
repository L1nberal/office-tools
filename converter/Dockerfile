# Free fonts reshaped to the letter widths of common Word fonts. Only the results are kept.
FROM python:3.12-slim-trixie AS fonts
RUN apt-get update && apt-get install -y --no-install-recommends \
      fonts-crosextra-carlito fonts-liberation fonts-noto-core fonts-dejavu-core fonts-dejavu-extra \
      fonts-ebgaramond-extra fonts-texgyre fonts-open-sans fonts-comic-neue fonts-lato fonts-roboto-slab fonts-adobe-sourcesans3 \
    && pip install --no-cache-dir fonttools==4.69.1
COPY fonts/measure.py fonts/build.py fonts/widths.json /fonts/
RUN python /fonts/build.py /fonts/widths.json /out

FROM python:3.12-slim-trixie AS base

RUN apt-get update && apt-get install -y --no-install-recommends \
      libreoffice-writer-nogui libreoffice-math-nogui curl \
      fonts-crosextra-carlito fonts-liberation \
      fonts-noto-core fonts-noto-cjk fonts-noto-color-emoji \
      fonts-adobe-sourcesans3 fonts-open-sans fonts-roboto-unhinted fonts-roboto-slab fonts-lato fonts-montserrat \
      fonts-inter fonts-manrope fonts-quicksand fonts-karla fonts-cabin fonts-dosis fonts-comfortaa fonts-bebas-neue \
      fonts-league-spartan fonts-ebgaramond fonts-vollkorn fonts-dejavu-core fonts-dejavu-extra \
      fonts-firacode fonts-jetbrains-mono fonts-cascadia-code fonts-inconsolata \
    && rm -rf /var/lib/apt/lists/*

# The official pandoc build carries its data files inside, which --sandbox needs.
ARG TARGETARCH
RUN arch="${TARGETARCH:-$(dpkg --print-architecture)}" && case "$arch" in \
      amd64) sum=8cb01c687bb34322bbd52e8f159ef91132cba729030f047ffcb4a9cc8b2f35e4 ;; \
      arm64) sum=78dd618967876d37e7afea776b0bf074a866751b28be55c44216c3fbae6f1794 ;; \
      *) echo "unsupported architecture: $arch" >&2; exit 1 ;; \
    esac \
    && curl -fL --retry 3 -o /tmp/pandoc.deb "https://github.com/jgm/pandoc/releases/download/3.15/pandoc-3.15-1-$arch.deb" \
    && echo "$sum  /tmp/pandoc.deb" | sha256sum -c - \
    && dpkg -i /tmp/pandoc.deb && rm /tmp/pandoc.deb

# Background-removal weights: IS-Net from the DIS project (Apache-2.0).
RUN mkdir -p /models && curl -fL --retry 3 -o /models/isnet-general-use.onnx \
      https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx \
    && echo "60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a  /models/isnet-general-use.onnx" | sha256sum -c -

WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 ORT_DISABLE_TELEMETRY=1
COPY --from=fonts /out /usr/local/share/fonts/metric
COPY fonts/local.conf /etc/fonts/local.conf
COPY fonts/fallback.conf /etc/fonts/conf.d/35-fallback.conf
COPY LICENSE ./
RUN fc-cache -f
COPY app app

FROM base AS test
RUN pip install --no-cache-dir pytest httpx
COPY tests tests
CMD ["python", "-m", "pytest", "-q", "-p", "no:cacheprovider"]

FROM base AS runtime
RUN useradd --system --uid 10001 converter
USER converter
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD ["python", "-c", "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.environ.get('PORT', '8000') + '/health', timeout=4)"]
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log"]
