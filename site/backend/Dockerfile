# Build from repo root:
#   docker build -f site/backend/Dockerfile -t sva-api:staging .
FROM python:3.12-slim-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /sva/site/backend

COPY site/backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY site/backend .
COPY documentation /sva/documentation
RUN mkdir -p /sva/site/frontend/public/catalog

RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh

ENV PYTHONPATH=/sva/site/backend
EXPOSE 8000

ENTRYPOINT ["./docker-entrypoint.sh"]
