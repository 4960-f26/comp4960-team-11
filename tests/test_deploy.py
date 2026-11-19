import subprocess
from pathlib import Path
from unittest.mock import call

import pytest

from deploy import deploy


def launchd_result(
    returncode: int = 0, stdout: str = "", stderr: str = ""
) -> subprocess.CompletedProcess[str]:
    return subprocess.CompletedProcess([], returncode, stdout, stderr)


def test_activate_atomically_replaces_current_symlink(tmp_path: Path) -> None:
    previous = tmp_path / "previous"
    release = tmp_path / "release"
    previous.mkdir()
    release.mkdir()
    current = tmp_path / "current"
    current.symlink_to(previous)

    deploy.activate(current, release)

    assert current.is_symlink()
    assert current.resolve() == release
    assert not list(tmp_path.glob(".current-*"))


def test_ensure_backend_service_returns_when_service_is_loaded(monkeypatch) -> None:
    run_calls = []

    def fake_run(*args, **kwargs):
        run_calls.append((args, kwargs))
        return launchd_result()

    monkeypatch.setattr(deploy.subprocess, "run", fake_run)

    deploy.ensure_backend_service()

    assert len(run_calls) == 1
    assert run_calls[0][0][0] == [
        deploy.LAUNCHCTL,
        "print",
        deploy.launchd_service(),
    ]


def test_ensure_backend_service_bootstraps_existing_plist(
    monkeypatch, tmp_path: Path
) -> None:
    plist = tmp_path / "backend.plist"
    plist.touch()
    calls = []

    def fake_run(command, **kwargs):
        calls.append(call(command, **kwargs))
        if command[1] == "print":
            return launchd_result(returncode=113, stderr="Could not find service")
        return launchd_result()

    monkeypatch.setattr(deploy, "service_plist", lambda: plist)
    monkeypatch.setattr(deploy.subprocess, "run", fake_run)

    deploy.ensure_backend_service()

    assert calls == [
        call(
            [deploy.LAUNCHCTL, "print", deploy.launchd_service()],
            capture_output=True,
            text=True,
            check=False,
        ),
        call([deploy.PLUTIL, "-lint", str(plist)], check=True),
        call(
            [
                deploy.LAUNCHCTL,
                "bootstrap",
                deploy.launchd_domain(),
                str(plist),
            ],
            check=True,
        ),
        call(
            [deploy.LAUNCHCTL, "enable", deploy.launchd_service()], check=True
        ),
    ]


def test_ensure_backend_service_explains_when_plist_is_missing(
    monkeypatch, tmp_path: Path
) -> None:
    missing_plist = tmp_path / "missing.plist"
    monkeypatch.setattr(deploy, "service_plist", lambda: missing_plist)
    monkeypatch.setattr(
        deploy,
        "launchd_status",
        lambda: launchd_result(returncode=113),
    )

    with pytest.raises(RuntimeError, match=str(missing_plist)):
        deploy.ensure_backend_service()


def test_restart_backend_waits_until_service_remains_running(
    monkeypatch, tmp_path: Path
) -> None:
    statuses = iter(
        [
            launchd_result(stdout="state = spawn scheduled"),
            launchd_result(stdout="state = running"),
            launchd_result(stdout="state = running"),
            launchd_result(stdout="state = running"),
            launchd_result(stdout="state = running"),
        ]
    )
    run_calls = []
    monkeypatch.setattr(deploy, "launchd_status", lambda: next(statuses))
    monkeypatch.setattr(deploy.time, "sleep", lambda _seconds: None)
    monkeypatch.setattr(
        deploy.subprocess,
        "run",
        lambda *args, **kwargs: run_calls.append((args, kwargs)),
    )

    deploy.restart_backend(tmp_path)

    assert run_calls == [
        (
            ([deploy.LAUNCHCTL, "kickstart", "-k", deploy.launchd_service()],),
            {"check": True},
        )
    ]


def test_restart_backend_reports_launchd_status_and_error_log(
    monkeypatch, tmp_path: Path
) -> None:
    status = launchd_result(
        stdout="state = spawn scheduled\nlast exit code = 3\n"
    )
    monkeypatch.setattr(deploy, "launchd_status", lambda: status)
    monkeypatch.setattr(deploy.time, "sleep", lambda _seconds: None)
    monkeypatch.setattr(deploy.subprocess, "run", lambda *args, **kwargs: None)

    with pytest.raises(RuntimeError) as error:
        deploy.restart_backend(tmp_path)

    message = str(error.value)
    assert "state = spawn scheduled" in message
    assert "last exit code = 3" in message
    assert str(tmp_path / "backend.error.log") in message


def test_failed_release_restores_previous_and_preserves_original_error(
    monkeypatch, tmp_path: Path, capsys
) -> None:
    previous = tmp_path / "previous"
    release = tmp_path / "release"
    previous.mkdir()
    release.mkdir()
    current = tmp_path / "current"
    current.symlink_to(previous)
    restart_calls = 0

    def failing_restart(_state: Path) -> None:
        nonlocal restart_calls
        restart_calls += 1
        if restart_calls == 2:
            raise RuntimeError("rollback restart failed")

    monkeypatch.setattr(deploy, "restart_backend", failing_restart)
    monkeypatch.setattr(
        deploy,
        "verify",
        lambda _release_id: (_ for _ in ()).throw(OSError("health check failed")),
    )

    with pytest.raises(OSError, match="health check failed"):
        deploy.activate_and_verify(
            current,
            release,
            previous,
            "release-id",
            tmp_path,
        )

    assert current.resolve() == previous
    assert restart_calls == 2
    assert "rollback restart failed" in capsys.readouterr().err
