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
