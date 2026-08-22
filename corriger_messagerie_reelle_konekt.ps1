$ErrorActionPreference = "Stop"
$app = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "www\app.js"
if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-real-messaging-$stamp"
Copy-Item $app $backup -Force

$s = Get-Content -Raw -Encoding UTF8 $app

# Remove the optimistic local insertion in the send-message failure path.
# We preserve the Firebase error notification, but DO NOT push the message
# into the local conversation when Firestore rejects the write.
$patterns = @(
'(?s)\.catch\(function\s*\(e\)\s*\{\s*showToast\([^;]*?;\s*cv\.msgs\.push\([^;]*?\);\s*renderChat\(\);\s*\}\)',
'(?s)\.catch\(function\s*\(e\)\s*\{\s*console\.error\([^;]*?\);\s*cv\.msgs\.push\([^;]*?\);\s*renderChat\(\);\s*\}\)'
)

$changed = $false
foreach ($rx in $patterns) {
    $new = [regex]::Replace($s, $rx, {
        param($m)
        $text = $m.Value
        $text = [regex]::Replace($text, '(?s)\s*cv\.msgs\.push\([^;]*?\);\s*renderChat\(\);\s*', ' ')
        return $text
    }, 1)
    if ($new -ne $s) { $s = $new; $changed = $true; break }
}

# More targeted fallback: if the exact local push remains anywhere near a catch,
# remove only the push/render pair from catch blocks.
if (-not $changed) {
    $new = [regex]::Replace($s, '(?s)(\.catch\s*\(\s*function\s*\(\s*e\s*\)\s*\{.*?)(cv\.msgs\.push\([^;]*\);\s*renderChat\(\);)(.*?\}\s*\))', '$1$3', 1)
    if ($new -ne $s) { $s = $new; $changed = $true }
}

if (-not $changed) {
    Write-Host "Aucune modification automatique n'a été appliquée : structure d'envoi différente." -ForegroundColor Yellow
    Write-Host "Sauvegarde créée : $backup"
    exit 0
}

Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : ENVOI REEL DES MESSAGES CORRIGE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Un message n'est plus affiché localement si Firestore refuse l'envoi."
Write-Host "La confirmation Firebase devient la source de vérité."
Write-Host "Sauvegarde : $backup"
