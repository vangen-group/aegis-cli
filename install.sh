#!/usr/bin/env bash
#
# install.sh — standalone installer for the Aegis CLI.
#
# Downloads the latest (or a pinned) signed release from GitHub, verifies it
# with cosign BEFORE extracting anything, and installs it flat into
# ~/bin (or $AEGIS_CLI_INSTALL_DIR). Fails closed: a verification failure
# means nothing gets written.
#
#   curl -fsSL https://raw.githubusercontent.com/vangen-group/aegis-cli/master/install.sh | bash
#
# Env vars:
#   AEGIS_CLI_VERSION       Pin to an exact tag (vX.Y.Z). Default: latest.
#   AEGIS_CLI_INSTALL_DIR   Where to extract. Default: $HOME/bin.
#
# Uninstall (CLI files only, offline):
#   curl -fsSL https://raw.githubusercontent.com/vangen-group/aegis-cli/master/install.sh | bash -s -- --uninstall
#
# cosign is pinned to v3.1.7 — the SAME version bin/aegis itself uses to
# verify the workstation image (AEGIS_COSIGN_IMAGE). The verifier may be
# newer than the signer (release.yml), never older. A
# signer/verifier version mismatch is exactly the "no signatures found"
# incident aegis-workstation hit with its editor-v1 image on 2026-10-27;
# this installer does not repeat it.
set -euo pipefail

REPO="vangen-group/aegis-cli"
COSIGN_VERSION="v3.1.7"

log() { printf 'aegis-cli install: %s\n' "$*" >&2; }
die() { printf 'aegis-cli install: ERROR: %s\n' "$*" >&2; exit 1; }

# Every download: HTTPS only, bounded connect time, retried on transient errors.
CURL_OPTS=(--proto =https --retry 3 --retry-delay 2 --connect-timeout 15 -fsSL)

# sha256_ok <expected-hex> <file>: sha256sum on Linux and Git Bash, shasum on
# macOS (which ships no sha256sum).
sha256_ok() {
    local actual
    if command -v sha256sum >/dev/null 2>&1; then
        actual="$(sha256sum "$2" | cut -d' ' -f1)"
    elif command -v shasum >/dev/null 2>&1; then
        actual="$(shasum -a 256 "$2" | cut -d' ' -f1)"
    else
        return 1
    fi
    [[ "$actual" == "$1" ]]
}

check_prereqs() {
    local c
    for c in curl tar gzip uname mkdir; do
        command -v "$c" >/dev/null 2>&1 || die "missing required command: $c (install it and re-run)"
    done
    command -v sha256sum >/dev/null 2>&1 || command -v shasum >/dev/null 2>&1 \
        || die "missing required command: sha256sum or shasum (install coreutils and re-run)"
}

# T10: install.sh stays self-contained (it is also consumed via curl | bash),
# but the monolith is now six named steps that each log an explicit marker.
# The installer wizard's /api/progress parses those markers, so the UI shows
# the REAL step that is running instead of guessing from log text.

step_resolve_platform() {
    log "[step] started resolve-platform"
    # Step 1/6: resolve platform (for the cosign binary only — the CLI itself is a
    # portable bash/node script, no per-platform build needed).
    os="$(uname -s)"
    arch="$(uname -m)"
    cosign_ext=""
    case "$os" in
        Linux) cosign_os=linux ;;
        Darwin) cosign_os=darwin ;;
        # Git Bash (the shell aegis.cmd itself launches via bash.exe) reports
        # uname -s as "MINGW64_NT-<version>"; MSYS2 and Cygwin report their own
        # MSYS_NT-*/CYGWIN_NT-* prefixes. All three are real Windows processes,
        # not a VM like WSL, so a native cosign-windows-amd64.exe runs directly —
        # no WSL detour needed, despite what this installer used to claim.
        MINGW*|MSYS*|CYGWIN*) cosign_os=windows; cosign_ext=".exe" ;;
        *) die "unsupported OS: $os (this installer supports Linux, macOS, and Windows via Git Bash)" ;;
    esac
    case "$arch" in
        x86_64|amd64) cosign_arch=amd64 ;;
        arm64|aarch64)
            [[ "$cosign_os" == "windows" ]] && die "unsupported architecture: $arch (cosign does not publish a windows-arm64 build)"
            cosign_arch=arm64
            ;;
        *) die "unsupported architecture: $arch" ;;
    esac
    log "[step] finished resolve-platform"
}

