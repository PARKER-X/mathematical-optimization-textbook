"""Sends one request to a web app without a network, the way a web server would hand it over."""
import json


async def ask(app, method, path, body=None, **headers):
    sent = []
    headers = {"content-type": "application/json", **{name.replace("_", "-"): value for name, value in headers.items()}}

    async def receive():
        return {"type": "http.request", "body": json.dumps(body).encode() if body is not None else b""}

    async def send(message):
        sent.append(message)

    scope = {
        "type": "http",
        "http_version": "1.1",
        "method": method,
        "path": path,
        "query_string": b"",
        "headers": [(name.encode(), value.encode()) for name, value in headers.items()],
    }
    await app(scope, receive, send)
    return sent[0]["status"], json.loads(b"".join(message.get("body", b"") for message in sent[1:]))
