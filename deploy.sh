#!/bin/sh
# Builds and deploys the apps to Cloudflare Workers; settings come from .env.deploy.example.
#   deploy.sh [front|admin|driver|all] [--dry-run]
set -eu
cd "$(dirname "$0")"

app=all
dry=
for arg in "$@"; do
	case $arg in
	front | admin | driver | all) app=$arg ;;
	--dry-run) dry=--dry-run ;;
	*) echo "Usage: deploy.sh [front|admin|driver|all] [--dry-run]" >&2 && exit 2 ;;
	esac
done

fail() { echo "deploy: $1" >&2 && exit 1; }

# An https origin without a path, so links and the domain always agree.
check() {
	case $2 in
	https://*/* | https:// | https://*:*) fail "$1 must look like https://shop.example.com, without a path or port" ;;
	https://?*) ;;
	*) fail "$1 is missing or does not start with https://" ;;
	esac
}
check API_URL "${API_URL:-}"
check FRONT_URL "${FRONT_URL:-}"
check ADMIN_URL "${ADMIN_URL:-}"
check DRIVER_URL "${DRIVER_URL:-}"
if [ -z "$dry" ]; then
	[ -n "${CLOUDFLARE_API_TOKEN:-}" ] || fail "CLOUDFLARE_API_TOKEN is missing"
	[ -n "${CLOUDFLARE_ACCOUNT_ID:-}" ] || fail "CLOUDFLARE_ACCOUNT_ID is missing"
fi

export CF_SEND_TELEMETRY=false
export API_BASE_URL="$API_URL" PUBLIC_API_BASE_URL="$API_URL"
export PUBLIC_SITE_URL="$FRONT_URL" PUBLIC_FRONT_URL="$FRONT_URL" PUBLIC_DRIVER_URL="$DRIVER_URL"
export PUBLIC_DEMO_GPS=false

# Runs in a subshell: each app has its own domain.
ship() (
	export DEPLOY_DOMAIN="${2#https://}"
	echo "== $1 -> $2"
	pnpm --filter "$1" build
	cd "$1"
	pnpm exec cf deploy --prebuilt $dry
)
case $app in front | all) ship front "$FRONT_URL" ;; esac
case $app in admin | all) ship admin "$ADMIN_URL" ;; esac
case $app in driver | all) ship driver "$DRIVER_URL" ;; esac
