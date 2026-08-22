$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$www = Join-Path $root "www"
$app = Join-Path $www "app.js"
$page = Join-Path $www "delete-account.html"

if (-not (Test-Path $www)) { throw "Dossier www introuvable." }
if (-not (Test-Path $app)) { throw "www\app.js introuvable." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-account-deletion-$stamp"
Copy-Item $app $backup -Force

# Page de demande de suppression
$html = @'
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#071428">
<title>Suppression de compte — KoneKt</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#071428;color:#fff;font-family:Arial,sans-serif;min-height:100vh}
.wrap{max-width:620px;margin:0 auto;padding:24px 18px 48px}.top{display:flex;align-items:center;gap:12px;margin-bottom:28px}
.back{border:1px solid #1A3A5A;background:#0D1F35;color:#fff;border-radius:12px;padding:10px 14px;cursor:pointer}
h1{font-size:24px;margin:0}.card{background:#0D1F35;border:1px solid #1A3A5A;border-radius:18px;padding:20px;margin-bottom:16px}
.muted{color:#9AB0C9;font-size:13px;line-height:1.6}.warning{background:rgba(212,160,23,.10);border:1px solid rgba(212,160,23,.30);border-radius:14px;padding:14px;color:#F7D77A;font-size:13px;line-height:1.55;margin:16px 0}
label{display:block;font-size:13px;font-weight:700;margin:16px 0 7px}.input{width:100%;padding:13px;border-radius:12px;border:1px solid #1A3A5A;background:#071428;color:#fff;outline:none}
textarea.input{min-height:110px;resize:vertical}.check{display:flex;gap:10px;align-items:flex-start;margin:16px 0;font-size:13px;color:#C8DCF0;line-height:1.5}.check input{margin-top:3px}
button.primary{width:100%;border:0;border-radius:14px;padding:15px;background:linear-gradient(135deg,#1A8A4A,#2952CC);color:#fff;font-weight:800;font-size:14px;cursor:pointer}
button.primary:disabled{opacity:.55;cursor:not-allowed}.success{display:none;text-align:center}.success .icon{font-size:48px;margin-bottom:10px}
a{color:#5BB8F5}.email{font-weight:800;color:#5BB8F5;word-break:break-word}
</style>
</head>
<body>
<main class="wrap">
<div class="top">
<button class="back" onclick="location.href='index.html'">← Retour</button>
<h1>Suppression de compte</h1>
</div>

<section id="form-card" class="card">
<p class="muted">Vous pouvez demander la suppression de votre compte KoneKt et des données associées, sous réserve des données que KoneKt doit conserver pour respecter ses obligations légales ou défendre ses droits.</p>
<div id="session-info" class="warning">Vérification de votre session...</div>

<label for="email">Adresse e-mail du compte</label>
<input id="email" class="input" type="email" readonly>

<label for="reason">Motif de la demande <span style="font-weight:400;color:#7890B2">(facultatif)</span></label>
<textarea id="reason" class="input" placeholder="Vous pouvez indiquer la raison de votre demande."></textarea>

<div class="check">
<input id="confirm" type="checkbox">
<label for="confirm" style="margin:0;font-weight:400">Je confirme demander la suppression de mon compte KoneKt et comprends que cette action peut entraîner la perte d'accès à mes données et fonctionnalités.</label>
</div>

<button id="submit" class="primary" disabled>Envoyer ma demande de suppression</button>
<p id="error" class="muted" style="color:#E05555;margin-top:12px"></p>
</section>

<section id="success-card" class="card success">
<div class="icon">✓</div>
<h2>Demande enregistrée</h2>
<p class="muted">Votre demande de suppression a été transmise à KoneKt. Elle sera traitée conformément à notre politique de confidentialité.</p>
<p class="muted">Pour toute question : <a class="email" href="mailto:konekt.cm@gmail.com">konekt.cm@gmail.com</a></p>
<button class="primary" onclick="location.href='index.html'">Retour à KoneKt</button>
</section>
</main>

<script src="https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js"></script>
<script>
const firebaseConfig={
apiKey:"AIzaSyCkXKO6i9oOjwJkFqO3QfeucJGc5i5WDbc",
authDomain:"konekt-788c3.firebaseapp.com",
projectId:"konekt-788c3",
storageBucket:"konekt-788c3.firebasestorage.app",
messagingSenderId:"1044180836092",
appId:"1:1044180836092:android:30052dbd45705fa42a0179"
};
let auth=null,db=null,currentUser=null;
try{firebase.initializeApp(firebaseConfig);auth=firebase.auth();db=firebase.firestore();}catch(e){}

const emailEl=document.getElementById("email");
const confirmEl=document.getElementById("confirm");
const submitEl=document.getElementById("submit");
const errorEl=document.getElementById("error");

confirmEl.addEventListener("change",function(){submitEl.disabled=!this.checked||!currentUser;});

if(auth){
auth.onAuthStateChanged(function(user){
currentUser=user||null;
if(!user){
document.getElementById("session-info").innerHTML="Vous devez être connecté à KoneKt pour envoyer une demande. <a href='index.html'>Retour à l'application</a>.";
submitEl.disabled=true;
return;
}
emailEl.value=user.email||"";
document.getElementById("session-info").textContent="Compte connecté : "+(user.email||"");
submitEl.disabled=!confirmEl.checked;
});
}

submitEl.addEventListener("click",async function(){
errorEl.textContent="";
if(!currentUser){errorEl.textContent="Votre session KoneKt a expiré. Reconnectez-vous.";return;}
if(!confirmEl.checked)return;
submitEl.disabled=true;
submitEl.textContent="Envoi en cours...";

try{
await db.collection("accountDeletionRequests").add({
uid:currentUser.uid,
email:currentUser.email||"",
reason:document.getElementById("reason").value.trim(),
status:"en_attente",
requestedAt:firebase.firestore.FieldValue.serverTimestamp(),
source:"application"
});
document.getElementById("form-card").style.display="none";
document.getElementById("success-card").style.display="block";
}catch(e){
console.error(e);
submitEl.disabled=false;
submitEl.textContent="Envoyer ma demande de suppression";
errorEl.innerHTML="La demande n'a pas pu être enregistrée automatiquement. Vous pouvez l'envoyer par e-mail à <a href='mailto:konekt.cm@gmail.com?subject=Demande%20de%20suppression%20de%20compte%20KoneKt'>konekt.cm@gmail.com</a>.";
}
});
</script>
</body>
</html>
'@

Set-Content -Path $page -Value $html -Encoding UTF8

$content = Get-Content -Raw -Encoding UTF8 $app

# Ajoute la fonction de navigation si absente
if (-not $content.Contains("function openAccountDeletionPage()")) {
    $marker = "function renderProfile() {"
    if (-not $content.Contains($marker)) { throw "renderProfile() introuvable." }
    $fn = @'
function openAccountDeletionPage() {
  window.location.href = 'delete-account.html';
}

'@
    $content = $content.Replace($marker, $fn + $marker)
}

# Ajout robuste dans le profil : cherche simplement une occurrence de showSecurityModal
if (-not $content.Contains("openAccountDeletionPage()")) {
    $needle = "showSecurityModal()"
    $pos = $content.IndexOf($needle)
    if ($pos -lt 0) { throw "Point d'insertion du profil introuvable." }

    # Insère un élément dans le HTML autour du bloc de profil, juste avant le prochain </div>
    $insertAt = $content.IndexOf("</div>", $pos)
    if ($insertAt -lt 0) { throw "Bloc HTML du profil introuvable." }

    $button = '<button class="btn btn-outline" onclick="openAccountDeletionPage()" style="margin-bottom:10px">Supprimer mon compte</button>' + "`r`n      "
    $content = $content.Insert($insertAt, $button)
}

Set-Content -Path $app -Value $content -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : suppression de compte intégrée" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Page créée : www\delete-account.html"
Write-Host "Accès au profil ajouté."
Write-Host "Sauvegarde : $backup"
Write-Host ""
