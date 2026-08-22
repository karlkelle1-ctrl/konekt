$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root "www\app.js"
if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-messaging-real-v3-$stamp"
Copy-Item $app $backup -Force

$s = Get-Content -Raw -Encoding UTF8 $app

# Exact structure from the current KoneKt send-message block:
$old = @'
      }).then(function () {
        var cv = CONVS.find(function (c) { return c.id == selConvId; });
        if (cv) {
          cv.msgs = cv.msgs || [];
          cv.msgs.push({ id: Date.now(), from: 'me', text: txt, time: nowTxt, date: t('today') });
        }
        renderChat();
      }).catch(function (e) {
        var cv = CONVS.find(function (c) { return c.id == selConvId; });
        if (cv) {
          cv.msgs = cv.msgs || [];
          cv.msgs.push({ id: Date.now(), from: 'me', text: txt, time: nowTxt, date: t('today') });
        }
'@

$new = @'
      }).then(function () {
        // Firestore/onSnapshot est la source de verite.
        // Aucun ajout local : le message apparaitra apres confirmation
        // de Firestore via l'ecoute temps reel.
        renderChat();
      }).catch(function (e) {
        // Ne jamais afficher un message comme envoye si Firebase a refuse.
        showToast('Message non envoyé : ' + (e.message || 'erreur Firebase'), 'var(--err)');
'@

if (-not $s.Contains($old)) {
    throw "Le bloc exact d'envoi n'a pas été trouvé. Aucun changement effectué."
}

$s = $s.Replace($old, $new)
Set-Content -Path $app -Value $s -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : MESSAGERIE REELLE CORRIGEE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Message local optimiste supprime."
Write-Host "Firestore/onSnapshot est la source de verite."
Write-Host "Un echec Firebase n'affiche plus de faux message."
Write-Host "Sauvegarde : $backup"
Write-Host ""
