# Naplatko — lokalno okruženje jednim potezom.
#
#   .\start-local.ps1          # podiže Docker (baza + Redis), migracije, seed, API, worker i web
#   .\start-local.ps1 -Stop    # zaustavlja API, worker i web (Docker ostaje; `docker compose down` po potrebi)
#
# Preduslovi: Docker Desktop, Node >= 22, pnpm (repo ima .tools\bin\pnpm.cmd shim).
# Logovi: .tools\local-logs\*.log
# Demo nalog: demo@digitalni-asistent.ba / DemoLozinka123

param([switch]$Stop)

# `Continue` namjerno: PowerShell 5.1 pretvara stderr native komandi (docker WARNING) u grešku koja
# bi sa `Stop` prekinula skriptu. Svaki korak se provjerava preko $LASTEXITCODE i baca svoju poruku.
$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot
$logDir = Join-Path $root '.tools\local-logs'
$pidFile = Join-Path $logDir 'pids.json'
$pnpm = if (Test-Path (Join-Path $root '.tools\bin\pnpm.cmd')) {
  Join-Path $root '.tools\bin\pnpm.cmd'
} else {
  'pnpm'
}

function Say([string]$message) { Write-Host $message }

function Test-Port([int]$port) {
  return (Get-PortOwners $port).Count -gt 0
}

function Stop-ProcessSafe($processId) {
  if (-not $processId) { return }
  try { Stop-Process -Id $processId -Force -ErrorAction Stop } catch { }
}

# `Get-NetTCPConnection` zna biti nedostupan (politike/workspace), a `netstat` radi uvijek.
function Get-PortOwners([int]$port) {
  $owners = @()
  foreach ($line in (netstat -ano)) {
    if ($line -match "^\s*TCP\s+\S+:$port\s+\S+\s+LISTENING\s+(\d+)\s*$") {
      $owners += [int]$Matches[1]
    }
  }
  return @($owners | Select-Object -Unique)
}

function Read-State {
  if (-not (Test-Path $pidFile)) { return $null }
  try { return Get-Content $pidFile -Raw | ConvertFrom-Json } catch { return $null }
}

function Test-PidAlive($processId) {
  if (-not $processId) { return $false }
  return [bool](Get-Process -Id $processId -ErrorAction SilentlyContinue)
}

if ($Stop) {
  Say 'Zaustavljam Naplatko (API, worker, web)...'
  $state = Read-State
  if ($state) {
    foreach ($name in 'api', 'worker', 'web') { Stop-ProcessSafe $state.$name }
  }
  foreach ($port in 3000, 3001) {
    foreach ($owner in (Get-PortOwners $port)) { Stop-ProcessSafe $owner }
  }
  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
  Say 'Zaustavljeno. Baza i Redis ostaju u Dockeru (docker compose down ih gasi).'
  exit 0
}

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

# pnpm/corepack u workspace-u (radi i kad pnpm nije na PATH-u).
$env:PATH = "$(Join-Path $root '.tools\bin');$env:PATH"
if (Test-Path (Join-Path $root '.tools\corepack')) {
  $env:COREPACK_HOME = Join-Path $root '.tools\corepack'
}
if (Test-Path (Join-Path $root '.tools\pnpm-home')) {
  $env:PNPM_HOME = Join-Path $root '.tools\pnpm-home'
}
$env:npm_config_cache = Join-Path $root '.tools\npm-cache'

# 1. Docker engine
docker info *> $null
if ($LASTEXITCODE -ne 0) {
  $desktop = 'C:\Program Files\Docker\Docker\Docker Desktop.exe'
  if (-not (Test-Path $desktop)) {
    throw 'Docker Desktop nije instaliran, a engine ne radi. Instaliraj Docker Desktop pa pokreni ponovo.'
  }
  Say 'Pokrećem Docker Desktop...'
  Start-Process $desktop
  $ready = $false
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Seconds 3
    docker info *> $null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
  }
  if (-not $ready) { throw 'Docker engine nije spreman poslije 3 minuta. Otvori Docker Desktop pa pokušaj ponovo.' }
}

