$ErrorActionPreference = "Stop"

$app = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "www\app.js"
if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$s = Get-Content -Raw -Encoding UTF8 $app

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host " KoneKt : DIAGNOSTIC EXACT DE LA MESSAGERIE" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

$terms = @("Moi","senderNom","senderUid","m.sender","m.from","u.email","u.nom","Interlocuteur","chat-sender-name")

foreach ($term in $terms) {
    Write-Host ""
    Write-Host ">>> $term" -ForegroundColor Yellow
    $matches = [regex]::Matches($s, [regex]::Escape($term))
    if ($matches.Count -eq 0) {
        Write-Host "Aucune occurrence."
        continue
    }

    foreach ($m in $matches | Select-Object -First 12) {
        $line = ($s.Substring(0,$m.Index) -split "`n").Count
        $from = [Math]::Max(0,$m.Index-180)
        $len = [Math]::Min(420,$s.Length-$from)
        $context = $s.Substring($from,$len).Replace("`r","").Replace("`n"," ")
        Write-Host "Ligne approx. $line : $context"
    }
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Fin du diagnostic." -ForegroundColor Cyan
Write-Host "Copie-colle ici TOUT ce qui apparait entre les deux lignes ci-dessus."
Write-Host ""
