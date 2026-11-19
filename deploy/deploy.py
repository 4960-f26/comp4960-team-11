"""Stage and activate a matching frontend and backend release on the Mac."""

import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen

LAUNCHCTL = "/bin/launchctl"
PLUTIL = "/usr/bin/plutil"
UV = "/opt/homebrew/bin/uv"
SERVICE_LABEL = "com.joshnardone.comp4960-team11.backend"


def activate(current: Path, target: Path) -> None:
    temporary = current.with_name(f".current-{os.getpid()}")
    temporary.symlink_to(target)
    try:
        temporary.replace(current)
    finally:
        temporary.unlink(missing_ok=True)


def launchd_domain() -> str:
    return f"gui/{os.getuid()}"


def launchd_service() -> str:
    return f"{launchd_domain()}/{SERVICE_LABEL}"


def service_plist() -> Path:
    return Path.home() / "Library/LaunchAgents" / f"{SERVICE_LABEL}.plist"


def launchd_status() -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [LAUNCHCTL, "print", launchd_service()],
        capture_output=True,
        text=True,
        check=False,
    )


def ensure_backend_service() -> None:
    if launchd_status().returncode == 0:
        return

    plist = service_plist()
    if not plist.is_file():
        raise RuntimeError(
            f"Backend LaunchAgent is not loaded and its plist is missing: {plist}"
        )

    subprocess.run([PLUTIL, "-lint", str(plist)], check=True)
    subprocess.run(
        [LAUNCHCTL, "bootstrap", launchd_domain(), str(plist)], check=True
    )
    subprocess.run([LAUNCHCTL, "enable", launchd_service()], check=True)


def _status_summary(output: str) -> str:
    useful = (
        line.strip()
        for line in output.splitlines()
        if any(key in line for key in ("state =", "pid =", "last exit code ="))
    )
    return "; ".join(useful) or "launchd did not report service state"


def restart_backend(state: Path) -> None:
    subprocess.run([LAUNCHCTL, "kickstart", "-k", launchd_service()], check=True)

    consecutive_running_checks = 0
    status = launchd_status()
    for _ in range(40):
        if status.returncode == 0 and "state = running" in status.stdout:
            consecutive_running_checks += 1
            if consecutive_running_checks == 4:
                return
        else:
            consecutive_running_checks = 0
        time.sleep(0.25)
        status = launchd_status()

    details = _status_summary(status.stdout or status.stderr)
    error_log = state / "backend.error.log"
    raise RuntimeError(
        f"Backend LaunchAgent did not remain running ({details}). "
        f"Inspect {error_log}"
    )


def verify(release_id: str) -> None:
    base_url = "http://127.0.0.1:3001"
    for attempt in range(30):
        try:
            with urlopen(f"{base_url}/deployment-id.txt", timeout=2) as response:
                if response.read().decode().strip() != release_id:
                    raise OSError("Caddy is not serving the expected release")
            with urlopen(f"{base_url}/health", timeout=2) as response:
                if response.status == 200:
                    return
        except OSError:
            if attempt == 29:
                raise
        time.sleep(1)


def activate_and_verify(
    current: Path,
    release: Path,
    previous: Path,
    release_id: str,
    state: Path,
) -> None:
    activate(current, release)
    try:
        restart_backend(state)
        verify(release_id)
    except (OSError, RuntimeError, subprocess.SubprocessError, KeyboardInterrupt):
        activate(current, previous)
        try:
            restart_backend(state)
        except (OSError, RuntimeError, subprocess.SubprocessError) as rollback_error:
            print(
                f"Rollback restored {previous}, but its backend restart failed: "
                f"{rollback_error}",
                file=sys.stderr,
            )
        raise


def deploy(release_id: str) -> None:
    if not re.fullmatch(r"[0-9]+-[0-9]+-[a-f0-9]{40}", release_id):
        raise ValueError("Invalid release ID")

    source = Path(__file__).resolve().parents[1]
    state = Path.home() / "Sites/comp4960-team11"
    current = state / "current"
    previous = current.resolve(strict=True)
    if not current.is_symlink() or not (source / "frontend/dist/index.html").is_file():
        raise RuntimeError("Expected a configured host and a built frontend")
    ensure_backend_service()

    release = state / "releases" / release_id
    release.mkdir(parents=True)
    for name in ("pyproject.toml", "uv.lock", "README.md"):
        shutil.copy2(source / name, release / name)
    shutil.copytree(source / "backend", release / "backend")
    frontend = release / "frontend/dist"
    shutil.copytree(source / "frontend/dist", frontend)
    (frontend / "deployment-id.txt").write_text(f"{release_id}\n", encoding="utf-8")
    subprocess.run(
        [UV, "sync", "--locked", "--no-dev", "--python", "3.12"],
        cwd=release,
        check=True,
    )

    activate_and_verify(current, release, previous, release_id, state)
    print(f"Deployed {release_id}")


if __name__ == "__main__":
    deploy(sys.argv[1])
