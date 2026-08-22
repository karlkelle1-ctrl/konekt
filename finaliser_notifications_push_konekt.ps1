$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root "www\app.js"
$sw = Join-Path $root "www\firebase-messaging-sw.js"
$fn = Join-Path $root "functions\index.js"

if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-vapid-$stamp"
Copy-Item $app $backup -Force

$s = Get-Content -Raw -Encoding UTF8 $app
$s = $s.Replace("A_REMPLACER_PAR_LA_CLE_VAPID_FIREBASE", "BL7JwBGRxNL2-A6KLn08MbOlHkKaCUtsp1LlS0k-kkKX3B0PEnij5lbgH-johyH1LgAr4W2HfKS1Wsb62GEy5Yk")
Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : CLE VAPID INTEGREE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Cle VAPID publique integree dans www\app.js."
Write-Host "Sauvegarde : $backup"
Write-Host ""
Write-Host "PROCHAINE ETAPE :"
Write-Host "1. Verifier Firebase CLI : firebase --version"
Write-Host "2. Puis : firebase login"
Write-Host "3. Puis : firebase use konekt-788c3"
Write-Host "4. Puis : firebase deploy --only functions"
Write-Host ""
