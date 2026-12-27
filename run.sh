#!/bin/sh
# 맥과 리눅스에서 앱을 연다: sh run.sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { cat scripts/need-node.txt; exit 1; }
exec node scripts/start.mjs "$@"
