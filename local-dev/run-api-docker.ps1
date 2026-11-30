# Lance l'API CarnetAdresse dans un conteneur Linux (.NET 10 SDK).
# Pourquoi : Smart App Control bloque les DLL compilees localement sous Windows.
# Postgres reste celui de Windows (joint via host.docker.internal).
param([int]$Port = 5164)

$root = Split-Path $PSScriptRoot -Parent
$db = Get-Content (Join-Path $PSScriptRoot 'db.env') -Raw | ConvertFrom-StringData
$cs = "Host=host.docker.internal;Port=5432;Database=$($db.PG_DB);Username=$($db.PG_USER);Password=$($db.PG_PASSWORD)"

docker rm -f diti2026-api 2>$null | Out-Null
docker run --rm --name diti2026-api `
  -p "${Port}:8080" `
  -v "${root}:/src:ro" `
  -v diti2026-nuget:/root/.nuget/packages `
  -v diti2026-tools:/root/.dotnet/tools `
  -e ASPNETCORE_ENVIRONMENT=Development `
  -e ASPNETCORE_URLS=http://+:8080 `
  -e DOTNET_CLI_TELEMETRY_OPTOUT=1 `
  -e "ConnectionStrings__DefaultConnection=$cs" `
  mcr.microsoft.com/dotnet/sdk:10.0 bash /src/local-dev/run.sh
