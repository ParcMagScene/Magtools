#!/bin/bash
# Ajoute la route /magtools (MagTools, port 8081) dans le Caddyfile d'eM@g.
# A executer en tant qu'utilisateur emag :
#   sudo -u emag bash /Users/ladmin/magscene-tools-main/scripts/caddy-magtools.sh
set -euo pipefail

# sudo -u emag garde le HOME de l utilisateur appelant : on force celui d emag
# pour que Caddy trouve son autorite de certification locale.
export HOME=/Users/emag

CF="/Users/emag/.config/caddy/Caddyfile"
CADDY="/Users/emag/.local/bin/caddy"
BACKUP="$CF.bak-magtools-$(date +%Y%m%d-%H%M%S)"

cp -p "$CF" "$BACKUP"

python3 - "$CF" <<'PY'
import sys

path = sys.argv[1]
content = open(path, encoding="utf-8").read()

if "/magtools" in content:
    print("Le bloc /magtools est deja present. Rien a faire.")
    raise SystemExit(0)

marker = "\thandle {\n\t\treverse_proxy localhost:4273\n\t}\n"
if content.count(marker) != 1:
    raise SystemExit("Marqueur introuvable : %d occurrence(s)." % content.count(marker))

block = (
    "\t# MagTools (Laravel, port 8081) servi sous /magtools.\n"
    "\thandle /magtools {\n"
    "\t\tredir * /magtools/ 308\n"
    "\t}\n"
    "\n"
    "\thandle_path /magtools/* {\n"
    "\t\treverse_proxy 127.0.0.1:8081\n"
    "\t}\n"
    "\n"
)

open(path, "w", encoding="utf-8").write(content.replace(marker, block + marker, 1))
print("Bloc /magtools insere.")
PY

if "$CADDY" validate --config "$CF"; then
    "$CADDY" reload --config "$CF"
    echo "Caddy recharge. Route https://srv-locmat.local/magtools/ active."
else
    cp -p "$BACKUP" "$CF"
    echo "Validation echouee. Caddyfile restaure."
    exit 1
fi
