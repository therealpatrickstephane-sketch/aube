# Git guide (short version)
Rulesets on `main` and `develop`: Active, block deletion and force push, require a pull request and the `build` check.

Feature: `git switch develop` → `git pull` → `git switch -c feature/name` → `git add .` → `git commit -m "feat: ..."` → `git push -u origin feature/name` → PR into `develop` → merge → `git switch develop` → `git pull` → `git branch -d feature/name`.

Release: PR `develop` → `main`, merge commit (no squash).

Conflict: `git fetch origin`, `git merge origin/develop`, fix the markers, `git add .`, `git commit`, `git push`.