step_acquire_cosign() {
    log "[step] started acquire-cosign"
    # Pinned per-platform cosign-<os>-<arch>[.exe] binary checksums, from cosign
    # v3.1.7's own published cosign_checksums.txt (verified against that file
    # directly, not assumed).
    cosign_sha256=""
    case "${cosign_os}-${cosign_arch}" in
        linux-amd64) cosign_sha256="51c91de4d1a42872db0067b48518175e8cb08f6c1d53c21bdc8cb1c552f53afe" ;;
        linux-arm64) cosign_sha256="c84ae4e7cf6e53144927a255cc74f160d737d916332d2e78eec681ec33b90977" ;;
        darwin-amd64) cosign_sha256="95e7b4de8ede9874d7e3550e80ba792341490fa6ad33b8dd704dec9fa86943b6" ;;
        darwin-arm64) cosign_sha256="b631fe3891235e5359c0564b789b958862b36cb16ef476954caac7e57c150522" ;;
        windows-amd64) cosign_sha256="be12bfd0f59136ea1c044edbca976a15b448a931239c58e020edc90dd6721695" ;;
        *) die "no pinned cosign checksum for ${cosign_os}-${cosign_arch}" ;;
    esac

    # --- 2. Get (or verify) a local cosign. Reuse one already on PATH only if
    #        its version matches exactly — never trust an unpinned cosign to
    #        verify the very first thing this machine installs. -----------------
    cosign_bin=""
    if command -v cosign >/dev/null 2>&1 && [[ "$(cosign version 2>/dev/null | sed -n 's/^GitVersion:[[:space:]]*//p')" == "${COSIGN_VERSION#v}" ]]; then
        cosign_bin="$(command -v cosign)"
        log "using cosign ${COSIGN_VERSION} already on PATH"
    else
        # A cosign cached by an interrupted run is reused only if it still
        # matches the pinned checksum.
        if [[ -f "${WORK}/cosign${cosign_ext}" ]] && sha256_ok "${cosign_sha256}" "${WORK}/cosign${cosign_ext}"; then
            log "using the cached cosign ${COSIGN_VERSION}"
        else
            log "downloading cosign ${COSIGN_VERSION} (${cosign_os}-${cosign_arch}, checksum-verified)"
            curl "${CURL_OPTS[@]}" --output "${WORK}/cosign${cosign_ext}" \
                "https://github.com/sigstore/cosign/releases/download/${COSIGN_VERSION}/cosign-${cosign_os}-${cosign_arch}${cosign_ext}" \
                || die "could not download cosign (check your network or proxy)"
            sha256_ok "${cosign_sha256}" "${WORK}/cosign${cosign_ext}" \
                || die "cosign checksum did not match the pinned value — refusing to continue"
        fi
        chmod +x "${WORK}/cosign${cosign_ext}"
        cosign_bin="${WORK}/cosign${cosign_ext}"
    fi
    log "[step] finished acquire-cosign"
}

