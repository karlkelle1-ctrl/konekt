$ErrorActionPreference = "Stop"

$root = "C:\Users\kevin\OneDrive\Bureau\KoneKt\konekt-main"
$www = Join-Path $root "www"
$app = Join-Path $www "app.js"
$index = Join-Path $www "index.html"

if (-not (Test-Path $app)) { throw "www\app.js introuvable : $app" }
if (-not (Test-Path $index)) { throw "www\index.html introuvable : $index" }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = "$app.backup-before-push-notifications-$stamp"
Copy-Item $app $backup -Force

# ------------------------------------------------------------
# 1) Firebase Messaging service worker
# ------------------------------------------------------------
$sw = @'
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCkXKO6i9oOjwJkFqO3QfeucJGc5i5WDbc",
  authDomain: "konekt-788c3.firebaseapp.com",
  projectId: "konekt-788c3",
  storageBucket: "konekt-788c3.firebasestorage.app",
  messagingSenderId: "1044180836092",
  appId: "1:1044180836092:android:30052dbd45705fa42a0179"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  const data = payload.data || {};
  const notification = payload.notification || {};

  const title = notification.title || data.title || "KoneKt";
  const body = notification.body || data.body || "Nouvelle notification";

  self.registration.showNotification(title, {
    body: body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: data.tag || "konekt-notification",
    renotify: true,
    data: {
      url: data.url || "/"
    }
  });
});

