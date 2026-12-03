#!/usr/bin/env bash
# Publishes `site/` (the vitest-report pages) to the `gh-pages` branch, served at
# https://vitest.igan.dev/yuga/:
#
# - Every commit's reports at `/<sha>/`, with `/<short sha>/` (7 characters) redirecting to it.
# - main's latest reports at the root, as well.
# - Per-commit reports older than `REPORT_DAYS` (30 by default) are removed.
set -euo pipefail

sha="${CIRCLE_SHA1:?}"
short="${sha:0:7}"
days="${REPORT_DAYS:-30}"
site="$(pwd)/site"

# NOTE: `site/` comes from the `reports` job, which runs the project's dependencies. Only plain files
# and folders are published, a link could point at anything on this machine.
if [ ! -f site/index.html ] || [ -n "$(find site ! -type f ! -type d)" ]; then
  echo "site/ is missing or has something other than files and folders." >&2
  exit 1
fi

# NOTE: The project's write-access deploy key (Project Settings → SSH Keys), found by its public key.
# ssh offers the checkout key first and GitHub rejects the push, so git only uses this one.
deploy_key="AAAAC3NzaC1lZDI1NTE5AAAAIPJo+SISKJC19HkpjvUKvR+XhAuzAHTS8sN7gcTlPcxZ"
key_file=""
for file in ~/.ssh/id_*; do
  case "${file}" in *.pub) continue ;; esac
  if grep -q "${deploy_key}" <<< "$(ssh-keygen -y -f "${file}" 2> /dev/null)"; then key_file="${file}"; fi
done
if [ -z "${key_file}" ]; then
  # NOTE: CircleCI doesn't pass SSH keys to builds of forked pull requests. A maintainer approves a
  # fork's commit with the `publish-reports` label (see `.github/workflows/fork-reports.yaml`).
  if [ "${CIRCLE_BRANCH:-}" != "main" ]; then
    echo "No deploy key (a forked pull request?), the reports aren't published."
    exit 0
  fi
  echo "The deploy key isn't in Project Settings → SSH Keys." >&2
  exit 1
fi

# NOTE: The checkout is over HTTPS (CircleCI's GitHub App), so github.com's host key isn't known yet.
# GitHub's published key (`gh api meta`), and no prompts: a missing key fails, never hangs.
echo "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl" >> ~/.ssh/known_hosts
export GIT_SSH_COMMAND="ssh -i ${key_file} -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes"

# NOTE: Commit folders are named by their full (40 characters) or short (7) hash, everything else at
# the root is main's latest reports.
is_commit() { [[ "$1" =~ ^[0-9a-f]{7}$ || "$1" =~ ^[0-9a-f]{40}$ ]]; }

publish() {
  rm -rf gh-pages

  # NOTE: Built on top of the existing branch so the push is a fast-forward, never a force.
  # `ls-remote --exit-code` exits 2 only when the branch is missing, anything else is a real failure.
  local status=0
  git ls-remote --exit-code --heads "${CIRCLE_REPOSITORY_URL}" gh-pages > /dev/null || status=$?
  if [ "${status}" -eq 0 ]; then
    git clone -q --depth 1 --branch gh-pages "${CIRCLE_REPOSITORY_URL}" gh-pages || return 1
  elif [ "${status}" -eq 2 ]; then
    git init -q -b gh-pages gh-pages || return 1
  else
    return "${status}"
  fi

  # NOTE: `set -e` doesn't apply in a function called by `if`, every step that matters is checked.
  cd gh-pages || return 1

  rm -rf "${sha}" "${short}"
  mkdir "${sha}" "${short}" || return 1
  cp -R "${site}/." "${sha}/" || return 1
  # NOTE: GitHub Pages has no redirects, a page that moves on to the full hash.
  printf '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=../%s/"><link rel="canonical" href="../%s/"><a href="../%s/">%s</a>\n' \
    "${sha}" "${sha}" "${sha}" "${sha}" > "${short}/index.html"

  if [ "${CIRCLE_BRANCH:-}" = "main" ]; then
    for entry in * .[!.]*; do
      [ -e "${entry}" ] || continue
      if [ "${entry}" = ".git" ] || is_commit "${entry}"; then continue; fi
      rm -rf "${entry}"
    done
    cp -R "${site}/." . || return 1
  fi

  # NOTE: The date of a commit's reports is in its `meta.json`, without one it's kept.
  # shellcheck disable=SC2016 # JavaScript, not shell.
  node -e '
    const { existsSync, readFileSync, readdirSync, rmSync } = require("node:fs");
    const [days, sha] = process.argv.slice(1);
    const cutoff = Date.now() - days * 864e5;
    const old = readdirSync(".").filter((name) => {
      if (!/^[0-9a-f]{40}$/.test(name) || name === sha || !existsSync(`${name}/meta.json`)) return false;
      const { date } = JSON.parse(readFileSync(`${name}/meta.json`, "utf8"));
      return Date.parse(date) < cutoff;
    });
    for (const name of old) {
      rmSync(name, { recursive: true });
      rmSync(name.slice(0, 7), { recursive: true, force: true });
    }
    if (old.length) console.log(`Removed ${old.length} reports older than ${days} days.`);
  ' "${days}" "${sha}" || return 1

  touch .nojekyll
  git config user.name "CircleCI"
  git config user.email "circleci@users.noreply.github.com"
  git add -A || return 1
  if git diff --cached --quiet; then
    echo "Reports unchanged, nothing to deploy."
    cd ..
    return 0
  fi
  git commit -qm "chore: reports for ${sha} (${CIRCLE_BRANCH:-detached}) [skip ci]" || return 1
  local pushed=0
  git push -q "${CIRCLE_REPOSITORY_URL}" gh-pages || pushed=$?
  cd ..
  return "${pushed}"
}

# NOTE: Pipelines of other commits publish too, a push that lost the race starts over from the new tip.
for attempt in 1 2 3 4 5; do
  if publish; then
    echo "Reports: https://vitest.igan.dev/yuga/${sha}/ (https://vitest.igan.dev/yuga/${short}/)"
    exit 0
  fi
  echo "Publishing failed (attempt ${attempt}), retrying."
  sleep $((attempt * 5))
done

echo "Publishing failed 5 times." >&2
exit 1
