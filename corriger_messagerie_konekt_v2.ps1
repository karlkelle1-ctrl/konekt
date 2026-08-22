$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root "www\app.js"

if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-messaging-real-$stamp"
Copy-Item $app $backup -Force

$s = Get-Content -Raw -Encoding UTF8 $app

# 1) Après confirmation Firestore, ne crée plus un doublon local.
#    onSnapshot() est la seule source d'affichage des messages.
$rxSuccess = "(?s)(return\s+db\.collection\('conversations'\)\.doc\(convId\)\.collection\('messages'\)\.add\(\{.*?\}\);\s*\}\s*\.then\(function\s*\(\)\s*\{\s*)var\s+cv\s*=\s*CONVS\.find\(function\s*\(c\)\s*\{\s*return\s+c\.id\s*==\s*selConvId;\s*\}\);\s*if\s*\(cv\)\s*\{\s*cv\.msgs\s*=\s*cv\.msgs\s*\|\|\s*\[\];\s*cv\.msgs\.push\(\{.*?\}\);\s*\}\s*renderChat\(\);"

if (-not [regex]::IsMatch($s,$rxSuccess)) {
    throw "Bloc de confirmation de l'envoi introuvable. Aucun changement effectué."
}
$s = [regex]::Replace($s,$rxSuccess,'$1renderChat();',1)

# 2) En cas d'échec Firestore, ne crée surtout pas un faux message local.
$rxCatch = "(?s)\}\s*\.catch\(function\s*\(e\)\s*\{\s*var\s+cv\s*=\s*CONVS\.find\(function\s*\(c\)\s*\{\s*return\s+c\.id\s*==\s*selConvId;\s*\}\);\s*if\s*\(cv\)\s*\{\s*cv\.msgs\s*=\s*cv\.msgs\s*\|\|\s*\[\];\s*cv\.msgs\.push\(\{.*?\}\);\s*}\s*"

if (-not [regex]::IsMatch($s,$rxCatch)) {
    throw "Bloc d'échec de l'envoi introuvable. Aucun changement effectué."
}
$s = [regex]::Replace($s,$rxCatch,'}.catch(function (e) { showToast("Message non envoyé : " + (e.message || "erreur Firebase"), "var(--err)"); ',1)

Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : MESSAGERIE REELLE CORRIGEE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Firestore est maintenant la source de verite pour l'affichage."
Write-Host "Un echec Firebase ne cree plus de faux message local."
Write-Host "L'affichage repose sur onSnapshot()."
Write-Host "Sauvegarde : $backup"
Write-Host ""
