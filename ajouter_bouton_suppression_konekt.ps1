$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root "www\app.js"

if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$content = Get-Content -Raw -Encoding UTF8 $app
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-account-deletion-button-$stamp"
Copy-Item $app $backup -Force

# La fonction de navigation existe déjà.
if (-not $content.Contains("function openAccountDeletionPage()")) {
    throw "La fonction openAccountDeletionPage() est absente. Le script précédent n'a pas été exécuté correctement."
}

# Isoler renderProfile pour ne modifier que les boutons du profil.
$start = $content.IndexOf("function renderProfile()")
$end = $content.IndexOf("function openProductModal(", $start)

if ($start -lt 0 -or $end -lt 0) {
    throw "Impossible de localiser précisément renderProfile(). Aucun changement effectué."
}

$profile = $content.Substring($start, $end - $start)

# VISITEUR : ajouter une ligne dans le tableau des options.
if (-not $profile.Contains("fn: 'openAccountDeletionPage()'")) {
    $marker = "fn: 'showSecurityModal()' },"
    $pos = $profile.IndexOf($marker)
    if ($pos -lt 0) {
        throw "Option Sécurité & confidentialité introuvable dans le profil visiteur."
    }

    $insert = "fn: 'showSecurityModal()' }, { i: 'X', l: 'Supprimer mon compte', fn: 'openAccountDeletionPage()' },"
    $profile = $profile.Remove($pos, $marker.Length).Insert($pos, $insert)
}

# PRESTATAIRE : ajouter le bouton juste avant Déconnexion.
$logoutMarker = '<button class="btn btn-outline" onclick="logout()">'
$logoutCount = ([regex]::Matches($profile, [regex]::Escape($logoutMarker))).Count

if ($logoutCount -gt 0) {
    $button = '<button class="btn btn-outline" onclick="openAccountDeletionPage()" style="margin-bottom:10px">Supprimer mon compte</button>' + "`r`n      "
    $profile = $profile.Replace($logoutMarker, $button + $logoutMarker)
} else {
    throw "Bouton Déconnexion introuvable dans le profil."
}

# Remplacer uniquement renderProfile dans le fichier.
$content = $content.Substring(0, $start) + $profile + $content.Substring($end)

Set-Content -Path $app -Value $content -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " BOUTON SUPPRESSION : INTEGRE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Profil visiteur : ajoute"
Write-Host "Profil prestataire : ajoute"
Write-Host "Sauvegarde : $backup"
Write-Host ""
