FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN useradd --system --uid 10001 --create-home scanner
WORKDIR /app
COPY --chown=scanner:scanner worker.py /app/worker.py
USER scanner

CMD ["python", "/app/worker.py"]
