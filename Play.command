#!/bin/bash
cd "$(dirname "$0")"
if curl -sf -o /dev/null --max-time 1 http://127.0.0.1:5173/; then
  open "http://127.0.0.1:5173"
  exit 0
fi
python3 -m http.server 5173 >/tmp/easy-fps-server.log 2>&1 &
sleep 0.5
open "http://127.0.0.1:5173"
wait
