# cicd-lab: Gitea + Jenkins + App

Pełny lokalny pipeline CI/CD z Gitea i Jenkins.

## Architektura

```
┌─────────────────┐    git push    ┌──────────┐   webhook   ┌──────────┐
│    Developer    │ ─────────────► │  Gitea   │ ──────────► │ Jenkins  │
│      (kod)      │                │  :3000   │             │  :8082   │
└─────────────────┘                └──────────┘             └──────────┘
                                                                  │
                                           ┌──────────────────────┼──────┐
                                           │  1. git clone               │
                                           │  2. npm install             │
                                           │  3. nx build                │
                                           │  4. cp dist → static-server │
                                           └──────────────┬──────────────┘
                                                          ▼
┌────────────────────────────────────────────────────────────────────────┐
│  RUNTIME                                                               │
│  ┌──────────┐      ┌──────────┐      ┌──────────────┐                  │
│  │   edge   │ ───► │ backend  │      │ static-server│                  │
│  │  :8080   │ ───► │  :8000   │      │   (nginx)    │                  │
│  └──────────┘      └──────────┘      └──────────────┘                  │
│       │                                     ▲                          │
│       └─────────────────────────────────────┘                          │
└────────────────────────────────────────────────────────────────────────┘
```

## Porty

| Serwis | Port | URL |
|--------|------|-----|
| Aplikacja (edge) | 8080 | http://localhost:8080 |
| Gitea | 3000 | http://localhost:3000 |
| Jenkins | 8082 | http://localhost:8082 |
| Gitea SSH | 2222 | ssh://git@localhost:2222 |

## Quick Start

### 1. Uruchom infrastrukturę

```bash
cd infra
cp .env.example .env
# Edytuj .env i wstaw swoje credentials

docker compose up -d
```

### 2. Skonfiguruj Gitea (pierwszy raz)

1. Otwórz http://localhost:3000
2. Przy pierwszym uruchomieniu - kliknij "Install Gitea" (domyślne ustawienia OK)
3. Zarejestruj konto administratora
4. Utwórz nowe repozytorium: `cicd-lab`

### 3. Pobierz hasło admina Jenkins

```bash
docker compose exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

### 4. Skonfiguruj Jenkins (pierwszy raz)

1. Otwórz http://localhost:8082
2. Wklej hasło z poprzedniego kroku
3. Zainstaluj sugerowane pluginy
4. Utwórz konto administratora
5. Zainstaluj dodatkowe pluginy:
   - Manage Jenkins → Plugins → Available plugins
   - Wyszukaj i zainstaluj:
     - **Gitea** - integracja z Gitea (serwer Git)
     - **Build Authorization Token Root** - webhook bez CSRF (omija "No valid crumb")
     - **NodeJS** - instalacja Node.js/npm w pipeline
     - **Pipeline: Stage View** - wizualizacja etapów buildu
   - Restart Jenkins
6. Skonfiguruj NodeJS:
   - Manage Jenkins → Tools
   - Sekcja **NodeJS installations** → Add NodeJS
   - Name: `NodeJS`, Version: `20.x` (lub inna)
   - Save
7. Skonfiguruj uprawnienia:
   - Manage Jenkins → Security
   - Authorization: **Anyone can do anything** (dla lokalnego laba OK)
   - Save

### 5. Utwórz Pipeline w Jenkins

1. New Item → "cicd-lab" → Pipeline
2. W sekcji **Build Triggers**:
   - Zaznacz **"Trigger builds remotely"**
   - Authentication Token: `gitea-trigger`
3. W sekcji **Pipeline**:
   - Definition: **Pipeline script from SCM**
   - SCM: **Git**
   - Repository URL: `http://gitea:3000/<user>/cicd-lab.git`
   - Credentials: dodaj username/password z Gitea
   - Branch: `*/main`
   - Script Path: `Jenkinsfile`
4. Save

### 6. Skonfiguruj Webhook w Gitea

1. W Gitea: Settings → Webhooks → Add Webhook → Gitea
2. Target URL: `http://jenkins:8080/buildByToken/build?job=cicd-lab&token=gitea-trigger`
   (używamy `jenkins` - nazwa serwisu w Docker network)
3. HTTP Method: POST
4. Trigger: Push Events
5. Active: ✓

### 7. Wypchnij kod do Gitea

```bash
# Jeśli klonowałeś z GitHub - masz już origin
# Dodaj lokalne Gitea jako drugi remote:
git remote add gitea http://localhost:3000/<user>/cicd-lab.git
git push gitea main

# LUB jeśli zaczynasz od zera:
git init
git add .
git commit -m "Initial commit"
git remote add gitea http://localhost:3000/<user>/cicd-lab.git
git push -u gitea main
```

**Dla innych użytkowników tego laba:**
1. Sklonuj repo z GitHub
2. Uruchom `cd infra && docker compose up -d`
3. Skonfiguruj Gitea + Jenkins (kroki 2-6)
4. Dodaj remote `gitea` i wypchnij kod

### 8. Obserwuj pipeline

1. Jenkins automatycznie wykryje push (webhook)
2. Otwórz http://localhost:8082 → cicd-lab → Build History
3. Po zakończeniu: http://localhost:8080 → Twoja aplikacja!

## Struktura

```
cicd-lab/
├── backend/             # FastAPI
├── frontend/            # React (Nx)
├── infra/
│   ├── docker-compose.yml
│   ├── edge-nginx.conf
│   ├── static-nginx.conf
│   └── .env.example
├── Jenkinsfile          # Pipeline definition
└── README.md
```

## Troubleshooting

### Jenkins nie widzi repo Gitea
- Upewnij się że używasz `http://gitea:3000/...` (nie localhost)
- Dodaj credentials w Jenkins (username/password z Gitea)

### Webhook zwraca błąd "Not found" lub nie działa
- Sprawdź czy plugin **Build Authorization Token Root** jest zainstalowany
- Sprawdź czy job ma ustawiony token w "Trigger builds remotely"
- URL webhooka: `http://jenkins:8080/buildByToken/build?job=cicd-lab&token=gitea-trigger`

### Webhook zwraca 403 "No valid crumb"
- Zainstaluj plugin **Build Authorization Token Root**
- Użyj URL z `/buildByToken/` zamiast `/job/.../build`

### Webhook zwraca 403 "Authentication required"
- Manage Jenkins → Security → Authorization: "Anyone can do anything"
- Restart Jenkins po zmianie

### Gitea blokuje webhook ("ALLOWED_HOST_LIST")
- Sprawdź czy w docker-compose.yml jest: `GITEA__webhook__ALLOWED_HOST_LIST=jenkins`
- Restart Gitea: `docker compose up -d gitea`

### Static-server pokazuje stare pliki
```bash
docker compose exec static-server ls -la /usr/share/nginx/html
docker compose restart static-server
```

### Reset wszystkiego
```bash
docker compose down -v  # -v usuwa volumes
docker compose up -d
```