step_resolve_release() {
    log "[step] started resolve-release"
    # --- 3. Resolve the release tag. ---------------------------------------------
    tag="${AEGIS_CLI_VERSION:-}"
    if [[ -z "$tag" ]]; then
        # The releases/latest page redirects to .../releases/tag/<tag>: no API
        # rate limit and no JSON parsing.
        local effective
        effective="$(curl "${CURL_OPTS[@]}" -o /dev/null -w '%{url_effective}' "https://github.com/${REPO}/releases/latest")" \
            || die "could not resolve the latest release from github.com/${REPO} (network, proxy, or no published release; set AEGIS_CLI_VERSION=vX.Y.Z to pin one)"
        tag="${effective##*/}"
    fi
    [[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] \
        || die "invalid AEGIS_CLI_VERSION or release tag: '${tag}' (expected vX.Y.Z)"
    log "installing ${tag}"
    log "[step] finished resolve-release"
}

step_download() {
    log "[step] started download"
    # --- 4. Download the tarball + its cosign bundle. ---------------------------
    base_url="https://github.com/${REPO}/releases/download/${tag}"
    curl "${CURL_OPTS[@]}" --output "${WORK}/aegis-cli.tar.gz" "${base_url}/aegis-cli.tar.gz" \
        || die "could not download aegis-cli.tar.gz for ${tag}"
    curl "${CURL_OPTS[@]}" --output "${WORK}/aegis-cli.tar.gz.cosign.bundle" "${base_url}/aegis-cli.tar.gz.cosign.bundle" \
        || die "could not download the signature bundle for ${tag}"
    log "[step] finished download"
}

step_verify() {
    log "[step] started verify"
    # --- 5. Verify BEFORE extracting anything. Fail closed. ---------------------
    log "verifying signature"
    "${cosign_bin}" verify-blob \
        --bundle "${WORK}/aegis-cli.tar.gz.cosign.bundle" \
        --certificate-oidc-issuer https://token.actions.githubusercontent.com \
        --certificate-identity-regexp "^https://github.com/${REPO}/\.github/workflows/release\.yml@refs/(tags/${tag//./\\.}|heads/master)$" \
        "${WORK}/aegis-cli.tar.gz" \
        || {
            # Never keep a download that failed verification: the next run
            # must fetch it again instead of re-checking the same bad file.
            rm -f "${WORK}/aegis-cli.tar.gz" "${WORK}/aegis-cli.tar.gz.cosign.bundle"
            journal_unmark download
            die "signature verification FAILED — this ${tag} tarball was not signed by the release workflow of github.com/${REPO}. Nothing was installed."
        }
    log "signature verified — signed by the release workflow of github.com/${REPO}"
    log "[step] finished verify"
}

STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/aegis-cli"
MANIFEST="${AEGIS_CLI_MANIFEST:-${STATE_DIR}/installed-files}"

step_extract_install() {
    log "[step] started extract-install"
    # --- 6. Install atomically. The archive is flat: every member must be a
    #        plain file name. It is staged next to the install dir (same
    #        filesystem, so each mv is atomic), the files it replaces are
    #        backed up, and any failure puts the previous files back. ---------
    install_dir="${AEGIS_CLI_INSTALL_DIR:-${HOME}/bin}"
    mkdir -p "${install_dir}"

    local names name stage backup failed=""
    names="$(tar -tzf "${WORK}/aegis-cli.tar.gz")" || die "could not read the release archive"
    while IFS= read -r name; do
        [[ "$name" =~ ^[A-Za-z0-9._-]+$ && "$name" != "." && "$name" != ".." ]] \
            || die "unsafe file name in the release archive: '${name}' — nothing was installed"
    done <<< "$names"
    grep -qx "aegis" <<< "$names" || die "the release archive has no aegis launcher — nothing was installed"
    [[ -z "$(sort <<< "$names" | uniq -d)" ]] \
        || die "duplicate file name in the release archive — nothing was installed"
    # Only regular files: a symlink or device member is refused by its type
    # (the first character of `tar -tv`), before anything is extracted.
    tar -tvzf "${WORK}/aegis-cli.tar.gz" | grep -qv '^-' \
        && die "the release archive has a member that is not a regular file — nothing was installed"

    stage="$(mktemp -d "${install_dir}/.aegis-cli-stage.XXXXXX")" || die "could not create a staging directory in ${install_dir}"
    backup="$(mktemp -d "${install_dir}/.aegis-cli-backup.XXXXXX")" || { rm -rf "$stage"; die "could not create a backup directory in ${install_dir}"; }
    tar -xzf "${WORK}/aegis-cli.tar.gz" -C "$stage" || { rm -rf "$stage" "$backup"; die "could not extract the release archive"; }
    while IFS= read -r name; do
        [[ -f "${stage}/${name}" && ! -L "${stage}/${name}" ]] || {
            rm -rf "$stage" "$backup"
            die "${name} in the release archive is not a regular file — nothing was installed"
        }
    done <<< "$names"
    chmod +x "${stage}/aegis"

    local -a moved=()
    while IFS= read -r name; do
        # Never move aside something that is not a file (a user's directory).
        if [[ -e "${install_dir}/${name}" && ! -f "${install_dir}/${name}" ]]; then
            failed="$name (a non-file with that name is in the way)"; break
        fi
        if [[ -e "${install_dir}/${name}" ]]; then
            mv "${install_dir}/${name}" "${backup}/${name}" || { failed="$name"; break; }
        fi
        moved+=("$name")
        mv "${stage}/${name}" "${install_dir}/${name}" || { failed="$name"; break; }
    done <<< "$names"

    if [[ -n "$failed" ]]; then
        local lost=""
        for name in "${moved[@]}"; do
            [[ -e "${stage}/${name}" ]] || rm -f "${install_dir:?}/${name}" || true
            if [[ -e "${backup}/${name}" ]]; then
                mv "${backup}/${name}" "${install_dir}/${name}" || lost+=" ${name}"
            fi
        done
        if [[ -n "$lost" ]]; then
            die "could not install ${failed} into ${install_dir}; could NOT restore:${lost} (copies kept in ${backup})"
        fi
        rm -rf "$stage" "$backup"
        die "could not install ${failed} into ${install_dir}; the previous files restored"
    fi
    rm -rf "$stage" "$backup"

    mkdir -p "$(dirname "$MANIFEST")"
    printf '%s\n' "$names" > "${MANIFEST}.tmp" && mv "${MANIFEST}.tmp" "$MANIFEST"
    printf '%s\n' "$install_dir" > "${MANIFEST}.dir"

    log "installed ${tag} to ${install_dir}"
    case ":${PATH}:" in
        *":${install_dir}:"*) ;;
        *) log "NOTE: ${install_dir} is not on your PATH yet. Add this line to ~/.bashrc or ~/.zshrc, then open a new terminal:"
           log "  export PATH=\"${install_dir}:\$PATH\"" ;;
    esac
    log "next: ${install_dir}/aegis license activate <license-id>"
    log "[step] finished extract-install"
}

