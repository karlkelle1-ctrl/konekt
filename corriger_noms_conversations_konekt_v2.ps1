$ErrorActionPreference = "Stop"
$app = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "www\app.js"
if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-chat-names-v2-$stamp"
Copy-Item $app $backup -Force
$s = Get-Content -Raw -Encoding UTF8 $app

$old = "return { id: doc.id, from: d.from === (STATE.user || {}).uid ? 'me' : 'them', text: safeText(d.text, ''), time: safeText(d.time, ''), date: t('today'), type: d.type || 'text', devisId: d.devisId || '', devisData: d.devisData || null };"
$new = "return { id: doc.id, from: d.from === (STATE.user || {}).uid ? 'me' : 'them', senderUid: safeText(d.from, ''), senderNom: safeText(d.senderNom, ''), text: safeText(d.text, ''), time: safeText(d.time, ''), date: t('today'), type: d.type || 'text', devisId: d.devisId || '', devisData: d.devisData || null };"
if ($s.Contains($old)) { $s = $s.Replace($old,$new) }

$start = $s.IndexOf("function renderChat()")
$end = $s.IndexOf("function chatEnter(", $start)
if ($start -lt 0 -or $end -lt 0) { throw "renderChat() introuvable." }
$chat = $s.Substring($start,$end-$start)

if (-not $chat.Contains("const chatParticipantName")) {
  $needle = "const isPrestChat = STATE.user && STATE.user.role === 'prestataire';"
  if (-not $chat.Contains($needle)) { throw "Point d'insertion renderChat introuvable." }
  $add = @'
const chatParticipantName = isPrestChat
  ? (cv.clientNom || cv.otherNom || 'Client')
  : ((p && p.nom) || cv.otherNom || 'Prestataire');
'@
  $chat = $chat.Replace($needle,$needle + "`r`n      " + $add.Trim())
}

$chat = $chat.Replace('${p.nom}','${chatParticipantName}')

$changed = $false
$patterns = @(
  "\$\{safeText\(m\.text,\s*''\)\}",
  "\$\{m\.text\}"
)
foreach ($rx in $patterns) {
  if ([regex]::IsMatch($chat,$rx)) {
    $rep = '<div style="font-size:10px;font-weight:800;margin-bottom:4px;color:${isMe ? ''var(--accl)'' : ''var(--accent)''}">${safeText(m.senderNom, isMe ? ((STATE.user || {}).nom || ''Moi'') : (chatParticipantName || ''Interlocuteur''))}</div>${m.text}'
    $chat = [regex]::Replace($chat,$rx,$rep,1)
    $changed = $true
    break
  }
}

$s = $s.Substring(0,$start) + $chat + $s.Substring($end)
Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : NOMS DES PARTICIPANTS CORRIGES" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Nom de l'expediteur conserve depuis Firestore."
Write-Host "Nom du participant utilise dans l'en-tete."
if ($changed) { Write-Host "Nom ajoute dans les bulles." } else { Write-Host "Nom des bulles non localise : en-tete corrige." -ForegroundColor Yellow }
Write-Host "Sauvegarde : $backup"
Write-Host ""
