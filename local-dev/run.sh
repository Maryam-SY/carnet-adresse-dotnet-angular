#!/usr/bin/env bash
# Execute DANS le conteneur (voir run-api-docker.ps1). /src = le projet monte en lecture seule.
set -e
mkdir -p /app
cd /src
tar --exclude=./.git --exclude=./.vs --exclude=./local-dev --exclude=./carnet-adresse-web --exclude='*/bin' --exclude='*/obj' -cf - . | tar -xf - -C /app
cd /app
export PATH="$PATH:/root/.dotnet/tools"
command -v dotnet-ef >/dev/null || dotnet tool install -g dotnet-ef --version '10.0.*'

echo '>>> build'
dotnet build CarnetAdresse/CarnetAdresse.csproj -v q -nologo

echo '>>> migrations Contacts (AppDbContext)'
dotnet ef database update --no-build --project Infrastructure --startup-project CarnetAdresse --context AppDbContext
echo '>>> migrations Identity (ApplicationDbContext)'
dotnet ef database update --no-build --project CarnetAdresse --startup-project CarnetAdresse --context ApplicationDbContext

echo '>>> API sur http://localhost:5164  (Swagger : http://localhost:5164/swagger)'
exec dotnet run --no-build --no-launch-profile --project CarnetAdresse
