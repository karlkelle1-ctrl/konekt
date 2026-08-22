$ErrorActionPreference = "Stop"

$app = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "www\app.js"
if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-chat-names-$stamp"
Copy-Item $app $backup -Force

$s = Get-Content -Raw -Encoding UTF8 $app

$oldRead = "return { id: doc.id, from: d.from === (STATE.user || {}).uid ? 'me' : 'them', text: safeText(d.text, ''), time: safeText(d.time, ''), date: t('today'), type: d.type || 'text', devisId: d.devisId || '', devisData: d.devisData || null };"
$newRead = "return { id: doc.id, from: d.from === (STATE.user || {}).uid ? 'me' : 'them', senderUid: safeText(d.from, ''), senderNom: safeText(d.senderNom, ''), text: safeText(d.text, ''), time: safeText(d.time, ''), date: t('today'), type: d.type || 'text', devisId: d.devisId || '', devisData: d.devisData || null };"

if (-not $s.Contains($oldRead)) {
    throw "Bloc de lecture des messages introuvable. Aucun changement effectué."
}
$s = $s.Replace($oldRead, $newRead)

$oldBubble = @'
<div style="font-size:13px;line-height:1.45">${safeText(m.text, '')}</div>
'@
$newBubble = @'
<div style="font-size:10px;font-weight:800;margin-bottom:4px;color:${isMe ? 'var(--accl)' : 'var(--accent)'}">${safeText(m.senderNom, isMe ? ((STATE.user || {}).nom || 'Moi') : 'Interlocuteur')}</div><div style="font-size:13px;line-height:1.45">${safeText(m.text, '')}</div>
'@

if ($s.Contains($oldBubble)) {
    $s = $s.Replace($oldBubble, $newBubble)
} else {
    Write-Host "Avertissement : affichage du nom dans les bulles non trouvé." -ForegroundColor Yellow
}

if (-not $s.Contains("function getConversationParticipantName")) {
    $marker = "function renderMsgList() {"
    if (-not $s.Contains($marker)) { throw "renderMsgList() introuvable." }

    $helper = @'
function getConversationParticipantName(cv) {
  var u = STATE.user || {};
  if (u.role === 'visiteur') {
    var p = prest(cv.prestId);
    return p && p.nom ? p.nom : (cv.otherNom || 'Prestataire');
  }
  return cv.otherNom || cv.clientNom || 'Client';
}

'@
    $s = $s.Replace($marker, $helper + $marker)
}

Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : NOMS DES PARTICIPANTS CORRIGES" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Nom de l'expediteur conserve depuis Firestore."
Write-Host "Nom affiche au-dessus des messages si le bloc visuel est reconnu."
Write-Host "Fonction de nom du participant ajoutée."
Write-Host "Sauvegarde : $backup"
Write-Host ""
