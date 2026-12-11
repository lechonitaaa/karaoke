#!/usr/bin/env bash
# Serve the app on http://localhost:8000 (the YouTube player needs http, not file://).
cd "$(dirname "$0")" || exit 1
echo "Control: http://localhost:8000/control.html"
echo "TV:      http://localhost:8000/tv.html"
exec python3 -m http.server 8000 --bind 127.0.0.1
