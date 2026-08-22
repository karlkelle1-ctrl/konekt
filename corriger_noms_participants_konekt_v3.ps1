$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root "www\app.js"
$index = Join-Path $root "www\index.html"

if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-chat-names-v3-$stamp"
Copy-Item $app $backup -Force

$s = Get-Content -Raw -Encoding UTF8 $app

# Conserver le nom reel de l'expediteur lors de la lecture Firestore.
$oldRead = "return { id: doc.id, from: d.from === (STATE.user || {}).uid ? 'me' : 'them', text: safeText(d.text, ''), time: safeText(d.time, ''), date: t('today'), type: d.type || 'text', devisId: d.devisId || '', devisData: d.devisData || null };"
$newRead = "return { id: doc.id, from: d.from === (STATE.user || {}).uid ? 'me' : 'them', senderUid: safeText(d.from, ''), senderNom: safeText(d.senderNom, ''), text: safeText(d.text, ''), time: safeText(d.time, ''), date: t('today'), type: d.type || 'text', devisId: d.devisId || '', devisData: d.devisData || null };"
if ($s.Contains($oldRead)) { $s = $s.Replace($oldRead,$newRead) }

# Le message local doit lui aussi conserver le nom.
$oldLocal = "cv.msgs.push({ id: Date.now(), from: 'me', text: txt, time: nowTxt, date: t('today') });"
$newLocal = "cv.msgs.push({ id: Date.now(), from: 'me', senderUid: u.uid || '', senderNom: u.nom || 'Moi', text: txt, time: nowTxt, date: t('today') });"
$s = $s.Replace($oldLocal,$newLocal)

# Modifier uniquement renderChat().
$start = $s.IndexOf("function renderChat()")
$end = $s.IndexOf("function chatEnter(", $start)
if ($start -lt 0 -or $end -lt 0) { throw "renderChat() introuvable." }

$chat = $s.Substring($start,$end-$start)

if (-not $chat.Contains("const senderDisplayName")) {
    $needle = "const isMe = m.from === 'me';"
    if (-not $chat.Contains($needle)) { throw "Bloc des messages introuvable." }
    $add = "const senderDisplayName = safeText(m.senderNom, isMe ? ((STATE.user || {}).nom || 'Moi') : 'Interlocuteur');"
    $chat = $chat.Replace($needle,$needle + "`r`n        " + $add)
}

# Ajouter le nom avant le texte de chaque bulle.
$pattern1 = '${safeText(m.text, "")}'
$pattern2 = '${m.text}'
$label = '<div class="chat-sender-name" style="font-size:10px;font-weight:800;margin-bottom:4px;color:${isMe ? ''var(--accl)'' : ''var(--accent)''}">${senderDisplayName}</div>'

$done = $false
if ($chat.Contains($pattern1)) {
    $chat = $chat.Replace($pattern1,$label + $pattern1)
    $done = $true
} elseif ($chat.Contains($pattern2)) {
    $chat = $chat.Replace($pattern2,$label + $pattern2)
    $done = $true
}

if (-not $done) { throw "Texte du message dans renderChat() introuvable. Aucun changement applique." }

$s = $s.Substring(0,$start) + $chat + $s.Substring($end)

# Forcer le navigateur a recharger app.js.
if (Test-Path $index) {
    $ix = Get-Content -Raw -Encoding UTF8 $index
    $ix = [regex]::Replace($ix, '<script\s+src=["'']\.\/app\.js(?:\?[^"'']*)?["'']\s*><\/script>', '<script src="./app.js?v=' + $stamp + '"></script>', 1)
    Set-Content -Path $index -Value $ix -Encoding UTF8
}

Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : NOMS REELS DES PARTICIPANTS" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Yannick FOUMAN sera affiche comme Yannick FOUMAN."
Write-Host "Ton propre message sera affiche avec ton nom."
Write-Host "Chaque message affiche son expediteur."
Write-Host "Cache force avec app.js?v=$stamp"
Write-Host "Sauvegarde : $backup"
Write-Host ""
