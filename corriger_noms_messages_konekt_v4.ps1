$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root "www\app.js"
if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-chat-names-v4-$stamp"
Copy-Item $app $backup -Force
$s = Get-Content -Raw -Encoding UTF8 $app

$start = $s.IndexOf("function renderChat()")
$end = $s.IndexOf("function chatEnter(", $start)
if ($start -lt 0 -or $end -lt 0) { throw "renderChat() introuvable." }

$chat = $s.Substring($start,$end-$start)

# Supprime les anciens labels injectes en double.
$chat = [regex]::Replace(
    $chat,
    '<div class="chat-sender-name"[^>]*>\$\{senderDisplayName\}</div>',
    '',
    [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
)

# Supprime les anciens affichages redondants du nom s'ils sont juste avant le texte.
$chat = [regex]::Replace(
    $chat,
    '<div[^>]*>\$\{senderDisplayName\}</div>\s*',
    '',
    [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
)

# Remplace la logique de nom par une logique stricte UID -> nom.
$oldLogic = "const senderDisplayName = safeText(m.senderNom, isMe ? ((STATE.user || {}).nom || 'Moi') : 'Interlocuteur');"
$newLogic = @'
const currentUid = (STATE.user || {}).uid || '';
const senderUid = safeText(m.senderUid || m.fromUid || m.from, '');
const senderDisplayName = senderUid === currentUid
  ? safeText((STATE.user || {}).nom, 'Utilisateur')
  : safeText(m.senderNom, 'Interlocuteur');
'@
$chat = $chat.Replace($oldLogic,$newLogic.Trim())

# Si l'ancien bloc n'existe plus, injecte la logique après isMe.
if (-not $chat.Contains("const senderDisplayName")) {
    $needle = "const isMe = m.from === 'me';"
    if (-not $chat.Contains($needle)) { throw "Bloc isMe introuvable." }
    $chat = $chat.Replace($needle,$needle+"`r`n        "+$newLogic.Trim())
}

# Un seul nom, juste avant le texte.
$label = '<div class="chat-sender-name" style="font-size:10px;font-weight:800;margin-bottom:4px;color:${isMe ? ''var(--accl)'' : ''var(--accent)''}">${senderDisplayName}</div>'
if ($chat.Contains('${safeText(m.text, "")}')) {
    $chat = $chat.Replace('${safeText(m.text, "")}',$label+'${safeText(m.text, "")}')
} elseif ($chat.Contains('${m.text}')) {
    $chat = $chat.Replace('${m.text}',$label+'${m.text}')
} else {
    throw "Texte de la bulle introuvable."
}

$s = $s.Substring(0,$start)+$chat+$s.Substring($end)

# Les messages Firestore doivent conserver l'UID original.
$oldRead = "senderUid: safeText(d.from, ''), senderNom: safeText(d.senderNom, ''),"
if (-not $s.Contains($oldRead)) {
    $needle = "from: d.from === (STATE.user || {}).uid ? 'me' : 'them',"
    if ($s.Contains($needle)) {
        $s = $s.Replace($needle,$needle+" senderUid: safeText(d.from, ''), senderNom: safeText(d.senderNom, ''),")
    }
}

# Évite que l'ancien email soit utilisé comme senderNom pour les nouveaux messages.
$s = $s.Replace("senderNom: u.nom || u.email || 'Moi'", "senderNom: u.nom || 'Utilisateur'")
$s = $s.Replace("senderNom: u.email || u.nom || 'Moi'", "senderNom: u.nom || 'Utilisateur'")

Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : NOMS DES MESSAGES CORRIGES V4" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Un seul nom par message."
Write-Host "Expediteur = UID du message -> nom du profil."
Write-Host "Yannick = Yannick FOUMAN, pas Moi."
Write-Host "Karl = nom du profil, pas adresse email."
Write-Host "Sauvegarde : $backup"
Write-Host ""
