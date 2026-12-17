#!/usr/bin/env bash
set -eEuo pipefail
cd "$(dirname "$0")/.."

build() {
  npm run build
  VERIFY_DIST=1 node --test src/story/postcard.test.mjs
  node deploy/prepare.mjs
  node deploy/local.mjs
}

fail() { printf '%s\n' "$1" >&2; exit 1; }
case ${1:-build} in
  build) build; exit 0 ;;
  publish|rollback) [[ $# == 2 ]] || fail 'Thiếu tên miền hoặc mã bản phát hành.' ;;
  *) fail 'bash deploy/release.sh build | publish DOMAIN | rollback ID' ;;
esac

[[ $(uname -s) == Linux && $EUID != 0 ]] || fail 'Dùng tài khoản thường có sudo trên VPS Linux.'
base=/srv/giang-sinh
site=/etc/nginx/sites-enabled/giang-sinh
unit=/etc/systemd/system/giang-sinh.service
previous=$(readlink "$base/current" || true)
if [[ -z $previous ]]; then
  [[ ! -e $base/current && ! -e $site && ! -L $site && ! -e $unit && ! -L $unit ]] || fail 'Đường dẫn đã có chủ.'
else
  [[ $previous == "$base/releases/"* && -f $previous/nginx.conf ]] || fail 'Liên kết current không hợp lệ.'
fi

if [[ $1 == publish ]]; then
  domain=$2
  [[ $domain =~ ^([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$ ]] || fail 'Chỉ nhập tên miền, không kèm giao thức.'
  sudo test -s "/etc/letsencrypt/live/$domain/fullchain.pem" || fail 'Cần chứng chỉ trước khi phát hành.'
  id giang-sinh >/dev/null
  [[ ! -L node_modules && ! -L server && ! -L server/node_modules && ! -L dist ]] || fail 'Cần bản sao mã nguồn riêng.'
  npm ci --ignore-scripts
  npm ci --prefix server --omit=dev --ignore-scripts
  build
  [[ -z $(find dist -type l -print -quit) ]] || fail 'dist không được chứa liên kết mềm.'
  sudo install -d -m 755 "$base/releases"
  release="$base/releases/$(date -u +%Y%m%dT%H%M%SZ)"
  sudo mkdir -m 755 "$release"
  sudo install -d -m 755 "$release/server"
  sudo cp -R dist "$release/"
  sudo chgrp -R www-data "$release/dist"
  sudo chmod -R u=rwX,g=rX,o= "$release/dist"
  sudo cp -R server/{room.mjs,social.mjs,social-rules.ts,package.json,package-lock.json,node_modules} "$release/server/"
  sudo install -m 644 deploy/smoke.mjs "$release/smoke.mjs"
  sudo chmod -R a+rX "$release/server"
  for file in nginx.conf giang-sinh.service; do
    sed "s/example\.com/$domain/g" "deploy/$file" | sudo tee "$release/$file" >/dev/null
  done
else
  [[ $2 =~ ^[0-9]{8}T[0-9]{6}Z$ ]] || fail 'Mã bản phát hành không hợp lệ.'
  release="$base/releases/$2"
  [[ -f $release/nginx.conf && -f $release/server/room.mjs ]] || fail 'Không tìm thấy bản phát hành.'
fi

activate() {
  sudo ln -s "$1" "$base/.next-$$"
  sudo mv -Tf "$base/.next-$$" "$base/current"
  sudo install -m 644 "$1/nginx.conf" "$site"
  sudo nginx -t
  sudo install -m 644 "$1/giang-sinh.service" "$unit"
  sudo systemctl daemon-reload
  sudo systemctl enable giang-sinh
  sudo systemctl restart giang-sinh
  local status
  status=$(curl -sS --retry 4 --retry-connrefused --max-time 5 -o /dev/null -w '%{http_code}' http://127.0.0.1:8787/verify-gift)
  [[ $status == 403 ]]
  sudo systemctl reload nginx
  local host
  host=$(sed -n 's|^Environment=ROOM_ORIGIN=https://||p' "$1/giang-sinh.service")
  curl -fsS --retry 4 --retry-connrefused --max-time 5 --resolve "$host:443:127.0.0.1" "https://$host/sw.js" | sudo cmp - "$1/dist/sw.js"
  node "$1/smoke.mjs" "https://$host"
}

restore() {
  trap - ERR
  if [[ -n $previous && $previous != "$release" ]]; then
    printf 'Khôi phục %s\n' "$previous" >&2
    activate "$previous"
  elif [[ -z $previous && $(readlink "$base/current") == "$release" ]]; then
    if [[ -f $site ]]; then sudo mv -T "$site" "$release/failed-site"; fi
    if [[ -f $unit ]]; then
      sudo systemctl disable --now giang-sinh
      sudo mv -T "$unit" "$release/failed-unit"
      sudo systemctl daemon-reload
    fi
    sudo mv -T "$base/current" "$release/failed-link"
    sudo nginx -t && sudo systemctl reload nginx
  fi
  fail 'Kích hoạt lỗi. Kiểm tra current, nginx và giang-sinh.service.'
}

trap restore ERR
activate "$release"
trap - ERR
printf 'Đang chạy: %s\nBản trước: %s\n' "$release" "${previous:-không có}"
