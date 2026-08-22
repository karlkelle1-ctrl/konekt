$ErrorActionPreference = "Stop"

$app = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "www\app.js"
if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-chat-names-v5-$stamp"
Copy-Item $app $backup -Force
$s = Get-Content -Raw -Encoding UTF8 $app

$start = $s.IndexOf("function renderChat()")
$end = $s.IndexOf("function chatEnter(", $start)
if ($start -lt 0 -or $end -lt 0) { throw "renderChat() introuvable." }

$chat = $s.Substring($start,$end-$start)

# Supprime TOUS les anciens affichages de noms dans la bulle.
$chat = [regex]::Replace($chat,
    '<div style="font-size:10px;font-weight:800;margin-bottom:4px;color:\$\{isMe \? ''var\(--accl\)'' : ''var\(--accent\)''\}">\$\{safeText\(m\.senderNom,[\s\S]*?\)\}</div>',
    '',
    [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)

$chat = [regex]::Replace($chat,
    '<div class="chat-sender-name"[\s\S]*?\$\{senderDisplayName\}</div>',
    '',
    [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)

# Remplace toute ancienne logique senderDisplayName par la vraie logique 1-1.
$chat = [regex]::Replace($chat,
    'const currentUid = \(STATE\.user \|\| \{\}\)\.uid \|\| ''[\s\S]*?senderDisplayName = [\s\S]*?;',
    "const senderDisplayName = isMe ? safeText((STATE.user || {}).nom, 'Utilisateur') : safeText(chatParticipantName, 'Interlocuteur');",
    [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)

# Si la logique n'existe plus, l'insérer juste après isMe.
if (-not $chat.Contains("const senderDisplayName")) {
    $needle = "const isMe = m.from === 'me';"
    if (-not $chat.Contains($needle)) { throw "Bloc isMe introuvable." }
    $chat = $chat.Replace($needle,$needle+"`r`n        const senderDisplayName = isMe ? safeText((STATE.user || {}).nom, 'Utilisateur') : safeText(chatParticipantName, 'Interlocuteur');")
}

# Insérer UNE SEULE fois le nom juste avant le texte.
$label = '<div class="chat-sender-name" style="font-size:10px;font-weight:800;margin-bottom:4px;color:${isMe ? ''var(--accl)'' : ''var(--accent)''}">${senderDisplayName}</div>'

if ($chat.Contains('${m.text}')) {
    $chat = $chat.Replace('${m.text}', $label + '${m.text}')
} elseif ($chat.Contains('${safeText(m.text, "")}')) {
    $chat = $chat.Replace('${safeText(m.text, "")}', $label + '${safeText(m.text, "")}')
} else {
    throw "Texte de la bulle introuvable."
}

$s = $s.Substring(0,$start) + $chat + $s.Substring($end)

# Les nouveaux messages enregistrent toujours le vrai nom du compte.
$s = $s.Replace("senderNom: u.nom || 'Moi'", "senderNom: u.nom || 'Utilisateur'")

Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : AFFICHAGE DES NOMS V5" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Message de Karl -> nom du profil de Karl."
Write-Host "Message de Yannick -> nom du profil Yannick FOUMAN."
Write-Host "Les anciens messages sont corriges visuellement aussi."
Write-Host "Un seul nom par message."
Write-Host "Aucun email dans les bulles."
Write-Host "Aucun 'Moi' pour le correspondant."
Write-Host "Sauvegarde : $backup"
Write-Host ""
