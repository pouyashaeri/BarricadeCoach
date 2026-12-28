#!/bin/sh
# usage: tools/tune.sh <pairs> <ms> '<json>' '<json>' ...   each json is a PARAMS_A override tried against the stock engine
pairs=$1; ms=$2; shift 2
for p in "$@"; do
  printf '%s  ' "$p"
  PARAMS_A="$p" node tools/match.js engine.js test/engine_v1.js "$pairs" "$ms" 7 2>/dev/null | tail -1
done
