<#
  lancer.ps1 - Lance tout le projet VoyaTunis (transport-api)
    1. Verifie Node.js et les dependances
    2. Verifie la base PostgreSQL (demarre la VM VirtualBox si besoin)
    3. Demarre l'API (port 3000)
    4. Ouvre un tunnel cloudflared pour tester en 4G
  Arret : Ctrl+C (l'API et le tunnel sont fermes proprement)

  Usage :
    .\lancer.ps1
    .\lancer.ps1 -SansTunnel
    .\lancer.ps1 -Port 3000 -VmName "Ubuntu-DB"
#>
param(
  [int]$Port = 3000,
  [string]$VmName = "",
  [switch]$SansTunnel
)

$ErrorActionPreference = "Stop"
$Dossier = $PSScriptRoot
Set-Location $Dossier

$procApi = $null
$procTunnel = $null
$logTunnel = Join-Path $env:TEMP "cloudflared-voyatunis.log"

function Etape($t)  { Write-Host "`n==> $t" -ForegroundColor Cyan }
function Ok($t)     { Write-Host "    [OK] $t" -ForegroundColor Green }
function Info($t)   { Write-Host "    $t" -ForegroundColor Gray }
function Alerte($t) { Write-Host "    [!] $t" -ForegroundColor Yellow }

function Lire-Env($cle) {
  $f = Join-Path $Dossier ".env"
  if (-not (Test-Path $f)) { return $null }
  foreach ($l in Get-Content $f) {
    if ($l -match "^\s*$cle\s*=\s*(.*)$") { return $Matches[1].Trim() }
  }
  return $null
}

function Port-Ouvert($hote, $port, $ms = 2000) {
  try {
    $c = New-Object System.Net.Sockets.TcpClient
    $r = $c.BeginConnect($hote, $port, $null, $null)
    $ok = $r.AsyncWaitHandle.WaitOne($ms) -and $c.Connected
    $c.Close()
    return $ok
  } catch { return $false }
}

function Arreter-Tout {
  Write-Host "`nArret en cours..." -ForegroundColor Cyan
  foreach ($p in @($procTunnel, $procApi)) {
    if ($p -and -not $p.HasExited) {
      try { & taskkill /PID $p.Id /T /F | Out-Null } catch {}
    }
  }
  Write-Host "Tout est arrete." -ForegroundColor Green
}

try {
  Write-Host "=== VoyaTunis - lancement du projet ===" -ForegroundColor White

  # 1. Node.js + dependances
  Etape "Node.js et dependances"
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js est introuvable. Installez-le depuis https://nodejs.org (version LTS)."
  }
  Ok ("Node " + (node --version))
  if (-not (Test-Path (Join-Path $Dossier "node_modules"))) {
    Info "node_modules absent : npm install..."
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install a echoue." }
  }
  Ok "Dependances presentes"
  if (-not (Test-Path (Join-Path $Dossier ".env"))) {
    throw "Fichier .env introuvable (voir README.md, section Configuration)."
  }

  # 2. Base de donnees
  Etape "Base de donnees PostgreSQL"
  $dbHote = Lire-Env "DB_HOST"
  if (-not $dbHote) { $dbHote = "192.168.56.10" }
  if (Port-Ouvert $dbHote 5432) {
    Ok "PostgreSQL repond sur ${dbHote}:5432"
  } else {
    Alerte "PostgreSQL ne repond pas sur ${dbHote}:5432"
    $vbox = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
    if (Test-Path $vbox) {
      if (-not $VmName) {
        $vms = & $vbox list vms
        if ($vms) {
          Info "VM disponibles :"
          $vms | ForEach-Object { Info "  $_" }
          if (@($vms).Count -eq 1 -and $vms[0] -match '^"(.+?)"') { $VmName = $Matches[1] }
        }
      }
      if ($VmName) {
        Info "Demarrage de la VM '$VmName' (mode headless)..."
        & $vbox startvm $VmName --type headless 2>&1 | Out-Null
        for ($i = 0; $i -lt 40; $i++) {
          if (Port-Ouvert $dbHote 5432 1500) { break }
          Start-Sleep -Seconds 3
        }
      } else {
        Alerte "Plusieurs VM ou aucune : relancez avec -VmName `"nom_de_la_vm`"."
      }
    } else {
      Alerte "VirtualBox introuvable : demarrez la VM de la base a la main."
    }
    if (Port-Ouvert $dbHote 5432) { Ok "PostgreSQL repond" }
    else { Alerte "Base toujours injoignable : l'API demarrera, mais /api/health indiquera une erreur." }
  }

  # 3. API
  Etape "API Node.js"
  if (Port-Ouvert "127.0.0.1" $Port 500) {
    throw "Le port $Port est deja utilise (une autre instance tourne ?)."
  }
  $procApi = Start-Process -FilePath "node" -ArgumentList "app.js" -WorkingDirectory $Dossier -NoNewWindow -PassThru
  $pret = $false
  for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 500
    if ($procApi.HasExited) { throw "L'API s'est arretee au demarrage (voir les erreurs ci-dessus)." }
    if (Port-Ouvert "127.0.0.1" $Port 500) { $pret = $true; break }
  }
  if (-not $pret) { throw "L'API ne repond pas sur le port $Port." }
  Ok "API demarree sur le port $Port"

  $ipLocale = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.|192\.168\.56\.)' -and $_.PrefixOrigin -ne 'WellKnown' } |
    Select-Object -First 1 -ExpandProperty IPAddress

  # 4. Tunnel 4G
  $urlTunnel = $null
  if (-not $SansTunnel) {
    Etape "Tunnel pour test 4G (cloudflared)"
    if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
      Info "cloudflared absent : installation via winget..."
      if (Get-Command winget -ErrorAction SilentlyContinue) {
        winget install --id Cloudflare.cloudflared -e --accept-package-agreements --accept-source-agreements
        $env:Path = [Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User")
      }
      if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
        throw "cloudflared introuvable. Installez-le : winget install Cloudflare.cloudflared (puis relancez)."
      }
    }
    if (Test-Path $logTunnel) { Remove-Item $logTunnel -Force }
    $procTunnel = Start-Process -FilePath "cloudflared" `
      -ArgumentList "tunnel", "--url", "http://localhost:$Port", "--no-autoupdate", "--logfile", $logTunnel `
      -WindowStyle Hidden -PassThru
    for ($i = 0; $i -lt 40; $i++) {
      Start-Sleep -Seconds 1
      if ($procTunnel.HasExited) { throw "cloudflared s'est arrete (voir $logTunnel)." }
      if (Test-Path $logTunnel) {
        $m = Select-String -Path $logTunnel -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($m) { $urlTunnel = $m.Matches[0].Value; break }
      }
    }
    if ($urlTunnel) { Ok "Tunnel actif" }
    else { Alerte "URL du tunnel non trouvee, consultez $logTunnel" }
  }

  # Resume
  Write-Host "`n=======================================" -ForegroundColor White
  Write-Host " Projet en cours d'execution" -ForegroundColor White
  Write-Host "=======================================" -ForegroundColor White
  Write-Host " Ce PC        : http://localhost:$Port"
  if ($ipLocale) { Write-Host " Wi-Fi local  : http://${ipLocale}:$Port" }
  if ($urlTunnel) {
    Write-Host " URL 4G       : $urlTunnel" -ForegroundColor Green
    Write-Host "                (coupez le Wi-Fi du telephone avant de tester)"
    Write-Host " Sante API    : $urlTunnel/api/health"
    try { Set-Clipboard -Value $urlTunnel; Info "URL 4G copiee dans le presse-papiers." } catch {}
  }
  Write-Host "`n Ctrl+C pour tout arreter.`n" -ForegroundColor Yellow

  while (-not $procApi.HasExited) { Start-Sleep -Seconds 2 }
  Alerte "L'API s'est arretee."
}
catch {
  Write-Host "`nErreur : $($_.Exception.Message)" -ForegroundColor Red
}
finally {
  Arreter-Tout
}
