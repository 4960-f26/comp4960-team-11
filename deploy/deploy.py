"""Stage and activate a matching frontend and backend release on the Mac."""

import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen


def activate(current: Path, target: Path) -> None:
    temporary = current.with_name(f".current-{os.getpid()}")
    temporary.symlink_to(target)
    try:
        temporary.replace(current)
    finally:
        temporary.unlink(missing_ok=True)


def restart_backend() -> None:
    service = f"gui/{os.getuid()}/com.joshnardone.comp4960-team11.backend"
    subprocess.run(["launchctl", "kickstart", "-k", service], check=True)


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


def deploy(release_id: str) -> None:
    if not re.fullmatch(r"[0-9]+-[0-9]+-[a-f0-9]{40}", release_id):
        raise ValueError("Invalid release ID")

    source = Path(__file__).resolve().parents[1]
    state = Path.home() / "Sites/comp4960-team11"
    current = state / "current"
    previous = current.resolve(strict=True)
    if not current.is_symlink() or not (source / "frontend/dist/index.html").is_file():
        raise RuntimeError("Expected a configured host and a built frontend")

    release = state / "releases" / release_id
    release.mkdir(parents=True)
    for name in ("pyproject.toml", "uv.lock", "README.md"):
        shutil.copy2(source / name, release / name)
    shutil.copytree(source / "backend", release / "backend")
    frontend = release / "frontend/dist"
    shutil.copytree(source / "frontend/dist", frontend)
    (frontend / "deployment-id.txt").write_text(f"{release_id}\n", encoding="utf-8")
    subprocess.run(
        ["/opt/homebrew/bin/uv", "sync", "--locked", "--no-dev", "--python", "3.12"],
        cwd=release,
        check=True,
    )

    activate(current, release)
    try:
        restart_backend()
        verify(release_id)
    except (Exception, KeyboardInterrupt):
        activate(current, previous)
        restart_backend()
        raise
    print(f"Deployed {release_id}")


if __name__ == "__main__":
    deploy(sys.argv[1])
