#!/usr/bin/env bash
# Serve the app on http://localhost:8000 (the YouTube player needs http, not file://)
# and open the control page in the default browser.
#
#   ./start.sh             start the server and open the browser
#   ./start.sh --no-open   start the server only
#   PORT=8080 ./start.sh   use another port (the API key restriction must allow it)
cd "$(dirname "$0")" || exit 1

PORT="${PORT:-8000}"
CONTROL_URL="http://localhost:$PORT/control.html"

open_browser() {
  if command -v open >/dev/null 2>&1; then
    open "$1" # macOS
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$1" >/dev/null 2>&1 # Linux
  elif command -v start >/dev/null 2>&1; then
    start "$1" # Git Bash on Windows
  else
    echo "Could not find a way to open the browser; open $1 yourself."
  fi
}

if curl -s -o /dev/null "http://127.0.0.1:$PORT/" 2>/dev/null; then
  echo "Port $PORT is already in use (is the karaoke server already running?)."
  echo "Open $CONTROL_URL, or stop the other server first."
  exit 1
fi

echo "Control: $CONTROL_URL"
echo "TV:      http://localhost:$PORT/tv.html"

if [ "$1" != "--no-open" ]; then
  (
    # Wait (up to ~5 s) until the server answers, then open the control page.
    for _ in $(seq 1 25); do
      curl -s -o /dev/null "http://127.0.0.1:$PORT/" 2>/dev/null && break
      sleep 0.2
    done
    open_browser "$CONTROL_URL"
  ) &
fi

exec python3 -m http.server "$PORT" --bind 127.0.0.1