# 2. Baza i Redis
Say 'Podignem Postgres 16 + Redis 7...'
Push-Location $root
try {
  docker compose up -d *> $null
  $healthy = $false
  for ($i = 0; $i -lt 40; $i++) {
    $db = docker inspect --format '{{.State.Health.Status}}' digitalni-postgres 2>$null
    $redis = docker inspect --format '{{.State.Health.Status}}' digitalni-redis 2>$null
    if ($db -eq 'healthy' -and $redis -eq 'healthy') { $healthy = $true; break }
    Start-Sleep -Seconds 2
  }
  if (-not $healthy) { throw 'Postgres/Redis nisu zdravi poslije 80 s. Provjeri: docker compose ps' }

  # 3. Migracije + demo podaci (seed je idempotentan)
  Say 'Primjenjujem migracije...'
  & $pnpm db:deploy
  if ($LASTEXITCODE -ne 0) { throw 'Migracije nisu prošle (vidi poruku iznad).' }

  Say 'Sijem demo podatke...'
  & $pnpm db:seed
  if ($LASTEXITCODE -ne 0) { throw 'Seed nije prošao (vidi poruku iznad).' }

  # 4. API build (dist/worker.js i dist/main.js)
  Say 'Gradim API...'
  & $pnpm --filter api build
  if ($LASTEXITCODE -ne 0) { throw 'API build nije prošao.' }
} finally {
  Pop-Location
}

$pids = @()

# 5. API
$state = Read-State
if (-not $state) { $state = [pscustomobject]@{} }

# 5. API
if (Test-Port 3001) {
  Say 'API već sluša na 3001 — preskačem.'
} else {
  Say 'Pokrećem API na 3001...'
  $api = Start-Process -FilePath 'node' -ArgumentList 'dist/main.js' `
    -WorkingDirectory (Join-Path $root 'apps\api') -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logDir 'api.log') `
    -RedirectStandardError (Join-Path $logDir 'api.err.log') -PassThru
  $state | Add-Member -NotePropertyName api -NotePropertyValue $api.Id -Force
}

# 6. Worker (podsjetnici + fiskalni retry) — samo ako već ne radi
if (Test-PidAlive $state.worker) {
  Say 'Worker već radi — preskačem.'
} else {
  Say 'Pokrećem worker...'
  $worker = Start-Process -FilePath 'node' -ArgumentList 'dist/worker.js' `
    -WorkingDirectory (Join-Path $root 'apps\api') -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logDir 'worker.log') `
    -RedirectStandardError (Join-Path $logDir 'worker.err.log') -PassThru
  $state | Add-Member -NotePropertyName worker -NotePropertyValue $worker.Id -Force
}

# 7. Web
if (Test-Port 3000) {
  Say 'Web već sluša na 3000 — preskačem.'
} else {
  Say 'Pokrećem web na 3000...'
  $web = Start-Process -FilePath 'cmd.exe' `
    -ArgumentList '/c', "`"$pnpm`" --filter web dev" `
    -WorkingDirectory $root -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logDir 'web.log') `
    -RedirectStandardError (Join-Path $logDir 'web.err.log') -PassThru
  $state | Add-Member -NotePropertyName web -NotePropertyValue $web.Id -Force
}

$state | ConvertTo-Json | Set-Content -Path $pidFile

# 8. Čekanje na health
$apiOk = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    $health = Invoke-RestMethod 'http://127.0.0.1:3001/health' -TimeoutSec 3
    if ($health.status -eq 'ok') { $apiOk = $true; break }
  } catch { }
  Start-Sleep -Seconds 2
}

$webOk = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    $response = Invoke-WebRequest 'http://127.0.0.1:3000/login' -UseBasicParsing -TimeoutSec 5
    if ($response.StatusCode -eq 200) { $webOk = $true; break }
  } catch { }
  Start-Sleep -Seconds 2
}

Write-Host ''
Write-Host "API:  $(if ($apiOk) { 'OK  http://localhost:3001 (Swagger /docs)' } else { 'NIJE spremna — vidi .tools\local-logs\api.err.log' })"
Write-Host "Web:  $(if ($webOk) { 'OK  http://localhost:3000' } else { 'NIJE spreman — vidi .tools\local-logs\web.err.log' })"
Write-Host ''
Write-Host 'Prijava: demo@digitalni-asistent.ba / DemoLozinka123'
Write-Host "Logovi:  $logDir"
Write-Host ''
Write-Host 'Zaustavljanje: .\start-local.ps1 -Stop'

if ($apiOk -and $webOk) { Start-Process 'http://localhost:3000' }
