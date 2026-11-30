# Carnet d'adresses — ASP.NET Core 10 + Angular 22

Projet de cours (DITI5 ISI, C#) : une API REST de gestion de contacts en **architecture en oignon**, sécurisée par **JWT**, et son front **Angular**.

## Fonctionnalités

- Inscription, connexion et déconnexion (ASP.NET Identity + JWT)
- Jeton d'accès court + **refresh token** avec rotation, rafraîchi automatiquement par le front
- CRUD des contacts avec suppression logique (`IsDeleted`)
- Email et téléphone uniques parmi les contacts actifs
- Front : recherche, validation des formulaires, mode sombre, affichage mobile

## Architecture

```
Domain/          Entités (Contact, BaseEntity), exceptions, interfaces des dépôts
Application/     DTO, services (ContactService), AutoMapper
Infrastructure/  EF Core + PostgreSQL : AppDbContext, dépôts, Unit of Work, migrations
CarnetAdresse/   API Web : contrôleurs, Identity/JWT, middleware d'erreurs, CORS
carnet-adresse-web/  Front Angular 22 (standalone, signals, zoneless)
local-dev/       Scripts pour lancer l'API dans Docker
```

## API

| Méthode | Route | Auth |
|---|---|---|
| POST | `/api/authenticate/register` | — |
| POST | `/api/authenticate/login` | — |
| POST | `/api/authenticate/refresh-token` | — |
| POST | `/api/authenticate/revoke` | — |
| GET | `/api/contacts` | JWT |
| GET | `/api/contacts/{id}` | JWT |
| POST | `/api/contacts` | JWT |
| PUT | `/api/contacts/{id}` | JWT |
| DELETE | `/api/contacts/{id}` | JWT |

Swagger UI : http://localhost:5164/swagger (environnement Development).

## Lancer le projet

Prérequis : PostgreSQL, Node.js 22+, et soit le SDK .NET 10, soit Docker.

### 1. Base de données

Créer un utilisateur et une base dédiés (en tant que `postgres`) :

```sql
CREATE ROLE carnet_app LOGIN PASSWORD 'mot-de-passe';
CREATE DATABASE "CarnetAdresseTP" OWNER carnet_app;
```

### 2. API

**Avec le SDK .NET 10** : adapter `ConnectionStrings:DefaultConnection` (par exemple avec `dotnet user-secrets`), puis :

```bash
dotnet tool install -g dotnet-ef
dotnet ef database update --project Infrastructure --startup-project CarnetAdresse --context AppDbContext
dotnet ef database update --project CarnetAdresse --startup-project CarnetAdresse --context ApplicationDbContext
dotnet run --project CarnetAdresse --launch-profile http
```

**Avec Docker** (utile si Windows Smart App Control bloque les DLL compilées localement) : copier `local-dev/db.env.example` en `local-dev/db.env`, y mettre le mot de passe, puis :

```powershell
./local-dev/run-api-docker.ps1
```

Le script compile, applique les migrations et sert l'API sur http://localhost:5164 ; PostgreSQL reste celui de la machine (`host.docker.internal`).

### 3. Front

```bash
cd carnet-adresse-web
npm install
npm start
```

Application : http://localhost:4200 (l'URL de l'API est dans `src/app/core/api.config.ts`).

## Configuration

`CarnetAdresse/appsettings.json` contient les valeurs par défaut du cours (connexion PostgreSQL, clé JWT, durées des jetons). Pour un vrai déploiement, ces valeurs doivent venir de variables d'environnement ou d'un coffre de secrets.
