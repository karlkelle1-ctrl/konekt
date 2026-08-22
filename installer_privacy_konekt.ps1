$ErrorActionPreference = "Stop"

# KoneKt — ajout de la Politique de confidentialité au parcours d'inscription
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root "www\app.js"

if (-not (Test-Path $app)) {
    throw "Impossible de trouver www\app.js. Place ce fichier dans le dossier konekt-main."
}

$content = Get-Content -Raw -Encoding UTF8 $app

# Sauvegarde de sécurité
$backup = "$app.backup-before-privacy-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
Copy-Item $app $backup -Force

$buttonMarker = @'
      <button class="btn btn-primary" id="register-btn" onclick="submitRegister('${role}')" style="margin-top:8px;border-radius:16px;font-size:15px;padding:16px">
'@

$consentBlock = @'
      <div style="display:flex;align-items:flex-start;gap:10px;margin:16px 2px 4px;font-size:12px;color:var(--muted);line-height:1.5">
        <input type="checkbox" id="privacy-consent" style="margin-top:3px;accent-color:var(--accent);width:16px;height:16px;flex-shrink:0">
        <label for="privacy-consent">
          ${APP_LANG === 'en'
            ? `I have read and agree to the <a href="privacy.html" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700">Privacy Policy</a>.`
            : `J'ai lu et j'accepte la <a href="privacy.html" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700">Politique de confidentialité</a>.`}
        </label>
      </div>
'@

if (-not $content.Contains($buttonMarker)) {
    throw "Le bloc du bouton register-btn n'a pas été trouvé. Aucun changement n'a été effectué."
}

if (-not $content.Contains('id="privacy-consent"')) {
    $content = $content.Replace($buttonMarker, $consentBlock + $buttonMarker)
}

$validationMarker = @'
      const pass = $('r-pass').value.trim();
'@

$validationBlock = @'
      const pass = $('r-pass').value.trim();

      const privacyConsent = document.getElementById('privacy-consent');
      if (!privacyConsent || !privacyConsent.checked) {
        showToast(
          APP_LANG === 'en'
            ? 'Please accept the Privacy Policy before creating your account.'
            : 'Tu dois accepter la Politique de confidentialité avant de créer ton compte.',
          'var(--err)'
        );
        return;
      }
'@

if (-not $content.Contains($validationMarker)) {
    throw "Le bloc de submitRegister n'a pas été trouvé. Aucun changement n'a été effectué."
}

if (-not $content.Contains('const privacyConsent = document.getElementById(''privacy-consent'')')) {
    $content = $content.Replace($validationMarker, $validationBlock)
}

Set-Content -Path $app -Value $content -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : modification effectuée avec succès" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""
Write-Host "Fichier modifié : $app"
Write-Host "Sauvegarde      : $backup"
Write-Host ""
Write-Host "La Politique de confidentialité est maintenant"
Write-Host "visible dans l'inscription et l'acceptation"
Write-Host "est obligatoire avant la création du compte."
Write-Host ""
