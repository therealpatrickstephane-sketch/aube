# Lot 1 : fondations

## La carte
feature/xxx → PR → develop (serveur de test) → PR → main (production)

Lots : 1 fondations · 2 comptes et admin (publication, liens YouTube) · 3 commentaires · 4 serveur de test · 5 production (domaine, HTTPS, sauvegardes).

## 1. Les outils
Installe Git et Docker Desktop (sous Linux : Docker Engine + plugin Compose). Vérifie : `git --version` et `docker compose version`.

## 2. Lancer en local
    cp .env.example .env
    docker compose up --build -d
    docker compose ps
    docker compose logs -f api
Ouvre http://localhost:8080. `docker compose down` arrête tout ; ajouter `-v` efface la base.

## 3. Comprendre les conteneurs
- Image : le paquet construit par un Dockerfile. Conteneur : une image en cours d'exécution.
- Build en deux étapes : la 1re compile, la 2e ne garde que le nécessaire.
- Compose relie db (MySQL), api et web ; ils s'appellent par leur nom de service.
- Seul web est exposé : nginx sert React et relaie /api vers l'API.
- Le volume mysql_data conserve les données entre redémarrages.

## 4. GitHub
Crée un dépôt vide `aube` sur github.com, puis :

    git init -b main
    git add .
    git commit -m "chore: fondations"
    git remote add origin https://github.com/TON_COMPTE/aube.git
    git push -u origin main
    git switch -c develop
    git push -u origin develop

## 5. Ta première pull request
    git switch develop
    git switch -c feature/sous-titre
Modifie `intro` dans frontend/src/main.tsx, puis :

    git commit -am "feat: nouveau sous-titre"
    git push -u origin feature/sous-titre
Sur GitHub : Compare & pull request, base = **develop**. Attends la CI verte, relis Files changed, puis Merge. Ensuite :

    git switch develop
    git pull

## 6. Protéger les branches
Settings → Rules → Rulesets : pour main et develop, exige une pull request et le check `build`. (Sur un dépôt privé gratuit, la règle peut ne pas être appliquée.)

## À noter
Après un premier `npm install` dans backend et frontend, committe les package-lock.json : les versions seront figées.
