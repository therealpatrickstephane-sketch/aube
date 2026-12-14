# Étape 1 : du projet local au premier push

## 1. Vue d'ensemble

```
Navigateur → web (nginx + React) → api (Express) → db (MySQL)
```

- **Dockerfile** : la recette pour fabriquer une image.
- **Image** : le paquet prêt à lancer.
- **Conteneur** : une image en cours d'exécution.
- **Volume** : l'endroit où les données sont conservées.
- **Compose** : le fichier qui lance et relie tous les conteneurs.

## 2. Prérequis

Installer Docker Desktop (et le démarrer) et Git, avoir un compte GitHub.

| Commande | Rôle |
|---|---|
| `git --version` | Vérifie que Git est installé |
| `docker compose version` | Vérifie que Compose est disponible |

## 3. Organisation du projet

```
aube/
├── compose.yml          les trois services
├── .env                 secrets locaux (jamais sur GitHub)
├── .env.example         modèle de .env (sur GitHub)
├── .gitignore           ce que Git ignore
├── backend/             API Express + Dockerfile
├── frontend/            React + nginx + Dockerfile
├── .github/workflows/   vérification automatique (CI)
└── docs/                documentation
```

## 4. Configurer `compose.yml`

Le fichier s'écrit à la main à la racine (`docker.yaml` n'est pas un nom que Compose reconnaît seul).

```yaml
services:
  db:
    image: mysql:8.4                 # image officielle
    restart: unless-stopped          # redémarre sauf arrêt volontaire
    environment:
      MYSQL_DATABASE: aube           # base créée au 1er démarrage
      MYSQL_USER: aube               # utilisateur de l'application
      MYSQL_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD manquant dans .env}
      MYSQL_RANDOM_ROOT_PASSWORD: "yes"   # mot de passe root aléatoire
    volumes: [mysql_data:/var/lib/mysql]  # conserve les données
    healthcheck:                     # MySQL est-il prêt ?
      test: ["CMD-SHELL", "mysqladmin ping -h 127.0.0.1 -u$$MYSQL_USER -p$$MYSQL_PASSWORD"]
      interval: 5s                   # un essai toutes les 5 s
      retries: 20                    # échecs tolérés
      start_period: 30s              # délai de grâce au démarrage
  api:
    build: ./backend                 # construit avec backend/Dockerfile
    restart: unless-stopped
    environment:
      DB_HOST: db                    # le nom du service sert d'adresse
      DB_PASSWORD: ${DB_PASSWORD}
    depends_on:
      db: { condition: service_healthy }  # attend que MySQL soit prêt
  web:
    build: ./frontend
    restart: unless-stopped
    ports: ["${WEB_PORT:-8080}:80"]  # port machine:port conteneur
    depends_on: [api]
volumes:
  mysql_data:                        # déclaration du volume
```

- `${VAR}` lit une valeur dans `.env`.
- `:-8080` donne une valeur par défaut ; `:?message` arrête avec une erreur si la valeur manque.
- `$$` transmet un `$` au conteneur.
- Seul `web` est accessible depuis ta machine.
- L'indentation se fait avec des espaces, jamais des tabulations.

## 5. Les Dockerfiles

| Instruction | Rôle |
|---|---|
| `FROM` | Image de départ |
| `WORKDIR` | Dossier de travail dans l'image |
| `COPY` | Copie des fichiers |
| `RUN` | Commande exécutée pendant la construction |
| `ENV` | Variable d'environnement |
| `USER` | Utilisateur qui exécute l'application |
| `CMD` | Commande lancée au démarrage |

Les deux utilisent un **build en deux étapes** : la première compile, la seconde ne garde que le nécessaire. `.dockerignore` exclut `node_modules`, `dist` et `.env`.

## 6. Lancer en local (PowerShell)

```powershell
cd C:\Dev\Blog\app\aube
Set-Content .env "WEB_PORT=8080","DB_PASSWORD=TonMotDePasse"
docker compose up --build -d
docker compose ps
```

| Commande | Rôle |
|---|---|
| `cd` | Entre dans le dossier du projet |
| `Set-Content .env ...` | Crée ou **remplace** `.env` |
| `up` | Crée et démarre les conteneurs |
| `--build` | Reconstruit les images |
| `-d` | Laisse tourner en arrière-plan |
| `docker compose ps` | Affiche l'état des conteneurs |

Site : http://localhost:8080

### Commandes utiles

| Commande | Rôle |
|---|---|
| `docker compose config` | Vérifie le fichier (affiche aussi les secrets) |
| `docker compose logs -f api` | Suit les messages de l'API (Ctrl+C pour quitter) |
| `docker compose down` | Arrête et supprime les conteneurs, garde les données |
| `docker compose down -v` | Supprime aussi les volumes : **la base est effacée** |

### Erreur rencontrée

`required variable DB_PASSWORD is missing` : `.env` est absent ou ne contient pas `DB_PASSWORD`.

Changer ensuite `DB_PASSWORD` ne modifie pas le mot de passe d'une base déjà créée.

## 7. Premier push

Sur GitHub, créer un dépôt **vide** nommé `aube` (sans README, .gitignore ni licence).

```powershell
git init -b main
git add .
git status
git commit -m "chore: fondations"
git remote add origin https://github.com/TON_COMPTE/aube.git
git push -u origin main
git switch -c develop
git push -u origin develop
```

| Commande | Rôle |
|---|---|
| `git init -b main` | Crée le dépôt local sur la branche `main` |
| `git add .` | Prépare les fichiers pour le commit |
| `git status` | Montre ce qui sera enregistré |
| `git commit -m "..."` | Enregistre une version avec un message |
| `git remote add origin URL` | Relie le dépôt local à GitHub |
| `git push -u origin main` | Envoie `main` et mémorise la destination |
| `git switch -c develop` | Crée `develop` et s'y place |
| `git push -u origin develop` | Envoie `develop` |

Si Git demande ton identité :

```powershell
git config --global user.name "Ton Nom"
git config --global user.email "ton@email.com"
```

**Avant chaque commit** : `.env` ne doit pas apparaître dans `git status`. `.env.example` doit y être, avec une valeur fictive.

## 8. La suite

```
feature/xxx → PR → develop (test) → PR → main (production)
```

Prochaine étape : la première pull request, vérifiée automatiquement par la CI.
