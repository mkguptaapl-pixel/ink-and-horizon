FROM python:3.12.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN useradd --system --uid 10001 --create-home parser
WORKDIR /opt/orvania-parser
COPY --chown=parser:parser parser.py ./parser.py
USER 10001:10001
ENTRYPOINT ["python", "/opt/orvania-parser/parser.py"]