# --uninstall: remove exactly the files the last install recorded. Offline.
# Containers, images, volumes (your code), the vault and ~/.aegis stay.
uninstall() {
    if [[ ! -f "$MANIFEST" ]]; then
        log "nothing to uninstall (no install record at ${MANIFEST})"
        return 0
    fi
    local dir name
    dir="$(cat "${MANIFEST}.dir" 2>/dev/null || echo "${AEGIS_CLI_INSTALL_DIR:-${HOME}/bin}")"
    while IFS= read -r name; do
        [[ "$name" =~ ^[A-Za-z0-9._-]+$ && "$name" != "." && "$name" != ".." ]] || continue
        if [[ -f "${dir}/${name}" ]]; then
            rm -f "${dir:?}/${name}"
            log "removed ${dir}/${name}"
        fi
    done < "$MANIFEST"
    rm -f "$MANIFEST" "${MANIFEST}.dir" "$JOURNAL" "${JOURNAL}.tag"
    log "aegis CLI uninstalled. Containers, volumes, images and ~/.aegis were not touched."
    log "(to remove those too: aegis down before uninstalling, then docker volume ls / docker image ls)"
}

# S7 (resume): each finished step is recorded in a journal so a re-run
# continues where a stuck run stopped. The journal is invalid when the tag
# changes (each step is only idempotent for the SAME release). Downloads live
# in a per-tag cache, so a skipped download still has its files; verify and
# extract-install never skip: every run checks the signature and (re)installs.
JOURNAL="${AEGIS_CLI_JOURNAL:-${XDG_STATE_HOME:-$HOME/.local/state}/aegis-cli/install-state}"
journal_tag() { [[ -f "${JOURNAL}.tag" ]] && cat "${JOURNAL}.tag" || true; }
journal_done() { grep -qx "done $1" "${JOURNAL}" 2>/dev/null; }
journal_mark() {
    mkdir -p "$(dirname "$JOURNAL")"
    touch "$JOURNAL"
    grep -qx "done $1" "$JOURNAL" || echo "done $1" >> "$JOURNAL"
}
step_still_valid() {
    case "$1" in
        download) [[ -s "${WORK}/aegis-cli.tar.gz" && -s "${WORK}/aegis-cli.tar.gz.cosign.bundle" ]] ;;
        *) return 1 ;;
    esac
}
journal_unmark() {
    [[ -f "$JOURNAL" ]] || return 0
    grep -vx "done $1" "$JOURNAL" > "${JOURNAL}.tmp" || true
    mv "${JOURNAL}.tmp" "$JOURNAL"
}
run_step() {
    local id="$1" fn
    fn="step_${id//-/_}"
    if journal_done "$id" && step_still_valid "$id"; then
        log "[step] skipped ${id} (already finished — resuming)"
        return 0
    fi
    "$fn"
    journal_mark "$id"
}

main() {
    # resolve-platform and resolve-release are quick and deterministic: they
    # always run, and their result decides whether the journal is still valid
    # (a tag change resets it — steps are only idempotent for the SAME release).
    check_prereqs
    step_resolve_platform
    step_resolve_release
    WORK="${XDG_CACHE_HOME:-$HOME/.cache}/aegis-cli/install/${tag}"
    mkdir -p "$WORK" || die "could not create ${WORK}"
    if [[ "$(journal_tag)" != "$tag" ]]; then
        log "install journal: target ${tag} — starting fresh"
        mkdir -p "$(dirname "$JOURNAL")"
        echo "$tag" > "${JOURNAL}.tag"
        : > "$JOURNAL"
    fi
    run_step acquire-cosign
    run_step download
    run_step verify
    run_step extract-install
    # Finished: drop the cached downloads; the journal stays for the wizard.
    rm -rf "$WORK"
}

if [[ "${1:-}" == "--uninstall" ]]; then
    uninstall
    exit 0
fi

if [[ "${AEGIS_INSTALL_STEPS_ONLY:-}" == "1" ]]; then
    # Test hook: run only the network-free steps and exit. Pin the tag so
    # resolve-release cannot hit the network.
    export AEGIS_CLI_VERSION="${AEGIS_CLI_VERSION:-v0.0.0}"
    step_resolve_platform
    step_resolve_release
    exit 0
fi

main
