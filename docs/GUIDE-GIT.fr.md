# Guide Git : règles, fonctionnalités, pull requests et merges

## 1. Les branches
| Branche | Rôle | Durée |
|---|---|---|
| `main` | version de production | permanente |
| `develop` | version de test, où les fonctionnalités se rassemblent | permanente |
| `feature/nom` | une seule fonctionnalité | supprimée après fusion |
| `fix/nom` | une correction | supprimée après fusion |
| `hotfix/nom` | urgence en production | supprimée après fusion |

## 2. Protéger les branches (Rulesets)
Utilité : personne, toi compris, ne casse `main` par un push direct.

1. **Settings → Rules → Rulesets → New branch ruleset**.
2. **Ruleset name** : `protection`.
3. **Enforcement status : Active**. Désactivée, la règle ne fait rien.
4. Laisser **Bypass list** vide : aucune exception.
5. **Target branches → Add target → Include by pattern** : `main`, puis `develop`.
6. **Restrict deletions** : empêche de supprimer la branche.
7. **Block force pushes** : empêche de réécrire l'historique.
8. **Require a pull request before merging** : tout passe par une PR. **Required approvals : 0** si tu travailles seul (1 en équipe), car on n'approuve pas sa propre PR.
9. **Require status checks to pass → Add checks** : `build`. Une PR qui ne construit pas ne peut pas être fusionnée. Le check n'est proposé qu'après avoir tourné au moins une fois.
10. **Create**.

Vérification : un push direct sur `develop` doit être refusé. Sur un dépôt privé avec un compte gratuit, les règles peuvent ne pas s'appliquer.

## 3. Ajouter une fonctionnalité

### a. Partir d'une base à jour
    git status
    git switch develop
    git pull
`status` : rien ne doit traîner. `switch` change de branche. `pull` récupère les nouveautés.

### b. Créer la branche
    git switch -c feature/ma-fonction
`-c` crée la branche et s'y place.

### c. Coder, tester, enregistrer
    docker compose up --build -d
    git status
    git diff
    git add .
    git commit -m "feat: description courte"
Préfixes : `feat` (ajout), `fix` (correction), `docs`, `chore` (entretien), `refactor`.

### d. Envoyer
    git push -u origin feature/ma-fonction
Les push suivants : `git push`.

### e. Ouvrir la PR
**Compare & pull request**, **base : develop**, **compare : feature/ma-fonction**. Décris quoi, pourquoi, et comment tester.

### f. Vérifier et fusionner
Attendre `build` vert et relire **Files changed**. Pour corriger : commit puis `git push` sur la même branche, la PR se met à jour.

### g. Nettoyer
    git switch develop
    git pull
    git branch -d feature/ma-fonction
Puis **Delete branch** sur GitHub (jamais `develop` ni `main`). Après un *squash*, Git peut exiger `-D` : vérifie d'abord que la PR est **Merged**.

## 4. Choisir le type de merge
| Option | Effet | Quand |
|---|---|---|
| Create a merge commit | garde tous les commits et ajoute un commit de fusion | `develop` → `main` |
| Squash and merge | un seul commit | feature → `develop` avec plein de petits commits |
| Rebase and merge | recopie les commits, sans commit de fusion | plus tard |

Ne pas faire de squash entre `develop` et `main` : les deux historiques divergent et les conflits reviennent.

## 5. Mettre en production
PR **base : main**, **compare : develop**, check vert, **merge commit**.

## 6. Résoudre un conflit
Deux branches ont modifié les mêmes lignes.

    git switch feature/ma-fonction
    git fetch origin
    git merge origin/develop
Ouvre les fichiers signalés, choisis le bon code entre `<<<<<<<`, `=======` et `>>>>>>>`, et supprime ces marqueurs. Puis teste et :

    git add .
    git commit
    git push
Si tu veux annuler la fusion en cours : `git merge --abort`.

## 7. Urgence en production
    git switch main
    git pull
    git switch -c hotfix/nom
Corriger, commit, push, PR vers `main`. Ensuite, ouvrir aussi une PR qui ramène la correction dans `develop`.

## 8. Dépannage
| Situation | Commande |
|---|---|
| Voir la branche actuelle | `git branch` |
| Modifié sur `develop` par erreur, sans commit | `git switch -c feature/nom` |
| Mettre de côté un travail | `git stash -u`, puis `git stash pop` |
| Retirer un fichier préparé | `git restore --staged fichier` |
| Annuler un commit déjà envoyé | `git revert HASH`, puis PR |
| Historique | `git log --oneline --graph -15` |

Un secret envoyé sur GitHub doit être **remplacé immédiatement** : le supprimer du fichier ne suffit pas.
