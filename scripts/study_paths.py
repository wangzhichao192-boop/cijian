"""Resolve the user's iCloud study data directory cleanly without hardcoding usernames."""
import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]


def resolve_study_root(repo_root: Path | None = None) -> Path:
    root = (repo_root or REPO_ROOT).resolve()
    candidates: list[Path] = []
    env_root = os.environ.get("CIJIAN_STUDY_ROOT", "").strip()
    if env_root:
        candidates.append(Path(env_root).expanduser())
    # 1. Classic layout: <study_root>/网站/french-revision
    if len(root.parents) >= 2:
        candidates.append(root.parents[1])
    # 2. Unresolved symlink parent (if invoked through symlinked path)
    raw_root = Path(__file__).parent.parent
    if len(raw_root.parents) >= 2:
        candidates.append(raw_root.parents[1])
    # 3. Standard local study directory under user's Documents
    candidates.append(Path.home() / "Documents" / "University" / "2thSemester" / "法语")

    seen: set[Path] = set()
    for cand in candidates:
        try:
            resolved = cand.resolve()
        except OSError:
            continue
        if resolved in seen:
            continue
        seen.add(resolved)
        if (resolved / "单词库.md").is_file():
            return resolved
    raise FileNotFoundError(
        "Could not locate study root containing '单词库.md'. "
        "Set CIJIAN_STUDY_ROOT to your French study directory."
    )