self.addEventListener("notificationclick", function(event) {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(clientList) {
      for (const client of clientList) {
        if ("focus" in client) {
          try { client.navigate(url); } catch (e) {}
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
'@
Set-Content -Path (Join-Path $www "firebase-messaging-sw.js") -Value $sw -Encoding UTF8

# ------------------------------------------------------------
# 2) Add Firebase Messaging SDK to index.html
# ------------------------------------------------------------
$ix = Get-Content -Raw -Encoding UTF8 $index
if ($ix -notmatch 'firebase-messaging-compat\.js') {
  $ix = $ix -replace '(?s)(<script src="https://www\.gstatic\.com/firebasejs/10\.12\.0/firebase-firestore-compat\.js"></script>)',
    '$1' + "`r`n  <script src=""https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js""></script>"
}
Set-Content -Path $index -Value $ix -Encoding UTF8

# ------------------------------------------------------------
# 3) Add client push registration to app.js
# ------------------------------------------------------------
$s = Get-Content -Raw -Encoding UTF8 $app

if (-not $s.Contains("function initKoneKtPushNotifications")) {
$pushCode = @'

/* ============================================================
   KoneKt — NOTIFICATIONS PUSH FCM
   ============================================================ */
const KONEKT_FCM_VAPID_KEY = "A_REMPLACER_PAR_LA_CLE_VAPID_FIREBASE";

async function initKoneKtPushNotifications() {
  try {
    if (!window.firebase || !firebase.messaging) return;
    if (!("Notification" in window) || !("serviceWorker" in navigator)) return;

    const u = STATE.user || {};
    if (!u.uid) return;

    if (KONEKT_FCM_VAPID_KEY === "A_REMPLACER_PAR_LA_CLE_VAPID_FIREBASE") {
      console.warn("KoneKt FCM: clé VAPID non configurée.");
      return;
    }

    const permission = Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();

    if (permission !== "granted") {
      console.warn("KoneKt FCM: permission notifications refusée.");
      return;
    }

    const registration = await navigator.serviceWorker.register("./firebase-messaging-sw.js");
    const messaging = firebase.messaging();

    const token = await messaging.getToken({
      vapidKey: KONEKT_FCM_VAPID_KEY,
      serviceWorkerRegistration: registration
    });

    if (!token) return;

    await db.collection("users").doc(u.uid).collection("pushTokens").doc(token.substring(0, 150)).set({
      token: token,
      platform: "web",
      userAgent: navigator.userAgent,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    messaging.onMessage(function(payload) {
      const data = payload.data || {};
      const notification = payload.notification || {};
      const title = notification.title || data.title || "KoneKt";
      const body = notification.body || data.body || "Nouvelle notification";
      try { showToast("🔔 " + title + " — " + body, "var(--accent)"); } catch (e) {}
    });

    console.log("KoneKt FCM : notifications push activées.");
  } catch (e) {
    console.warn("KoneKt FCM init error:", e);
  }
}

if (typeof auth !== "undefined" && auth && auth.onAuthStateChanged) {
  auth.onAuthStateChanged(function(user) {
    if (user) setTimeout(initKoneKtPushNotifications, 1200);
  });
}
'@
$s += "`r`n" + $pushCode
}

Set-Content -Path $app -Value $s -Encoding UTF8

# ------------------------------------------------------------
# 4) Firebase Functions backend
# ------------------------------------------------------------
$functions = Join-Path $root "functions"
New-Item -ItemType Directory -Force -Path $functions | Out-Null

$functionsPackage = @'
{
  "name": "konekt-functions",
  "private": true,
  "engines": {
    "node": "20"
  },
  "dependencies": {
    "firebase-admin": "^13.0.0",
    "firebase-functions": "^6.0.0"
  }
}
'@
Set-Content -Path (Join-Path $functions "package.json") -Value $functionsPackage -Encoding UTF8

$functionsIndex = @'
const { onDocumentCreated, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldPath } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

initializeApp();
const db = getFirestore();

async function tokensForUser(uid) {
  if (!uid) return [];
  const snap = await db.collection("users").doc(uid).collection("pushTokens").get();
  return snap.docs.map(d => d.data().token).filter(Boolean);
}

async function sendToUser(uid, title, body, tag) {
  const tokens = await tokensForUser(uid);
  if (!tokens.length) return;

  const response = await getMessaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: {
      title,
      body,
      tag: tag || "konekt",
      url: "/"
    },
    webpush: {
      notification: {
        title,
        body,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png"
      },
      fcmOptions: {
        link: "/"
      }
    }
  });

  const invalid = [];
  response.responses.forEach((r, i) => {
    if (!r.success) {
      const code = r.error && r.error.code;
      if (
        code === "messaging/registration-token-not-registered" ||
        code === "messaging/invalid-registration-token"
      ) invalid.push(tokens[i]);
    }
  });

  if (invalid.length) {
    const batch = db.batch();
    const ref = db.collection("users").doc(uid).collection("pushTokens");
    const snap = await ref.get();
    snap.docs.forEach(d => {
      if (invalid.includes(d.data().token)) batch.delete(d.ref);
    });
    await batch.commit();
  }
}

exports.onKoneKtMessageCreated = onDocumentCreated(
  "conversations/{conversationId}/messages/{messageId}",
  async (event) => {
    const message = event.data && event.data.data();
    if (!message || !message.from) return;

    const convSnap = await db.collection("conversations").doc(event.params.conversationId).get();
    if (!convSnap.exists) return;

    const conv = convSnap.data() || {};
    const participants = Array.isArray(conv.participants) ? conv.participants : [];
    const recipients = participants.filter(uid => uid && uid !== message.from);

    const senderName = message.senderNom || "Nouveau message";
    const body = message.text || "Vous avez reçu un nouveau message.";

    await Promise.all(
      recipients.map(uid =>
        sendToUser(uid, "💬 " + senderName, body, "message-" + event.params.conversationId)
      )
    );
  }
);

exports.onKoneKtCommandCreated = onDocumentCreated(
  "commandes/{commandId}",
  async (event) => {
    const cmd = event.data && event.data.data();
    if (!cmd) return;

    const recipient = cmd.prestataireUid || cmd.prestId;
    if (!recipient) return;

    const clientName = cmd.clientNom || "Un client";
    const service = cmd.service || "une prestation";

    await sendToUser(
      recipient,
      "📦 Nouvelle commande",
      clientName + " a passé une commande pour " + service + ".",
      "commande-" + event.params.commandId
    );
  }
);

exports.onKoneKtCommandUpdated = onDocumentUpdated(
  "commandes/{commandId}",
  async (event) => {
    const before = event.data.before.data() || {};
    const after = event.data.after.data() || {};

    if (before.statut === after.statut) return;

    const clientUid = after.clientUid;
    const prestataireUid = after.prestataireUid || after.prestId;
    const status = after.statut || "modifiée";

    if (clientUid) {
      await sendToUser(
        clientUid,
        "📦 Commande mise à jour",
        "Le statut de votre commande est maintenant : " + status + ".",
        "commande-" + event.params.commandId
      );
    }

    if (prestataireUid && prestataireUid !== clientUid) {
      await sendToUser(
        prestataireUid,
        "📦 Commande mise à jour",
        "Le statut d'une commande est maintenant : " + status + ".",
        "commande-" + event.params.commandId
      );
    }
  }
);
'@
Set-Content -Path (Join-Path $functions "index.js") -Value $functionsIndex -Encoding UTF8

# Firebase config for deployment.
$firebaseJson = @'
{
  "functions": {
    "source": "functions"
  }
}
'@
Set-Content -Path (Join-Path $root "firebase.json") -Value $firebaseJson -Encoding UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host " KoneKt : NOTIFICATIONS PUSH PREPAREES" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Service Worker FCM : www\firebase-messaging-sw.js"
Write-Host "Client FCM : www\app.js"
Write-Host "Cloud Functions : functions\index.js"
Write-Host "firebase.json cree."
Write-Host "Sauvegarde app.js : $backup"
Write-Host ""
Write-Host "IMPORTANT : il reste UNE valeur obligatoire : la cle publique VAPID Firebase."
Write-Host "Elle doit remplacer A_REMPLACER_PAR_LA_CLE_VAPID_FIREBASE dans app.js."
Write-Host ""
Write-Host "Puis deployer les Functions avec Firebase CLI :"
Write-Host "  cd functions"
Write-Host "  npm install"
Write-Host "  cd .."
Write-Host "  firebase deploy --only functions"
Write-Host ""
