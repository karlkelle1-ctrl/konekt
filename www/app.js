
    function showGlobalBootError(details) {
      if (document.getElementById('global-js-error-panel')) return;
      var panel = document.createElement('div');
      panel.id = 'global-js-error-panel';
      panel.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#071428;color:#FDE68A;padding:22px;overflow:auto;font-family:Arial,sans-serif';
      panel.innerHTML = ''
        + '<div style="max-width:760px;margin:0 auto">'
        + '<div style="font-size:40px;line-height:1">⚠</div>'
        + '<h2 style="margin:10px 0 6px 0;font-size:20px;color:#fff">Erreur de demarrage JavaScript</h2>'
        + '<p style="margin:0 0 12px 0;color:#C8DCF0">L\'application ne peut pas s\'afficher. Copiez ce message pour le diagnostic.</p>'
        + '<pre style="white-space:pre-wrap;word-break:break-word;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.15);border-radius:10px;padding:12px;font-size:12px;color:#FDE68A">'
        + String(details || 'Erreur inconnue')
        + '</pre>'
        + '</div>';
      document.body.appendChild(panel);
    }

    window.addEventListener('error', function (event) {
      var msg = (event && event.message) ? event.message : 'Erreur inconnue';
      var src = (event && event.filename) ? event.filename : '';
      var line = (event && event.lineno) ? event.lineno : '';
      var col = (event && event.colno) ? event.colno : '';
      var stack = (event && event.error && event.error.stack) ? event.error.stack : '';
      var details = msg + (src ? ('\nSource: ' + src + ':' + line + ':' + col) : '') + (stack ? ('\n\nStack:\n' + stack) : '');
      showGlobalBootError(details);
    });

    window.addEventListener('unhandledrejection', function (event) {
      var reason = (event && event.reason) ? event.reason : 'Promesse rejetee sans details';
      var details = (reason && reason.stack) ? reason.stack : String(reason);
      showGlobalBootError('Unhandled Rejection\n\n' + details);
    });

    function installInlineOnclickFallbackIfNeeded() {
      if (window.__inlineClickFallbackChecked) return;
      window.__inlineClickFallbackChecked = true;

      try {
        window.__inlineOnclickProbe = false;
        var probe = document.createElement('button');
        probe.setAttribute('onclick', 'window.__inlineOnclickProbe=true');
        document.body.appendChild(probe);
        probe.click();
        probe.remove();
      } catch (e) { }

      if (window.__inlineOnclickProbe) return;
      if (window.__inlineClickFallbackInstalled) return;
      window.__inlineClickFallbackInstalled = true;

      document.addEventListener('click', function (event) {
        var node = event.target && event.target.closest ? event.target.closest('[onclick]') : null;
        if (!node) return;
        var code = node.getAttribute('onclick');
        if (!code) return;
        try {
          new Function('event', code).call(node, event);
        } catch (err) {
          console.error('Fallback onclick execution failed:', err);
        }
      }, true);

      console.warn('Inline onclick semble bloque. Fallback de delegation active.');
      setTimeout(function () {
        if (typeof showToast === 'function') {
          showToast('Mode compatibilite tactile active', 'var(--warn)');
        }
      }, 400);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', installInlineOnclickFallbackIfNeeded);
    } else {
      installInlineOnclickFallbackIfNeeded();
    }

    // FORCE CLEAR ALL CACHES
    try {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(function (regs) {
          regs.forEach(function (r) { r.unregister(); });
        });
      }
      if ('caches' in window) {
        caches.keys().then(function (keys) {
          keys.forEach(function (k) { caches.delete(k); });
        });
      }
    } catch (e) { }

    // ══════════════════════════════════════════════
    //  FIREBASE CONFIG — konekt-788c3
    // ══════════════════════════════════════════════
    const firebaseConfig = {
      apiKey: "AIzaSyCkXKO6i9oOjwJkFqO3QfeucJGc5i5WDbc",
      authDomain: "konekt-788c3.firebaseapp.com",
      projectId: "konekt-788c3",
      storageBucket: "konekt-788c3.firebasestorage.app",
      messagingSenderId: "1044180836092",
      appId: "1:1044180836092:android:30052dbd45705fa42a0179"
    };

    const firebase = window.firebase || {
      firestore: {
        FieldValue: {
          serverTimestamp: function () { return new Date(); }
        }
      }
    };

    function createOfflineDbStub() {
      const unavailable = function () {
        return Promise.reject(new Error('Firebase indisponible: verifie la connexion internet de l\'emulateur.'));
      };
      const emptySnap = { docs: [], empty: true, exists: false, data: function () { return {}; } };
      const queryRef = {
        where: function () { return queryRef; },
        orderBy: function () { return queryRef; },
        limit: function () { return queryRef; },
        get: function () { return Promise.resolve(emptySnap); },
        onSnapshot: function (next) {
          try { if (typeof next === 'function') next(emptySnap); } catch (e) { }
          return function () { };
        }
      };
      const docRef = {
        set: unavailable,
        update: unavailable,
        delete: unavailable,
        get: function () { return Promise.resolve(emptySnap); },
        collection: function () { return collectionRef; }
      };
      const collectionRef = {
        doc: function () { return docRef; },
        add: unavailable,
        where: function () { return queryRef; },
        orderBy: function () { return queryRef; },
        limit: function () { return queryRef; },
        get: function () { return Promise.resolve(emptySnap); },
        onSnapshot: function (next) {
          try { if (typeof next === 'function') next(emptySnap); } catch (e) { }
          return function () { };
        }
      };
      return {
        collection: function () { return collectionRef; },
        batch: function () {
          return {
            set: function () { },
            update: function () { },
            delete: function () { },
            commit: unavailable
          };
        }
      };
    }

    let auth = {
      currentUser: null,
      onAuthStateChanged: function () { return function () { }; },
      signOut: function () { return Promise.resolve(); },
      createUserWithEmailAndPassword: function () { return Promise.reject(new Error('Firebase indisponible')); },
      signInWithEmailAndPassword: function () { return Promise.reject(new Error('Firebase indisponible')); }
    };
    let db = createOfflineDbStub();

    const firebaseReady = !!(
      window.firebase &&
      typeof firebase.initializeApp === 'function' &&
      typeof firebase.auth === 'function' &&
      typeof firebase.firestore === 'function'
    );

    const FIREBASE_UNAVAILABLE_MESSAGE = "Mode degrade: services en ligne indisponibles (Firebase non charge). Verifie Internet sur l'emulateur.";

    function showFirebaseUnavailableBanner(message) {
      if (document.getElementById('firebase-offline-banner')) return;
      var banner = document.createElement('div');
      banner.id = 'firebase-offline-banner';
      banner.style.cssText = 'position:fixed;top:10px;left:10px;right:10px;z-index:9999;background:rgba(212,160,23,.18);border:1px solid rgba(212,160,23,.5);color:#FCD34D;padding:10px 12px;border-radius:12px;font-size:12px;line-height:1.45;font-weight:600;backdrop-filter:blur(6px)';
      banner.textContent = message;
      document.body.appendChild(banner);
    }

    function notifyFirebaseUnavailable(message) {
      showFirebaseUnavailableBanner(message);
      setTimeout(function () {
        if (typeof showToast === 'function') {
          showToast(message, 'var(--warn)');
        }
      }, 1200);
    }

    if (firebaseReady) {
      firebase.initializeApp(firebaseConfig);
      auth = firebase.auth();
      db = firebase.firestore();
    } else {
      console.error('Firebase CDN non charge. L\'application passe en mode degrade (UI only).');
      window.__firebaseUnavailable = true;
      window.__firebaseUnavailableMessage = FIREBASE_UNAVAILABLE_MESSAGE;
      notifyFirebaseUnavailable(FIREBASE_UNAVAILABLE_MESSAGE);
    }


    window.FB = {
      fbRegister: async (email, password, role, nom, extra = {}) => {
        const basePayload = {
          email,
          nom,
          role,
          rolePrincipal: role,
          roles: [role],
          creeLe: firebase.firestore.FieldValue.serverTimestamp(),
          ...extra
        };
        try {
          const cred = await auth.createUserWithEmailAndPassword(email, password);
          await db.collection("users").doc(cred.user.uid).set(basePayload, { merge: true });
          if (role === 'prestataire' && extra.verifStatut === 'en_attente') {
            await db.collection("verifications").add({
              uid: cred.user.uid, nom, email, role,
              cni: extra.cni || '',
              photoBase64: extra.photoBase64 || '',
              selfieBase64: extra.selfieBase64 || '',
              verifStatut: 'en_attente',
              creeLe: firebase.firestore.FieldValue.serverTimestamp()
            });
          }
          return { user: cred.user, addedRole: false };
        } catch (e) {
          if (e.code !== 'auth/email-already-in-use') throw e;
          // Même email autorisé pour un deuxième profil uniquement si le mot de passe est le même
          const cred = await auth.signInWithEmailAndPassword(email, password);
          const ref = db.collection("users").doc(cred.user.uid);
          const snap = await ref.get();
          const data = snap.exists ? (snap.data() || {}) : {};
          const roles = getUserRoles(data);
          if (roles.includes(role)) {
            const err = new Error('Ce profil existe déjà pour cet email.');
            err.code = 'profile/already-exists';
            throw err;
          }
          const updatedRoles = roles.concat([role]).slice(0, 2);
          const updates = {
            email,
            nom: data.nom || nom,
            role,
            rolePrincipal: role,
            roles: updatedRoles,
            ...extra
          };
          await ref.set(updates, { merge: true });
          if (role === 'prestataire' && extra.verifStatut === 'en_attente') {
            await db.collection("verifications").add({
              uid: cred.user.uid, nom: data.nom || nom, email, role,
              cni: extra.cni || '',
              photoBase64: extra.photoBase64 || '',
              selfieBase64: extra.selfieBase64 || '',
              verifStatut: 'en_attente',
              creeLe: firebase.firestore.FieldValue.serverTimestamp()
            });
          }
          return { user: cred.user, addedRole: true };
        }
      },
      fbLogin: async (email, password) => {
        const cred = await auth.signInWithEmailAndPassword(email, password);
        try {
          const snap = await db.collection("users").doc(cred.user.uid).get();
          const authUser = auth.currentUser;
          if (snap.exists) {
            const data = snap.data() || {};
            return {
              uid: cred.user.uid,
              email,
              emailVerified: !!(authUser && authUser.emailVerified),
              ...data,
              roles: getUserRoles(data),
              role: getDefaultRole(data)
            };
          } else {
            const defaultData = { email, role: 'visiteur', rolePrincipal: 'visiteur', roles: ['visiteur'], nom: email.split('@')[0], creeLe: null };
            await db.collection("users").doc(cred.user.uid).set(defaultData);
            return { uid: cred.user.uid, emailVerified: !!(authUser && authUser.emailVerified), ...defaultData };
          }
        } catch (e) {
          return { uid: cred.user.uid, email, emailVerified: !!(auth.currentUser && auth.currentUser.emailVerified), role: 'visiteur', rolePrincipal: 'visiteur', roles: ['visiteur'], nom: email.split('@')[0] };
        }
      },
      fbLogout: async () => {
        try {
          const cu = auth.currentUser;
          if (cu) await db.collection("users").doc(cu.uid).set({ online: false }, { merge: true });
        } catch (e) { }
        await auth.signOut();
      },
      fbSaveMsg: async (convId, msg) => {
        await db.collection("conversations").doc(convId).collection("messages").add({ ...msg, creeLe: firebase.firestore.FieldValue.serverTimestamp() });
      },
      fbSaveCmd: async (cmd) => {
        await db.collection("commandes").doc(cmd.id).set({ ...cmd, creeLe: firebase.firestore.FieldValue.serverTimestamp() });
      },
    };

    // ══════════════════════════════════════════════
    //  STATE
    // ══════════════════════════════════════════════
    let STATE = {
      screen: 'splash',
      user: null,
      tab: 'home',
      selPrest: null,
      splashStep: 0,
      logoTaps: 0,
      logoTimer: null,
    };

    // ══════════════════════════════════════════════
    //  DATA
    // ══════════════════════════════════════════════
    let PRESTS = [];

    const CATS = [
      { id: "all", label: "Tous", icon: "🌍" },
      { id: "batiment", label: "Bâtiment", icon: "🏗️" },
      { id: "beaute", label: "Beauté & Bien-être", icon: "✂️" },
      { id: "auto", label: "Auto & Moto", icon: "🚗" },
      { id: "agriculture", label: "Agriculture & Élevage", icon: "🌱" },
      { id: "sante", label: "Santé", icon: "❤️" },
      { id: "education", label: "Éducation & Cours", icon: "📚" },
      { id: "tech", label: "Tech & Informatique", icon: "💻" },
      { id: "commerce", label: "Commerce & Livraison", icon: "🛒" },
      { id: "evenement", label: "Événements", icon: "🎉" },
      { id: "cuisine", label: "Cuisine & Traiteur", icon: "🍽️" },
      { id: "menage", label: "Ménage & Nettoyage", icon: "🧹" },
      { id: "securite", label: "Sécurité & Gardiennage", icon: "🛡️" },
      { id: "couture", label: "Couture & Mode", icon: "🧵" },
      { id: "media", label: "Photo & Vidéo", icon: "📸" },
    ];

    let CONVS = [];

    let CMDS = [];

    const STATUTS = {
      en_attente: { label: "En attente", color: "#F59E0B", icon: "⏳" },
      confirme: { label: "Confirmé", color: "#0ECFC9", icon: "✅" },
      en_cours: { label: "En cours", color: "#FF6B2B", icon: "🔄" },
      termine: { label: "Terminé", color: "#22C55E", icon: "🎉" },
      annule: { label: "Annulé", color: "#EF4444", icon: "❌" },
    };

    let PRESTS_UNSUB = null;
    let CONVS_UNSUB = null;
    let CMDS_UNSUB = null;
    let CHAT_UNSUB = null;
    let PRODUCTS_UNSUB = null;
    let REVIEWS_UNSUB = null;
    let NOTIFICATIONS_UNSUB = null;
    let PRODUCTS = [];
    let REVIEWS = [];
    let NOTIFICATIONS = [];
    let PORTFOLIO = [];
    let PORTFOLIO_OWNER_UID = null;
    let NOTIF_INIT_DONE = false;
    let prestMgmtTab = 'gestion';

    const DEFAULT_PREST_COLORS = ['#F5C842', '#FF6B9D', '#0ECFC9', '#A78BFA', '#22C55E', '#FB923C', '#4ADE80', '#38BDF8', '#60A5FA', '#F472B6'];
    const DEFAULT_PREST_EMOJIS = ['🔧', '💇', '⚡', '📚', '🐟', '🔩', '🌱', '💻', '🧵', '🚚'];

    function safeArray(v) { return Array.isArray(v) ? v : []; }
    function safeText(v, fallback = '') { return (typeof v === 'string' && v.trim()) ? v.trim() : fallback; }
    function hashCode(str) {
      str = String(str || '');
      let h = 0;
      for (let i = 0; i < str.length; i++) { h = ((h << 5) - h) + str.charCodeAt(i); h |= 0; }
      return Math.abs(h);
    }
    function inferPrestCategory(raw) {
      const s = (raw || '').toLowerCase();
      if (/électric|electric/.test(s)) return 'batiment';
      if (/plomb|maçon|macon|menuis|peint|carrel|bât|bat/.test(s)) return 'batiment';
      if (/coiff|esth|beaut|maquill|ongle/.test(s)) return 'beaute';
      if (/auto|moto|mecan|mécan|pi[eè]ce|garage/.test(s)) return 'auto';
      if (/pisc|agri|p[eé]pini|semence|elev|élev|ferme/.test(s)) return 'agriculture';
      if (/cours|prof|enseign|formation/.test(s)) return 'education';
      if (/info|inform|ordinateur|r[eé]seau|develop/.test(s)) return 'tech';
      if (/livraison|boutique|vente|commerce|vendeur/.test(s)) return 'commerce';
      if (/traiteur|cuisine|restaurant/.test(s)) return 'cuisine';
      if (/ménage|menage|nettoy/.test(s)) return 'menage';
      if (/s[eé]curit|gardien/.test(s)) return 'securite';
      if (/couture|styliste|mode/.test(s)) return 'couture';
      if (/photo|vid[eé]o|media/.test(s)) return 'media';
      return 'all';
    }
    function normalizePrest(uid, data) {
      data = data || {};
      const seed = hashCode(uid);
      const color = data.couleur || DEFAULT_PREST_COLORS[seed % DEFAULT_PREST_COLORS.length];
      const emoji = data.emoji || DEFAULT_PREST_EMOJIS[seed % DEFAULT_PREST_EMOJIS.length];
      const tags = safeArray(data.tags).filter(Boolean).slice(0, 3);
      const metier = safeText(data.metier, 'Prestataire');
      const ville = safeText(data.ville, 'Cameroun');
      return {
        id: uid,
        uid: uid,
        nom: safeText(data.nom, 'Prestataire KoneKt'),
        metier,
        cat: data.cat || inferPrestCategory(metier),
        ville,
        note: Number(data.note || 0) || 0,
        avis: Number(data.avis || 0) || 0,
        tarif: Number(data.tarif || 0) || 0,
        unite: safeText(data.unite, 'service'),
        tags: tags.length ? tags : [metier, ville].filter(Boolean).slice(0, 2),
        online: data.online === true,
        dispo: data.online === true,
        verifie: data.verifStatut === 'valide' || data.verifie === true,
        emoji,
        couleur: color,
        bio: safeText(data.bio, 'Prestataire inscrit sur KoneKt.'),
        tel: safeText(data.tel, ''),
        email: safeText(data.email, ''),
        photoURL: safeText(data.photoURL || data.photoBase64 || '', ''),
        photoBase64: safeText(data.photoBase64, ''),
        lat: (typeof data.lat === 'number') ? data.lat : null,
        lng: (typeof data.lng === 'number') ? data.lng : null,
        roles: getUserRoles(data),
        role: getUserRoles(data).includes('prestataire') ? 'prestataire' : (data.role || 'prestataire')
      };
    }
    function normalizeConv(docId, data) {
      data = data || {};
      const msgs = safeArray(data.msgs);
      return {
        id: docId,
        prestId: data.prestId || '',
        nonLus: Number(data.nonLus || 0) || 0,
        statut: safeText(data.statut, 'Nouveau'),
        msgs: msgs
      };
    }
    function normalizeCmd(docId, data) {
      data = data || {};
      return {
        id: docId,
        prestId: data.prestId || data.prestataireUid || '',
        clientUid: safeText(data.clientUid, ''),
        clientNom: safeText(data.clientNom, 'Client'),
        clientEmail: safeText(data.clientEmail, ''),
        statut: data.statut || 'en_attente',
        service: safeText(data.service, 'Service'),
        date: safeText(data.date, new Date().toISOString().slice(0, 10)),
        heure: safeText(data.heure, '08:00'),
        duree: Number(data.duree || 1) || 1,
        adresse: safeText(data.adresse, ''),
        total: Number(data.total || 0) || 0,
        cree: safeText(data.cree, ''),
        clientConfirme: data.clientConfirme === true
      };
    }

    function normalizeProduct(docId, data) {
      data = data || {};
      return {
        id: docId,
        ownerUid: data.ownerUid || '',
        title: safeText(data.title, 'Activité'),
        price: Number(data.price || 0) || 0,
        description: safeText(data.description, ''),
        comment: safeText(data.comment, ''),
        photoBase64: safeText(data.photoBase64, ''),
        createdAt: data.createdAt || null
      };
    }

    function normalizeReview(docId, data) {
      data = data || {};
      return {
        id: docId,
        prestId: String(data.prestId || ''),
        authorUid: String(data.authorUid || ''),
        authorName: safeText(data.authorName, 'Utilisateur'),
        note: Math.max(1, Math.min(5, Number(data.note || 5) || 5)),
        comment: safeText(data.comment, ''),
        createdAt: data.createdAt || null
      };
    }
    function stopRealtime() {
      try { if (PRESTS_UNSUB) PRESTS_UNSUB(); } catch (e) { }
      try { if (CONVS_UNSUB) CONVS_UNSUB(); } catch (e) { }
      try { if (CMDS_UNSUB) CMDS_UNSUB(); } catch (e) { }
      try { if (CHAT_UNSUB) CHAT_UNSUB(); } catch (e) { }
      try { if (PRODUCTS_UNSUB) PRODUCTS_UNSUB(); } catch (e) { }
      try { if (REVIEWS_UNSUB) REVIEWS_UNSUB(); } catch (e) { }
      try { if (NOTIFICATIONS_UNSUB) NOTIFICATIONS_UNSUB(); } catch (e) { }
      PRESTS_UNSUB = CONVS_UNSUB = CMDS_UNSUB = CHAT_UNSUB = PRODUCTS_UNSUB = REVIEWS_UNSUB = NOTIFICATIONS_UNSUB = null;
    }
    function loadPrestatairesRealtime() {
      try { if (PRESTS_UNSUB) PRESTS_UNSUB(); } catch (e) { }
      PRESTS_UNSUB = db.collection('users').where('role', '==', 'prestataire').onSnapshot(function (snap) {
        PRESTS = snap.docs
          .map(function (doc) { return { id: doc.id, ...(doc.data() || {}) }; })
          .map(function (u) { return normalizePrest(u.id, u); });
        if (STATE.screen === 'app' && STATE.tab === 'home' && !STATE.selPrest) { renderHome(); }
        if (STATE.screen === 'app' && STATE.tab === 'profile' && STATE.user && STATE._adminMode) { renderAdmin(); }
      }, function (err) {
        console.error('PRESTS snapshot error', err);
        PRESTS = [];
        if (STATE.screen === 'app' && STATE.tab === 'home' && !STATE.selPrest) { renderHome(); }
      });
    }
    function loadConvsRealtime() {
      if (!STATE.user || !STATE.user.uid) return;
      try { if (CONVS_UNSUB) CONVS_UNSUB(); } catch (e) { }
      CONVS_UNSUB = db.collection('conversations').where('participants', 'array-contains', STATE.user.uid).onSnapshot(function (snap) {
        CONVS = snap.docs.map(function (doc) {
          const d = doc.data() || {};
          const otherIds = safeArray(d.participants).filter(function (x) { return x !== STATE.user.uid; });
          const prestId = d.prestId || otherIds[0] || '';
          const lastText = safeText(d.lastText, '');
          const lastFromMe = d.lastSenderUid === STATE.user.uid;
          return {
            id: doc.id,
            prestId: prestId,
            clientUid: d.clientUid || '',
            participants: safeArray(d.participants),
            nonLus: Number(d.unreadBy && d.unreadBy[STATE.user.uid] || 0) || 0,
            statut: safeText(d.statut, 'Conversation'),
            msgs: lastText ? [{ id: 'last', from: lastFromMe ? 'me' : 'them', text: lastText, time: safeText(d.lastTime, ''), date: 'Aujourd\'hui' }] : []
          };
        }).filter(function (cv) { return !!cv.prestId; });
        var unreadTotal = CONVS.reduce(function (a, c) { return a + (c.nonLus || 0); }, 0);
        if (MSG_INIT_DONE && unreadTotal > LAST_UNREAD_TOTAL) {
          var deltaConv = CONVS.find(function (c) { return (c.nonLus || 0) > 0; });
          var pp = deltaConv ? prest(deltaConv.prestId) : null;
          pushAppNotification('Nouveau message', pp ? ('De ' + pp.nom) : 'Tu as reçu un nouveau message');
        }
        LAST_UNREAD_TOTAL = unreadTotal;
        MSG_INIT_DONE = true;
        if (STATE.screen === 'app' && STATE.tab === 'msgs' && !selConvId) { renderMsgList(); }
        if (STATE.screen === 'app' && STATE.user && !STATE._adminMode) { setNav(true, STATE.tab); }
      }, function (err) {
        console.error('CONVS snapshot error', err);
        CONVS = [];
      });
    }
    function loadCmdsRealtime() {
      if (!STATE.user || !STATE.user.uid) return;
      try { if (CMDS_UNSUB) CMDS_UNSUB(); } catch (e) { }
      const field = STATE.user.role === 'prestataire' ? 'prestataireUid' : 'clientUid';
      CMDS_UNSUB = db.collection('commandes').where(field, '==', STATE.user.uid).onSnapshot(function (snap) {
        CMDS = snap.docs.map(function (doc) { return normalizeCmd(doc.id, doc.data()); });
        var activeTotal = CMDS.filter(function (c) { return ['en_attente', 'confirme', 'en_cours'].includes(c.statut); }).length;
        if (CMD_INIT_DONE && activeTotal > LAST_ACTIVE_CMD_TOTAL) {
          pushAppNotification(STATE.user.role === 'prestataire' ? 'Nouvelle commande' : 'Mise à jour de commande', STATE.user.role === 'prestataire' ? 'Une commande a été reçue' : 'Une commande a été mise à jour');
        }
        LAST_ACTIVE_CMD_TOTAL = activeTotal;
        CMD_INIT_DONE = true;
        if (STATE.screen === 'app' && STATE.tab === 'cmds' && !selCmdId) { renderCmdList(); }
        if (STATE.screen === 'app' && STATE.user && !STATE._adminMode) { setNav(true, STATE.tab); }
      }, function (err) {
        console.error('CMDS snapshot error', err);
        CMDS = [];
      });
    }
    function loadProductsRealtime() {
      try { if (PRODUCTS_UNSUB) PRODUCTS_UNSUB(); } catch (e) { }
      PRODUCTS_UNSUB = db.collection('products').onSnapshot(function (snap) {
        PRODUCTS = snap.docs.map(function (doc) { return normalizeProduct(doc.id, doc.data()); });
        if (STATE.screen === 'app' && STATE.tab === 'profile' && STATE.user && STATE.user.role === 'prestataire') { renderProfile(); }
        if (STATE.screen === 'app' && STATE.tab === 'home' && STATE.selPrest) { renderPrestDetail(); }
      }, function (err) {
        console.error('PRODUCTS snapshot error', err);
        PRODUCTS = [];
      });
    }
    function loadNotificationsRealtime() {
      if (!STATE.user || !STATE.user.uid) return;
      try { if (NOTIFICATIONS_UNSUB) NOTIFICATIONS_UNSUB(); } catch (e) { }
      NOTIFICATIONS_UNSUB = db.collection('notifications')
        .where('uid', '==', STATE.user.uid)
        .where('lu', '==', false)
        .orderBy('creeLe', 'desc')
        .limit(20)
        .onSnapshot(function (snap) {
          const prev = NOTIFICATIONS.length;
          NOTIFICATIONS = snap.docs.map(function (doc) {
            var d = doc.data() || {};
            return { id: doc.id, title: d.title || '', body: d.body || '' };
          });
          if (NOTIF_INIT_DONE && NOTIFICATIONS.length > prev) {
            var n = NOTIFICATIONS[0];
            if (n) pushAppNotification(n.title, n.body);
          }
          NOTIF_INIT_DONE = true;
          if (STATE.screen === 'app' && STATE.user && !STATE._adminMode) setNav(true, STATE.tab);
        }, function (err) { console.error('NOTIFICATIONS error', err); });
    }

    function startRealtime() {
      ensureNotificationPermission();
      // Reset stale online flags from previous sessions
      db.collection('users').where('role', '==', 'prestataire').where('online', '==', true).get()
        .then(function (snap) {
          const batch = db.batch();
          snap.docs.forEach(function (doc) {
            if (!STATE.user || doc.id !== STATE.user.uid) batch.update(doc.ref, { online: false });
          });
          return batch.commit();
        }).catch(function () { });
      loadPrestatairesRealtime();
      loadProductsRealtime();
      if (STATE.user && STATE.user.uid) {
        loadConvsRealtime();
        loadCmdsRealtime();
        loadNotificationsRealtime();
      }
    }


    const ADMIN_PIN = "2580";
    let logoTaps = 0, logoTimer = null;
    let activeCat = "all", searchVal = "", selConvId = null, selCmdId = null;
    let _heroTimer = null, _heroIdx = 0;
    let USER_GEO = null;
    let GEO_BUSY = false;
    let MSG_INIT_DONE = false;
    let CMD_INIT_DONE = false;
    let LAST_UNREAD_TOTAL = 0;
    let LAST_ACTIVE_CMD_TOTAL = 0;

    function ensureNotificationPermission() {
      try {
        if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().catch(function () { });
        }
      } catch (e) { }
    }
    function pushAppNotification(title, body) {
      try {
        showToast(title + (body ? ' — ' + body : ''));
        if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
          new Notification(title, { body: body || '', icon: 'icon-192.png' });
        }
      } catch (e) { }
    }
    let newOrderStep = 0, newOrderForm = { prestId: null, service: "", adresse: "", date: "", heure: "08:00", duree: 1 };
    let CART = []; let selectedProductItem = null;
    let reviewNote = 0, reviewComment = "", adminTab = "home", verifTab = "pending";
    let pendingPrests = [
      { id: "P001", nom: "Félix Ondoa", metier: "Menuisier", ville: "Douala", emoji: "🪚", couleur: "#FB923C", hasId: true },
      { id: "P002", nom: "Carine Beti", metier: "Vendeuse jeans", ville: "Yaoundé", emoji: "👖", couleur: "#F472B6", hasId: true },
      { id: "P003", nom: "Alain Moukam", metier: "Pièces auto", ville: "Bafoussam", emoji: "🔩", couleur: "#60A5FA", hasId: false },
    ];
    let signals = [
      { id: "S001", type: "Comportement", de: "Marc T.", contre: "Samuel N.", gravite: "haute", desc: "Prestataire agressif lors de l'intervention." },
      { id: "S002", type: "Arnaque", de: "Sophie M.", contre: "Inconnu", gravite: "moyenne", desc: "Paiement effectué mais service non rendu." },
    ];

    // ══════════════════════════════════════════════
    //  UTILS
    // ══════════════════════════════════════════════
    const $ = id => document.getElementById(id);
    const s = n => { const sc = $('screen'); sc.innerHTML = n; sc.scrollTop = 0; };
    const fmt = n => n.toLocaleString('fr-FR') + ' FCFA';
    const stars = n => '★'.repeat(Math.floor(n)) + '☆'.repeat(5 - Math.floor(n));
    const prest = id => PRESTS.find(p => String(p.id) === String(id));
    const now = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    async function compressImageFile(file, opts = {}) {
      const maxWidth = opts.maxWidth || 1280;
      const maxHeight = opts.maxHeight || 1280;
      const targetBytes = opts.targetBytes || 850000;
      const minQuality = opts.minQuality || 0.45;

      const readAsDataURL = (f) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(f);
      });

      const dataUrl = await readAsDataURL(file);
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = dataUrl;
      });

      let { width, height } = img;
      const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.82;
      let out = canvas.toDataURL('image/jpeg', quality);

      while (out.length > targetBytes && quality > minQuality) {
        quality -= 0.08;
        out = canvas.toDataURL('image/jpeg', quality);
      }

      // last resort: shrink dimensions further once if still too big
      if (out.length > targetBytes) {
        const canvas2 = document.createElement('canvas');
        canvas2.width = Math.max(480, Math.round(width * 0.72));
        canvas2.height = Math.max(480, Math.round(height * 0.72));
        const ctx2 = canvas2.getContext('2d');
        ctx2.drawImage(canvas, 0, 0, canvas2.width, canvas2.height);
        quality = 0.72;
        out = canvas2.toDataURL('image/jpeg', quality);
        while (out.length > targetBytes && quality > minQuality) {
          quality -= 0.08;
          out = canvas2.toDataURL('image/jpeg', quality);
        }
      }

      return out;
    }



    let APP_LANG = localStorage.getItem('konekt_lang') || 'fr';

    const I18N = {
      fr: {
        home: 'Accueil', msgs: 'Messages', cmds: 'Commandes', profile: 'Profil',
        choose_role: 'Je suis...', visitor: 'Un visiteur', visitor_sub: 'Je cherche un service',
        provider: 'Un prestataire', provider_sub: 'Je propose mes services',
        login_title: 'Bon retour 👋', login_sub: 'Connecte-toi à ton compte KoneKt',
        register_title: 'Créer un compte', full_name: 'Nom complet', email: 'Email', password: 'Mot de passe',
        profession: 'Votre métier', city: 'Ville', phone: 'Numéro de téléphone',
        home_title: 'Trouver un prestataire', around_you: 'Autour de vous', all_cameroon: 'Tout le Cameroun',
        search_placeholder: 'Rechercher par activité, nom ou ville', near_me: 'Autour de moi',
        clear: 'Effacer', no_provider: 'Aucun prestataire trouvé.',
        edit_profile: 'Modifier mon profil', save: 'Enregistrer', logout: 'Se déconnecter',
        sign_in: 'Se connecter', my_profile: 'Mon profil',
        skip: 'Passer', next: 'Suivant →', start: 'Commencer 🚀',
        cameroon_label: 'Cameroun 🇨🇲',
        platform_no1: 'PLATEFORME N°1 AU CAMEROUN',
        find_fast: 'Trouvez le bon prestataire, vite.',
        notif_soon: 'Notifications bientôt disponibles',
        on_quote: 'Sur devis',
        online_status: '● En ligne', offline_status: '○ Hors ligne',
        about: 'À propos',
        identity_verified: 'Identité vérifiée',
        id_checked_by: "Pièce d'identité contrôlée par KoneKt",
        no_description: 'Aucune description.',
        see_quote: 'Voir / demander un devis',
        no_activity: 'Aucune activité publiée pour le moment.',
        edit_review: 'Modifier mon avis',
        leave_review: 'Laisser un avis',
        login_review_toast: "Connecte-toi pour laisser un avis.",
        sign_in_rate: 'Se connecter pour noter',
        no_comment: 'Aucun commentaire.',
        no_reviews_first: 'Aucun avis pour le moment. Soyez le premier à noter ce prestataire.',
        no_reviews: 'Aucun avis pour le moment.',
        send_message_btn: 'Envoyer un message',
        place_order: 'Passer une commande',
        no_conversation: 'Aucune conversation',
        write_message: 'Écrire un message...',
        today: "Aujourd'hui",
        management_tab: 'Gestion',
        my_activities_tab: 'Mes activités',
        received_orders: 'Commandes reçues',
        pending_ongoing: 'En attente / en cours',
        published_activities: 'Activités publiées',
        status_label: 'Statut',
        quick_actions: 'Actions rapides',
        publish_activity: 'Publier une activité',
        view_orders: 'Voir les commandes reçues',
        view_messages: 'Voir les messages',
        my_pro_profile: 'Mon profil professionnel',
        name_label: 'Nom',
        job_label: 'Métier',
        gps_position: 'Position GPS',
        not_defined: 'Non définie',
        bio_label: 'Bio',
        no_bio: 'Aucune bio renseignée.',
        my_location: 'Ma position',
        switch_profile: 'Changer de profil',
        community: 'Rejoins la communauté KoneKt 🇨🇲',
        create_provider_btn: 'Créer mon profil prestataire',
        create_account_btn: 'Créer mon compte',
        already_account: 'Déjà un compte ?',
        sign_in_arrow: 'Se connecter →',
        later: 'Plus tard',
        provider_chip: '🔧 Prestataire',
        visitor_chip: '👤 Visiteur / Client',
        my_activities_services: 'Mes activités / services',
        publish_activities_text: 'Publie tes activités, tarifs, commentaires et réalisations.',
        no_activity_yet: 'Aucune activité publiée pour le moment.',
        geo_not_supported: 'Géolocalisation non prise en charge',
        position_detected: 'Position détectée ✓',
        geo_error: 'Impossible d\'obtenir la position',
        verified: 'Vérifié',
        active_providers: 'prestataires actifs',
        providers_label: 'prestataires',
        online_label: 'en ligne',
        no_results_title: 'Aucun résultat',
        try_other_keyword: 'Essaie un autre mot-clé',
        position_updated: 'Position mise à jour',
        image_too_heavy: 'Image trop lourde. Essaie une photo plus légère.'
      },
      en: {
        home: 'Home', msgs: 'Messages', cmds: 'Orders', profile: 'Profile',
        choose_role: 'I am...', visitor: 'A visitor', visitor_sub: 'I am looking for a service',
        provider: 'A provider', provider_sub: 'I offer my services',
        login_title: 'Welcome back 👋', login_sub: 'Sign in to your KoneKt account',
        register_title: 'Create an account', full_name: 'Full name', email: 'Email', password: 'Password',
        profession: 'Your profession', city: 'City', phone: 'Phone number',
        home_title: 'Find a provider', around_you: 'Near you', all_cameroon: 'All Cameroon',
        search_placeholder: 'Search by activity, name or city', near_me: 'Near me',
        clear: 'Clear', no_provider: 'No provider found.',
        edit_profile: 'Edit profile', save: 'Save', logout: 'Sign out',
        sign_in: 'Sign in', my_profile: 'My profile',
        skip: 'Skip', next: 'Next →', start: 'Start 🚀',
        cameroon_label: 'Cameroon 🇨🇲',
        platform_no1: 'NO.1 PLATFORM IN CAMEROON',
        find_fast: 'Find the right provider, fast.',
        notif_soon: 'Notifications coming soon',
        on_quote: 'On quote',
        online_status: '● Online', offline_status: '○ Offline',
        about: 'About',
        identity_verified: 'Identity verified',
        id_checked_by: 'ID checked by KoneKt',
        no_description: 'No description.',
        see_quote: 'View / request a quote',
        no_activity: 'No activity published yet.',
        edit_review: 'Edit my review',
        leave_review: 'Leave a review',
        login_review_toast: 'Sign in to leave a review.',
        sign_in_rate: 'Sign in to rate',
        no_comment: 'No comment.',
        no_reviews_first: 'No reviews yet. Be the first to rate this provider.',
        no_reviews: 'No reviews yet.',
        send_message_btn: 'Send a message',
        place_order: 'Place an order',
        no_conversation: 'No conversation',
        write_message: 'Write a message...',
        today: 'Today',
        management_tab: 'Management',
        my_activities_tab: 'My activities',
        received_orders: 'Received orders',
        pending_ongoing: 'Pending / ongoing',
        published_activities: 'Published activities',
        status_label: 'Status',
        quick_actions: 'Quick actions',
        publish_activity: 'Publish an activity',
        view_orders: 'View received orders',
        view_messages: 'View messages',
        my_pro_profile: 'My professional profile',
        name_label: 'Name',
        job_label: 'Profession',
        gps_position: 'GPS position',
        not_defined: 'Not set',
        bio_label: 'Bio',
        no_bio: 'No bio provided.',
        my_location: 'My location',
        switch_profile: 'Switch profile',
        community: 'Join the KoneKt community 🇨🇲',
        create_provider_btn: 'Create my provider profile',
        create_account_btn: 'Create my account',
        already_account: 'Already have an account?',
        sign_in_arrow: 'Sign in →',
        later: 'Later',
        provider_chip: '🔧 Provider',
        visitor_chip: '👤 Visitor / Client',
        my_activities_services: 'My activities / services',
        publish_activities_text: 'Publish your activities, prices, comments and work.',
        no_activity_yet: 'No activity published yet.',
        geo_not_supported: 'Geolocation not supported',
        position_detected: 'Location detected ✓',
        geo_error: 'Unable to get your location',
        verified: 'Verified',
        active_providers: 'active providers',
        providers_label: 'providers',
        online_label: 'online',
        no_results_title: 'No results',
        try_other_keyword: 'Try another keyword',
        position_updated: 'Location updated',
        image_too_heavy: 'Image too large. Try a lighter photo.'
      }
    };

    function t(key) {
      const dict = I18N[APP_LANG] || I18N.fr;
      return dict[key] || (I18N.fr[key] || key);
    }

    function setLang(lang) {
      APP_LANG = (lang === 'en') ? 'en' : 'fr';
      localStorage.setItem('konekt_lang', APP_LANG);
      render();
      setTimeout(function () { try { translateUI(document.body); } catch (e) { } }, 0);
    }

    function legalLinksHTML() {
      return `<div style="text-align:center;margin:18px 0 4px;font-size:12px;color:var(--muted)">
    <a href="privacy.html" style="color:var(--muted);text-decoration:underline">Politique de confidentialité</a>
    <span style="margin:0 6px">·</span>
    <a href="terms.html" style="color:var(--muted);text-decoration:underline">Conditions d'utilisation</a>
  </div>`;
    }

    function langSwitchHTML() {
      return `<div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:10px">
    <button onclick="setLang('fr')" style="padding:6px 10px;border:none;border-radius:10px;background:${APP_LANG === 'fr' ? 'var(--accent)' : 'var(--sand)'};color:#fff;font-size:12px;font-weight:700">FR</button>
    <button onclick="setLang('en')" style="padding:6px 10px;border:none;border-radius:10px;background:${APP_LANG === 'en' ? 'var(--accent)' : 'var(--sand)'};color:#fff;font-size:12px;font-weight:700">EN</button>
  </div>`;
    }

    const TEXT_PAIRS = [
      ['Bienvenue sur KoneKt', 'Welcome to KoneKt'],
      ['Trouvez n\'importe quel service', 'Find any service'],
      ['Évaluez & faites confiance', 'Rate & trust'],
      ['La plateforme qui connecte prestataires et clients au Cameroun', 'The platform connecting providers and clients in Cameroon'],
      ['Plombier, coiffeur, agriculteur… tous les prestataires en un clic', 'Plumber, hairdresser, farmer… all providers in one tap'],
      ['Notes, avis et vérification d\'identité pour des prestataires fiables et compétents', 'Ratings, reviews and identity verification for reliable and skilled providers'],
      ['Passer', 'Skip'],
      ['Suivant →', 'Next →'],
      ['Commencer 🚀', 'Start 🚀'],
      ['Cameroun 🇨🇲', 'Cameroon 🇨🇲'],
      ['Je suis...', 'I am...'],
      ['Un visiteur', 'A visitor'],
      ['Je cherche un service', 'I am looking for a service'],
      ['Un prestataire', 'A provider'],
      ['Je propose mes services', 'I offer my services'],
      ['Bon retour 👋', 'Welcome back 👋'],
      ['Connecte-toi à ton compte KoneKt', 'Sign in to your KoneKt account'],
      ['Se connecter', 'Sign in'],
      ['Pas encore de compte ?', 'No account yet?'],
      ['S\'inscrire →', 'Sign up →'],
      ['Créer un compte', 'Create an account'],
      ['Rejoins la communauté KoneKt 🇨🇲', 'Join the KoneKt community 🇨🇲'],
      ['Nom complet', 'Full name'],
      ['Mot de passe', 'Password'],
      ['Votre métier', 'Your profession'],
      ['Ville', 'City'],
      ['Numéro de téléphone', 'Phone number'],
      ['Créer mon profil prestataire', 'Create my provider profile'],
      ['Créer mon compte', 'Create my account'],
      ['Déjà un compte ?', 'Already have an account?'],
      ['Prestataire', 'Provider'],
      ['Visiteur / Client', 'Visitor / Client'],
      ['Vérification d\'identité', 'Identity verification'],
      ['Optionnel mais recommandé', 'Optional but recommended'],
      ['Les prestataires vérifiés obtiennent un badge ✓ sur leur profil et inspirent plus confiance aux clients.', 'Verified providers get a ✓ badge on their profile and inspire more trust in clients.'],
      ['Numéro CNI / Passeport', 'ID / Passport number'],
      ['Numéro de la CNI / Passeport', 'ID / Passport number'],
      ['Photo de votre pièce d\'identité', 'Photo of your ID'],
      ['Selfie pour confirmer votre identité', 'Selfie to confirm your identity'],
      ['Plus tard', 'Later'],
      ['Accueil', 'Home'],
      ['Messages', 'Messages'],
      ['Commandes', 'Orders'],
      ['Profil', 'Profile'],
      ['Trouver un prestataire', 'Find a provider'],
      ['Tout le Cameroun', 'All Cameroon'],
      ['Autour de vous', 'Near you'],
      ['Autour de moi', 'Near me'],
      ['Effacer', 'Clear'],
      ['Aucun prestataire trouvé.', 'No provider found.'],
      ['Tous', 'All'],
      ['Bâtiment', 'Construction'],
      ['Beauté & Bien-être', 'Beauty & Wellness'],
      ['Auto & Moto', 'Auto & Moto'],
      ['Agriculture & Élevage', 'Agriculture & Farming'],
      ['Santé', 'Health'],
      ['Éducation & Cours', 'Education & Lessons'],
      ['Tech & Informatique', 'Tech & IT'],
      ['Commerce & Livraison', 'Commerce & Delivery'],
      ['Événements', 'Events'],
      ['Cuisine & Traiteur', 'Food & Catering'],
      ['Ménage & Nettoyage', 'Cleaning'],
      ['Sécurité & Gardiennage', 'Security'],
      ['Couture & Mode', 'Fashion & Tailoring'],
      ['Photo & Vidéo', 'Photo & Video'],
      ['Trouver le bon prestataire, vite.', 'Find the right provider, fast.'],
      ['PLATEFORME N°1 AU CAMEROUN', 'NO.1 PLATFORM IN CAMEROON'],
      ['prestataires actifs', 'active providers'],
      ['prestataires', 'providers'],
      ['en ligne', 'online'],
      ['Dispo', 'Available'],
      ['Occupé', 'Busy'],
      ['En ligne', 'Online'],
      ['Hors ligne', 'Offline'],
      ['Gestion', 'Management'],
      ['Mon profil', 'My profile'],
      ['Mes activités', 'My activities'],
      ['Commandes reçues', 'Received orders'],
      ['En attente / en cours', 'Pending / ongoing'],
      ['Activités publiées', 'Published activities'],
      ['Statut', 'Status'],
      ['Actions rapides', 'Quick actions'],
      ['Voir les commandes reçues', 'View received orders'],
      ['Voir les messages', 'View messages'],
      ['Mon profil professionnel', 'My professional profile'],
      ['Nom', 'Name'],
      ['Téléphone', 'Phone'],
      ['Position GPS', 'GPS position'],
      ['Non définie', 'Not set'],
      ['Bio', 'Bio'],
      ['Modifier mon profil', 'Edit my profile'],
      ['Ma position', 'My location'],
      ['Mes activités / services', 'My activities / services'],
      ['Publie tes activités, tarifs, commentaires et réalisations.', 'Publish your activities, prices, comments and work.'],
      ['Aucune activité publiée pour le moment.', 'No activity published yet.'],
      ['Modifier', 'Edit'],
      ['Supprimer', 'Delete'],
      ['Se déconnecter', 'Sign out'],
      ['Modifier le profil', 'Edit profile'],
      ['Photo de profil', 'Profile photo'],
      ['Choisir une photo', 'Choose a photo'],
      ['Enregistrer', 'Save'],
      ['Sécurité & confidentialité', 'Security & privacy'],
      ['Aide & support', 'Help & support'],
      ['Politique de confidentialité', 'Privacy policy'],
      ['Conditions d\'utilisation', 'Terms of use'],
      ['Notifications', 'Notifications'],
      ['Langue', 'Language'],
      ['Langue : Français', 'Language'],
      ['Langue : English', 'Language'],
      ['Utilisateurs réels', 'Real users'],
      ['Liste des visiteurs et prestataires inscrits.', 'List of registered visitors and providers.'],
      ['Visiteurs', 'Visitors'],
      ['Prestataires', 'Providers'],
      ['Aucun utilisateur.', 'No user.'],
      ['Réinitialiser le mot de passe', 'Reset password'],
      ['Email non vérifié', 'Unverified email'],
      ['Email vérifié', 'Verified email'],
      ['Renvoyer l\'email', 'Resend email'],
      ['Un email de confirmation a été envoyé.', 'A verification email has been sent.'],
      ['Clique sur le lien reçu pour valider ton adresse.', 'Click the received link to verify your address.'],
      ['Impossible d\'envoyer l\'email de confirmation', 'Unable to send verification email'],
      ['Impossible d\'envoyer l\'email de réinitialisation', 'Unable to send password reset email'],
      ['Nouvelle commande', 'New order'],
      ['Mes commandes', 'My orders'],
      ['Commandes terminées', 'Completed orders'],
      ['Aucune commande', 'No order'],
      ['Aucune commande reçue', 'No received order'],
      ['En cours', 'In progress'],
      ['Terminées', 'Completed'],
      ['Profil prestataire', 'Provider profile'],
      ['Contact', 'Contact'],
      ['Avis', 'Reviews'],
      ['Infos', 'Info'],
      ['Activités', 'Activities'],
      ['Voir profil public', 'View public profile'],
      ['Utilisateurs', 'Users'],
      ['Vérifs', 'Verifs'],
      ['Signalements', 'Reports'],
      ['Administration', 'Administration'],
      ['Prestataire inscrit sur KoneKt.', 'Provider registered on KoneKt.'],
      ['Provider inscrit sur KoneKt.', 'Provider registered on KoneKt.'],
      ['Sur devis', 'On quote']
    ];

    function trText(value) {
      let out = value;
      const pairs = TEXT_PAIRS.slice().sort(function (a, b) { return Math.max(b[0].length, b[1].length) - Math.max(a[0].length, a[1].length); });
      pairs.forEach(function (pair) {
        const fr = pair[0], en = pair[1];
        if (APP_LANG === 'en') {
          out = out.split(fr).join(en);
        } else {
          out = out.split(en).join(fr);
        }
      });
      return out;
    }

    function translateUI(root) {
      root = root || document.body;

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (node) {
        const raw = node.nodeValue;
        if (!raw || !raw.trim()) return;
        const translated = trText(raw);
        if (translated !== raw) node.nodeValue = translated;
      });

      root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(function (el) {
        const p = el.getAttribute('placeholder');
        if (p) el.setAttribute('placeholder', trText(p));
      });

      root.querySelectorAll('[title]').forEach(function (el) {
        const p = el.getAttribute('title');
        if (p) el.setAttribute('title', trText(p));
      });
    }

    function showLanguageModal() {
      const old = document.getElementById('language-modal'); if (old) old.remove();
      const modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'language-modal';
      modal.style.cssText = 'align-items:center;padding:24px';
      modal.innerHTML = `
    <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:24px;padding:24px 20px;width:100%;max-width:340px;box-shadow:var(--shadow-lg)">
      <div style="font-size:19px;font-weight:800;margin-bottom:8px">${APP_LANG === 'en' ? 'Choose language' : 'Choisir la langue'}</div>
      <div style="color:var(--muted);font-size:13px;line-height:1.6;margin-bottom:18px">${APP_LANG === 'en' ? 'Select your preferred language.' : 'Sélectionne ta langue préférée.'}</div>
      <button class="btn ${APP_LANG === 'fr' ? 'btn-primary' : 'btn-outline'}" onclick="setLang('fr');document.getElementById('language-modal').remove();" style="margin-bottom:10px">🇫🇷 Français</button>
      <button class="btn ${APP_LANG === 'en' ? 'btn-primary' : 'btn-outline'}" onclick="setLang('en');document.getElementById('language-modal').remove();">🇬🇧 English</button>
    </div>
  `;
      document.body.appendChild(modal);
    }

    function getUserRoles(data) {
      if (data && Array.isArray(data.roles) && data.roles.length) return data.roles;
      if (data && data.role) return [data.role];
      return ['visiteur'];
    }
    function getDefaultRole(data) {
      const roles = getUserRoles(data);
      if (data && data.rolePrincipal && roles.includes(data.rolePrincipal)) return data.rolePrincipal;
      if (data && data.role && roles.includes(data.role)) return data.role;
      return roles[0] || 'visiteur';
    }
    function chooseRoleAndContinue(role) {
      if (!STATE.user) return;
      STATE.user.role = role;
      STATE.user.rolePrincipal = role;
      STATE.tab = role === 'admin' ? 'admin' : (role === 'prestataire' ? 'profile' : 'home');
      const m = document.getElementById('role-chooser-modal'); if (m) m.remove();
      render();
    }
    function showRoleChooser(roles) {
      const old = document.getElementById('role-chooser-modal'); if (old) old.remove();
      document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay" id="role-chooser-modal" style="align-items:center;padding:24px">
      <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:24px;padding:24px 20px;width:100%;max-width:340px;box-shadow:var(--shadow-lg)">
        <div style="font-size:22px;font-weight:800;margin-bottom:8px">Choisir un profil</div>
        <div style="color:var(--muted);font-size:13px;line-height:1.6;margin-bottom:18px">Cet email est lié à plusieurs profils. Choisis celui que tu veux utiliser maintenant.</div>
        ${roles.includes('visiteur') ? `<button class="btn btn-outline" onclick="chooseRoleAndContinue('visiteur')" style="margin-bottom:10px">👤 Continuer comme visiteur</button>` : ''}
        ${roles.includes('prestataire') ? `<button class="btn btn-primary" onclick="chooseRoleAndContinue('prestataire')" style="margin-bottom:6px">🔧 Continuer comme prestataire</button>` : ''}
      </div>
    </div>
  `);
    }
    async function sendVerificationEmailIfNeeded() {
      try {
        const cu = auth.currentUser;
        if (cu && !cu.emailVerified) {
          auth.languageCode = APP_LANG === 'en' ? 'en' : 'fr';
          await cu.sendEmailVerification(getEmailActionSettings());
          showToast(APP_LANG === 'en' ? 'Verification email sent' : '📧 Email de confirmation envoyé');
        }
      } catch (e) {
        console.error('send verification error', e);
        showToast(APP_LANG === 'en' ? 'Unable to send verification email' : "Impossible d'envoyer l'email de confirmation", 'var(--err)');
      }
    }
    function verificationBannerHTML() {
      if (!STATE.user || STATE.user.emailVerified) return '';
      return `<div class="card" style="margin-bottom:14px;border-color:#D4A01755;background:linear-gradient(135deg,rgba(212,160,23,.12),rgba(91,184,245,.08))">
    <div style="display:flex;gap:12px;align-items:flex-start">
      <div style="font-size:24px">📧</div>
      <div style="flex:1">
        <div style="font-weight:800;font-size:14px;margin-bottom:4px">Email non confirmé</div>
        <div style="color:var(--text2);font-size:12px;line-height:1.6;margin-bottom:10px">Un email de confirmation a été envoyé. Clique sur le lien reçu pour valider ton adresse.</div>
        <button class="btn btn-outline" onclick="resendVerificationEmail()" style="padding:10px 14px">Renvoyer l'email</button>
      </div>
    </div>
  </div>`;
    }
    async function resendVerificationEmail() {
      await sendVerificationEmailIfNeeded();
    }

    function getEmailActionSettings() {
      const cleanUrl = window.location.origin + window.location.pathname;
      return {
        url: cleanUrl,
        handleCodeInApp: false
      };
    }

    async function adminSendPasswordReset(email) {
      try {
        if (!email) {
          showToast(APP_LANG === 'en' ? 'No email for this user' : 'Aucun email pour cet utilisateur', 'var(--err)');
          return;
        }
        auth.languageCode = APP_LANG === 'en' ? 'en' : 'fr';
        await auth.sendPasswordResetEmail(email, getEmailActionSettings());
        showToast(APP_LANG === 'en' ? 'Reset email sent' : 'Email de réinitialisation envoyé');
      } catch (e) {
        console.error('password reset email error', e);
        let msg = APP_LANG === 'en' ? 'Unable to send reset email' : "Impossible d'envoyer l'email de réinitialisation";
        if (e && e.code === 'auth/invalid-email') msg = APP_LANG === 'en' ? 'Invalid email address' : 'Adresse email invalide';
        if (e && e.code === 'auth/user-not-found') msg = APP_LANG === 'en' ? 'User not found in authentication' : "Utilisateur introuvable dans l'authentification";
        showToast(msg, 'var(--err)');
      }
    }

    function distanceKm(lat1, lng1, lat2, lng2) {
      if ([lat1, lng1, lat2, lng2].some(v => typeof v !== 'number')) return null;
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
    function requestUserLocation() {
      if (!navigator.geolocation) { showToast(t('geo_not_supported'), 'var(--err)'); return; }
      GEO_BUSY = true;
      renderHome();
      navigator.geolocation.getCurrentPosition(function (pos) {
        USER_GEO = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        GEO_BUSY = false;
        showToast(t('position_detected'));
        if (STATE.screen === 'app' && STATE.tab === 'home' && !STATE.selPrest) renderHome();
      }, function (err) {
        GEO_BUSY = false;
        showToast(t('geo_error'), 'var(--err)');
        renderHome();
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    }
    function setPrestGeoFromDevice() {
      if (!STATE.user || STATE.user.role !== 'prestataire') { return; }
      if (!navigator.geolocation) { showToast(t('geo_not_supported'), 'var(--err)'); return; }
      navigator.geolocation.getCurrentPosition(function (pos) {
        const payload = { lat: pos.coords.latitude, lng: pos.coords.longitude, online: true };
        db.collection('users').doc(STATE.user.uid).set(payload, { merge: true }).then(function () {
          Object.assign(STATE.user, payload);
          showToast(t('position_updated'));
          renderProfile();
        }).catch(function (e) {
          const msg = (e && e.message || '');
          if (msg.includes('photoBase64') || msg.includes('longer than')) {
            showToast(t('image_too_heavy'), 'var(--err)');
          } else {
            showToast('Erreur: ' + e.message, 'var(--err)');
          }
        });
      }, function () {
        showToast(t('geo_error'), 'var(--err)');
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    }

    function goLogin() { STATE.screen = 'login'; render(); }

    function showToast(msg, color = '#22C55E') {
      const t = $('toast');
      t.textContent = msg; t.style.background = color; t.style.display = 'block';
      setTimeout(() => t.style.display = 'none', 2800);
    }

    function setNav(show, active) {
      const nav = $('bottom-nav');
      nav.className = show ? 'show' : '';
      const isPrest = STATE.user && STATE.user.role === 'prestataire';
      const msgUnread = CONVS.reduce(function (a, c) { return a + (c.nonLus || 0); }, 0);
      const cmdPending = CMDS.filter(function (c) { return c.statut === 'en_attente'; }).length;
      const notifUnread = NOTIFICATIONS.length;
      const msgBadge = msgUnread > 0 ? `<div class="nav-badge">${msgUnread}</div>` : '';
      const cmdBadge = cmdPending > 0 ? `<div class="nav-badge">${cmdPending}</div>` : '';
      const notifDot = notifUnread > 0 ? `<div class="notif-dot"></div>` : '';
      if (show) {
        if (isPrest) {
          nav.innerHTML = `
        <button class="nav-btn${active === 'home' ? ' active' : ''}" id="nav-home" onclick="goTab('home')" style="position:relative"><span class="nav-icon">🔧</span><span class="nav-lbl">Gestion</span>${cmdBadge}</button>
        <button class="nav-btn${active === 'msgs' ? ' active' : ''}" id="nav-msgs" onclick="goTab('msgs')" style="position:relative"><span class="nav-icon">💬</span><span class="nav-lbl">Messages</span>${msgBadge}</button>
        <button class="nav-btn${active === 'cmds' ? ' active' : ''}" id="nav-cmds" onclick="goTab('cmds')"><span class="nav-icon">📦</span><span class="nav-lbl">Commandes</span></button>
        <button class="nav-btn${active === 'profile' ? ' active' : ''}" id="nav-profile" onclick="goTab('profile')" style="position:relative"><span class="nav-icon">👤</span><span class="nav-lbl">Profil</span>${notifDot}</button>`;
        } else {
          nav.innerHTML = `
        <button class="nav-btn${active === 'home' ? ' active' : ''}" id="nav-home" onclick="goTab('home')"><span class="nav-icon">🏠</span><span class="nav-lbl">Accueil</span></button>
        <button class="nav-btn${active === 'msgs' ? ' active' : ''}" id="nav-msgs" onclick="goTab('msgs')" style="position:relative"><span class="nav-icon">💬</span><span class="nav-lbl">Messages</span>${msgBadge}</button>
        <button class="nav-btn${active === 'cmds' ? ' active' : ''}" id="nav-cmds" onclick="goTab('cmds')" style="position:relative"><span class="nav-icon">📦</span><span class="nav-lbl">Commandes</span>${cmdBadge}</button>
        <button class="nav-btn${active === 'profile' ? ' active' : ''}" id="nav-profile" onclick="goTab('profile')" style="position:relative"><span class="nav-icon">👤</span><span class="nav-lbl">Profil</span>${notifDot}</button>`;
        }
      }
    }

    function render() {
      const sc = STATE.screen;
      if (sc === 'splash') renderSplash();
      else if (sc === 'welcome') renderWelcome();
      else if (sc === 'login') renderLogin();
      else if (sc === 'register') renderRegisterScreen(STATE._registerRole || 'visiteur');
      else if (sc === 'app') renderApp();
      var bf = document.getElementById('boot-fallback');
      if (bf) bf.remove();
      setTimeout(function () { try { translateUI(document.body); } catch (e) { } }, 0);
    }

    // ══════════════════════════════════════════════
    //  SPLASH
    // ══════════════════════════════════════════════
    function getSlides() {
      return [
        { emoji: "🔗", title: APP_LANG === 'en' ? 'Welcome to KoneKt' : 'Bienvenue sur KoneKt', sub: APP_LANG === 'en' ? 'The platform connecting providers and clients in Cameroon' : 'La plateforme qui connecte prestataires et clients au Cameroun' },
        { emoji: "🔧", title: APP_LANG === 'en' ? 'Find any service' : 'Trouvez n\'importe quel service', sub: APP_LANG === 'en' ? 'Plumber, hairdresser, farmer… all providers in one tap' : 'Plombier, coiffeur, agriculteur… tous les prestataires en un clic' },
        { emoji: "⭐", title: APP_LANG === 'en' ? 'Rate & trust' : 'Évaluez & faites confiance', sub: APP_LANG === 'en' ? 'Ratings, reviews and identity verification for reliable and skilled providers' : 'Notes, avis et vérification d\'identité pour des prestataires fiables et compétents' },
      ];
    }
    let splashStep = 0;

    function renderSplash() {
      setNav(false);
      const sl = getSlides()[splashStep];
      const dots = getSlides().map((_, i) => `<div style="width:${i === splashStep ? 28 : 7}px;height:7px;border-radius:4px;background:${i === splashStep ? 'var(--accent)' : 'var(--border2)'};transition:all .4s cubic-bezier(.22,1,.36,1)"></div>`).join('');
      s(`<div class="wax-bg" style="min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:48px 28px 36px;overflow:hidden;position:relative;">
    <!-- Wax décoration -->
    <div style="position:absolute;top:-40px;right:-40px;width:180px;height:180px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--gold));opacity:.08;pointer-events:none"></div>
    <div style="position:absolute;bottom:-60px;left:-60px;width:220px;height:220px;border-radius:50%;background:linear-gradient(135deg,var(--teal),var(--accent));opacity:.06;pointer-events:none"></div>

    <!-- Logo -->
    <div style="display:flex;align-items:center;gap:10px;animation:fadeUp .5s ease">
      <svg width="38" height="38" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lga" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#1A8A4A"/><stop offset="100%" stop-color="#5BB8F5"/></linearGradient></defs><circle cx="50" cy="50" r="46" fill="#071428" stroke="url(#lga)" stroke-width="3.5"/><line x1="18" y1="22" x2="18" y2="78" stroke="#1A8A4A" stroke-width="7" stroke-linecap="round"/><line x1="18" y1="50" x2="44" y2="22" stroke="#1A8A4A" stroke-width="7" stroke-linecap="round"/><line x1="18" y1="50" x2="44" y2="78" stroke="#1A8A4A" stroke-width="7" stroke-linecap="round"/><line x1="82" y1="22" x2="82" y2="78" stroke="#5BB8F5" stroke-width="7" stroke-linecap="round"/><line x1="82" y1="50" x2="56" y2="22" stroke="#5BB8F5" stroke-width="7" stroke-linecap="round"/><line x1="82" y1="50" x2="56" y2="78" stroke="#5BB8F5" stroke-width="7" stroke-linecap="round"/><path d="M 32 42 A 18 18 0 0 1 68 42" fill="none" stroke="#D4A017" stroke-width="2.5" stroke-linecap="round"/><polyline points="62,34 68,42 58,44" fill="none" stroke="#D4A017" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M 68 58 A 18 18 0 0 1 32 58" fill="none" stroke="#D4A017" stroke-width="2.5" stroke-linecap="round"/><polyline points="38,66 32,58 42,56" fill="none" stroke="#D4A017" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="50" r="4" fill="#D4A017"/></svg>
      <span style="font-size:22px;font-weight:800;color:var(--text);letter-spacing:-1px"><span style="color:#1A8A4A">K</span>one<span style="color:#5BB8F5">K</span>t</span>
    </div>

    <!-- Illustration centrale -->
    <div style="text-align:center;animation:fadeUp .5s ease .08s both;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 0">
      <div style="width:160px;height:160px;border-radius:40px;background:var(--sand);display:flex;align-items:center;justify-content:center;font-size:80px;margin-bottom:32px;box-shadow:0 20px 60px rgba(91,184,245,.15);animation:float 3s ease-in-out infinite">${sl.emoji}</div>
      <h1 style="font-size:28px;font-weight:800;color:var(--text);line-height:1.2;margin-bottom:14px;letter-spacing:-.5px">${sl.title}</h1>
      <p style="font-size:15px;color:var(--muted);line-height:1.7;max-width:280px">${sl.sub}</p>
    </div>

    <!-- Dots + Boutons -->
    <div style="width:100%;animation:fadeUp .5s ease .15s both">
      <div style="display:flex;gap:6px;justify-content:center;margin-bottom:28px">${dots}</div>
      <div style="display:flex;gap:12px;align-items:center;justify-content:center">
        ${splashStep < getSlides().length - 1
          ? `<button class="btn-ghost" onclick="skipSplash()" style="color:var(--muted)">${t('skip')}</button>
             <button class="btn btn-primary" onclick="nextSlide()" style="width:auto;padding:14px 32px;border-radius:50px">${t('next')}</button>`
          : `<button class="btn btn-primary" onclick="skipSplash()" style="border-radius:50px;font-size:16px">${t('start')}</button>`}
      </div>
    </div>
  </div>`);
    }

    function nextSlide() { splashStep = Math.min(splashStep + 1, getSlides().length - 1); renderSplash(); }
    function skipSplash() { STATE.screen = 'welcome'; render(); }

    // ══════════════════════════════════════════════
    //  WELCOME
    // ══════════════════════════════════════════════
    function renderWelcome() {
      setNav(false);
      s(`<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%;padding:36px 24px;position:relative;overflow:hidden;background:var(--bg)">
    <div style="position:absolute;top:-50px;right:-50px;width:200px;height:200px;border-radius:50%;background:linear-gradient(135deg,#1A8A4A,#2952CC);opacity:.06;pointer-events:none"></div>
    <div style="position:absolute;bottom:-80px;left:-40px;width:240px;height:240px;border-radius:50%;background:var(--gold);opacity:.07;pointer-events:none"></div>
    <div style="width:100%;max-width:400px;animation:fadeUp .5s ease">
      ${langSwitchHTML()}
      <div style="text-align:center;margin-bottom:44px">
        <div id="logo-tap" onclick="handleLogoTap()" style="display:inline-flex;align-items:center;gap:12px;background:var(--sand);padding:12px 20px;border-radius:20px;box-shadow:var(--shadow);user-select:none;cursor:default">
          <svg width="44" height="44" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lgb" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#1A8A4A"/><stop offset="100%" stop-color="#5BB8F5"/></linearGradient></defs><circle cx="50" cy="50" r="46" fill="#071428" stroke="url(#lgb)" stroke-width="3.5"/><line x1="18" y1="22" x2="18" y2="78" stroke="#1A8A4A" stroke-width="7" stroke-linecap="round"/><line x1="18" y1="50" x2="44" y2="22" stroke="#1A8A4A" stroke-width="7" stroke-linecap="round"/><line x1="18" y1="50" x2="44" y2="78" stroke="#1A8A4A" stroke-width="7" stroke-linecap="round"/><line x1="82" y1="22" x2="82" y2="78" stroke="#5BB8F5" stroke-width="7" stroke-linecap="round"/><line x1="82" y1="50" x2="56" y2="22" stroke="#5BB8F5" stroke-width="7" stroke-linecap="round"/><line x1="82" y1="50" x2="56" y2="78" stroke="#5BB8F5" stroke-width="7" stroke-linecap="round"/><path d="M 32 42 A 18 18 0 0 1 68 42" fill="none" stroke="#D4A017" stroke-width="2.5" stroke-linecap="round"/><polyline points="62,34 68,42 58,44" fill="none" stroke="#D4A017" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M 68 58 A 18 18 0 0 1 32 58" fill="none" stroke="#D4A017" stroke-width="2.5" stroke-linecap="round"/><polyline points="38,66 32,58 42,56" fill="none" stroke="#D4A017" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="50" r="4" fill="#D4A017"/></svg>
          <div style="text-align:left">
            <div style="font-size:22px;font-weight:800;letter-spacing:-1px;color:var(--text)"><span style="color:#1A8A4A">K</span>one<span style="color:#5BB8F5">K</span>t</div>
            <div style="font-size:11px;color:var(--muted);font-weight:600">${t('cameroon_label')}</div>
          </div>
        </div>
      </div>
      <div style="font-size:11px;color:var(--muted);font-weight:700;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:14px;text-align:center">${t('choose_role')}</div>
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:32px">
        <div onclick="goRegister('visiteur')" style="background:#0F2040;border:1.5px solid #1A3A5A;border-radius:20px;padding:16px 18px;display:flex;align-items:center;gap:14px;cursor:pointer;transition:all .2s;box-shadow:var(--shadow)">
          <div style="width:48px;height:48px;border-radius:15px;background:rgba(26,138,122,.1);display:flex;align-items:center;justify-content:center;font-size:24px">👤</div>
          <div style="flex:1"><div style="font-weight:800;font-size:15px;color:var(--text)">${t('visitor')}</div><div style="font-size:12px;color:var(--muted);margin-top:2px">${t('visitor_sub')}</div></div>
          <div style="width:30px;height:30px;border-radius:50%;background:var(--sand);display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:16px">›</div>
        </div>
        <div onclick="goRegister('prestataire')" style="background:linear-gradient(135deg,#1A8A4A,#2952CC);border-radius:20px;padding:16px 18px;display:flex;align-items:center;gap:14px;cursor:pointer;transition:all .2s;box-shadow:0 8px 24px rgba(91,184,245,.3)">
          <div style="width:48px;height:48px;border-radius:15px;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font-size:24px">🔧</div>
          <div style="flex:1"><div style="font-weight:800;font-size:15px;color:#fff">${t('provider')}</div><div style="font-size:12px;color:rgba(255,255,255,.7);margin-top:2px">${t('provider_sub')}</div></div>
          <div style="width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px">›</div>
        </div>
      </div>
    </div>
  </div>`);
    }

    function handleLogoTap() {
      logoTaps++;
      clearTimeout(logoTimer);
      if (logoTaps >= 5) { logoTaps = 0; showAdminPin(); return; }
      logoTimer = setTimeout(() => logoTaps = 0, 1500);
    }

    async function goRegister(role) {
      // Pour visiteur et prestataire → afficher formulaire inscription
      if (role === 'visiteur' || role === 'prestataire') {
        renderRegisterScreen(role);
        return;
      }
      // Admin → connexion directe après PIN
      const cu = auth.currentUser;
      if (!STATE.user || !STATE.user.uid) {
        STATE.user = { role: 'admin', nom: 'Administrateur', uid: cu ? cu.uid : null, email: cu ? cu.email : null };
      } else {
        STATE.user.role = 'admin'; // force le rôle admin quel que soit l'utilisateur connecté
      }
      STATE._adminMode = true;
      STATE.screen = 'app';
      STATE.tab = 'admin';
      adminTab = 'home';
      render();
    }

    function renderRegisterScreen(role) {
      STATE.screen = 'register';
      STATE._registerRole = role;
      setNav(false);
      const isPrest = role === 'prestataire';
      s(`<div style="min-height:100%;background:var(--bg);padding:32px 24px;position:relative;overflow:hidden">
    <div style="position:absolute;top:-40px;right:-40px;width:160px;height:160px;border-radius:50%;background:linear-gradient(135deg,#1A8A4A,#2952CC);opacity:.05;pointer-events:none"></div>
    <div style="width:100%;max-width:400px;margin:0 auto;animation:fadeUp .5s cubic-bezier(.22,1,.36,1)" id="register-screen">
      ${langSwitchHTML()}
      <button onclick="STATE.screen='welcome';render()" style="background:var(--sand);border:none;border-radius:12px;color:var(--text2);font-size:18px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;margin-bottom:28px;font-weight:700">←</button>
      <div style="margin-bottom:28px">
        <div style="display:inline-flex;align-items:center;gap:6px;background:${isPrest ? 'rgba(91,184,245,.1)' : 'rgba(26,138,122,.1)'};color:${isPrest ? 'var(--accent)' : 'var(--teal)'};padding:5px 12px;border-radius:50px;font-size:12px;font-weight:700;margin-bottom:12px">
          ${isPrest ? t('provider_chip') : t('visitor_chip')}
        </div>
        <h2 style="font-size:26px;font-weight:800;color:var(--text);letter-spacing:-.5px;margin-bottom:6px">${t('register_title')}</h2>
        <p style="color:var(--muted);font-size:14px">${t('community')}</p>
      </div>

      <div class="input-wrap"><label>${t('full_name')}</label><div class="input-field"><input type="text" id="r-nom" placeholder="Votre nom complet"/></div></div>
      <div class="input-wrap"><label>${t('email')}</label><div class="input-field"><input type="email" id="r-email" placeholder="ton@email.com"/></div></div>
      <div class="input-wrap"><label>${t('password')}</label><div class="input-field" style="display:flex;align-items:center"><input type="password" id="r-pass" placeholder="Minimum 6 caractères" style="flex:1"/><button type="button" onclick="togglePass('r-pass',this)" style="background:none;border:none;cursor:pointer;font-size:18px;padding:0 8px;color:var(--muted)">👁️</button></div></div>

      ${isPrest ? `
      <div class="input-wrap"><label>${t('profession')}</label><div class="input-field"><input type="text" id="r-metier" placeholder="Ex: Électricien, Coiffeur..."/></div></div>
      <div class="input-wrap"><label>${t('city')}</label><div class="input-field"><input type="text" id="r-ville" placeholder="Douala, Yaoundé..."/></div></div>
      <div class="input-wrap"><label>${t('phone')}</label><div class="input-field"><input type="tel" id="r-tel" placeholder="+237 6XX XXX XXX"/></div></div>

      <div style="background:var(--sand);border-radius:20px;padding:18px;margin-bottom:16px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
          <div style="width:38px;height:38px;border-radius:12px;background:rgba(91,184,245,.15);display:flex;align-items:center;justify-content:center;font-size:20px">🛡️</div>
          <div style="flex:1">
            <div style="font-weight:800;font-size:14px;color:var(--text)">Vérification d'identité</div>
            <div style="font-size:11px;color:var(--muted)">Requise pour créer votre profil</div>
          </div>
          <div style="background:rgba(212,160,23,.15);color:var(--gold);font-size:10px;font-weight:800;padding:3px 8px;border-radius:20px">BADGE ✓</div>
        </div>

        <div style="background:rgba(91,184,245,.08);border:1px solid rgba(91,184,245,.25);border-radius:12px;padding:10px 12px;margin-bottom:14px;font-size:12px;color:var(--text2);line-height:1.6">
          📸 Pour obtenir le badge ✓ Vérifié, soumettez votre pièce ET un selfie. L'admin comparera les deux photos.
        </div>

        <div style="display:flex;align-items:center;gap:6px;margin-bottom:16px">
          <div id="step1-ind" style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:var(--muted)">
            <span style="width:22px;height:22px;border-radius:50%;background:var(--border);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;flex-shrink:0">1</span>Pièce
          </div>
          <div style="flex:1;height:1.5px;background:var(--border)"></div>
          <div id="step2-ind" style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:var(--muted)">
            <span style="width:22px;height:22px;border-radius:50%;background:var(--border);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;flex-shrink:0">2</span>Selfie
          </div>
          <div style="flex:1;height:1.5px;background:var(--border)"></div>
          <div id="step3-ind" style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:var(--muted)">
            <span style="width:22px;height:22px;border-radius:50%;background:var(--border);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;flex-shrink:0">✓</span>Envoyé
          </div>
        </div>

        <div style="margin-bottom:12px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
            <div style="font-weight:700;font-size:13px;color:var(--text)">1️⃣ Photo de votre pièce d'identité</div>
            <div style="background:rgba(239,68,68,.15);color:var(--err);font-size:10px;font-weight:800;padding:2px 7px;border-radius:20px;flex-shrink:0">Obligatoire</div>
          </div>
          <div id="photo-zone" style="border:2px dashed var(--border2);border-radius:14px;padding:16px;text-align:center;cursor:pointer;transition:all .2s;background:var(--card)"
            onclick="document.getElementById('r-photo').click()"
            onmouseenter="this.style.borderColor='var(--accent)'"
            onmouseleave="this.style.borderColor=window._idPhotoBase64?'var(--ok)':'var(--border2)'">
            <input type="file" id="r-photo" accept="image/*" capture="environment" style="display:none"
              onchange="previewPhotoReg(this,'photo-preview','photo-zone','step1-ind')"/>
            <div id="photo-preview" style="font-size:36px;margin-bottom:6px">📷</div>
            <div style="font-size:11px;color:var(--muted)">CNI, Passeport ou Permis</div>
          </div>
        </div>

        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
            <div style="font-weight:700;font-size:13px;color:var(--text)">2️⃣ Selfie pour confirmer votre identité</div>
            <div style="background:rgba(91,184,245,.15);color:var(--accent);font-size:10px;font-weight:800;padding:2px 7px;border-radius:20px;flex-shrink:0">Pour vérif</div>
          </div>
          <div id="selfie-zone" style="border:2px dashed var(--border2);border-radius:14px;padding:16px;text-align:center;cursor:pointer;transition:all .2s;background:var(--card)"
            onclick="document.getElementById('r-selfie').click()"
            onmouseenter="this.style.borderColor='var(--accent)'"
            onmouseleave="this.style.borderColor=window._selfieBase64?'var(--ok)':'var(--border2)'">
            <input type="file" id="r-selfie" accept="image/*" capture="user" style="display:none"
              onchange="previewPhotoReg(this,'selfie-preview','selfie-zone','step2-ind')"/>
            <div id="selfie-preview" style="font-size:36px;margin-bottom:6px">🤳</div>
            <div style="font-size:11px;color:var(--muted)">Caméra frontale — visage visible</div>
          </div>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:8px;text-align:center">🔒 Photos transmises uniquement à l'équipe KoneKt</div>
      </div>`: ``}

      <div style="display:flex;align-items:flex-start;gap:10px;margin:16px 2px 4px;font-size:12px;color:var(--muted);line-height:1.5">
        <input type="checkbox" id="privacy-consent" style="margin-top:3px;accent-color:var(--accent);width:16px;height:16px;flex-shrink:0">
        <label for="privacy-consent">
          ${APP_LANG === 'en'
            ? `I have read and agree to the <a href="privacy.html" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700">Privacy Policy</a>.`
            : `J'ai lu et j'accepte la <a href="privacy.html" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700">Politique de confidentialité</a>.`}
        </label>
      </div>      <button class="btn btn-primary" id="register-btn" onclick="submitRegister('${role}')" style="margin-top:8px;border-radius:16px;font-size:15px;padding:16px">
        ${isPrest ? t('create_provider_btn') : t('create_account_btn')}
      </button>
      <p style="text-align:center;color:var(--muted);font-size:13px;margin-top:20px">${t('already_account')} <button class="btn-ghost" id="go-login-btn">${t('sign_in_arrow')}</button></p>
    </div>
  </div>`);
    }

    function setVerifMode(mode) {
      // Update button styles
      const modes = ['numero', 'photo', 'non'];
      modes.forEach(m => {
        const btn = document.getElementById('vbtn-' + m);
        if (!btn) return;
        if (m === mode) {
          btn.style.borderColor = 'var(--accent)';
          btn.style.background = 'rgba(91,184,245,.08)';
          btn.style.color = 'var(--accent)';
        } else {
          btn.style.borderColor = 'var(--border)';
          btn.style.background = 'transparent';
          btn.style.color = 'var(--muted)';
        }
      });
      const zone = document.getElementById('verif-zone');
      if (!zone) return;
      if (mode === 'numero') {
        zone.innerHTML = `
      <div class="input-wrap" style="margin-bottom:0">
        <label>Numéro CNI / Passeport</label>
        <div class="input-field"><input type="text" id="r-cni" placeholder="Ex: 1234567890123" style="letter-spacing:1px"/></div>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:6px">🔒 Chiffré et sécurisé — jamais partagé</div>`;
      } else if (mode === 'photo') {
        zone.innerHTML = `
      <div style="font-weight:700;font-size:13px;color:var(--text);margin-bottom:8px">1️⃣ Photo de votre pièce d'identité</div>
      <div style="border:2px dashed var(--border2);border-radius:14px;padding:16px;text-align:center;cursor:pointer;transition:all .2s;background:var(--card)" onclick="document.getElementById('r-photo').click()"
        onmouseenter="this.style.borderColor='var(--accent)'"
        onmouseleave="this.style.borderColor='var(--border2)'">
        <input type="file" id="r-photo" accept="image/*" capture="environment" style="display:none" onchange="previewPhoto(this,'photo-preview')"/>
        <div id="photo-preview" style="font-size:36px;margin-bottom:6px">📷</div>
        <div style="font-size:11px;color:var(--muted)">CNI, Passeport ou Permis</div>
      </div>
      <div style="font-weight:700;font-size:13px;color:var(--text);margin:12px 0 8px">2️⃣ Selfie pour confirmer votre identité</div>
      <div style="border:2px dashed var(--border2);border-radius:14px;padding:16px;text-align:center;cursor:pointer;transition:all .2s;background:var(--card)" onclick="document.getElementById('r-selfie').click()"
        onmouseenter="this.style.borderColor='var(--accent)'"
        onmouseleave="this.style.borderColor='var(--border2)'">
        <input type="file" id="r-selfie" accept="image/*" capture="user" style="display:none" onchange="previewPhoto(this,'selfie-preview')"/>
        <div id="selfie-preview" style="font-size:36px;margin-bottom:6px">🤳</div>
        <div style="font-size:11px;color:var(--muted)">Caméra frontale — visage visible</div>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px;text-align:center">🔒 Photos transmises uniquement à l'équipe KoneKt</div>`;
      } else {
        zone.innerHTML = `
      <div style="background:rgba(212,160,23,.1);border-radius:12px;padding:12px;display:flex;gap:10px;align-items:center">
        <span style="font-size:20px">⏰</span>
        <div style="font-size:12px;color:var(--text2)">Tu pourras vérifier ton profil plus tard depuis tes <strong>Paramètres</strong>.</div>
      </div>`;
      }
    }

    async function previewPhoto(input, previewId) {
      if (input.files && input.files[0]) {
        const prev = document.getElementById(previewId || 'photo-preview');
        if (prev) prev.innerHTML = `<div style="color:var(--muted);font-size:12px;padding:4px">⏳ Compression...</div>`;
        try {
          let compressed = await compressImageFile(input.files[0], { maxWidth: 800, maxHeight: 800, targetBytes: 300000, minQuality: 0.3 });
          // Second passage si encore > 400KB
          if (compressed.length > 400000) {
            const canvas = document.createElement('canvas');
            const imgEl = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = compressed; });
            const scale = Math.min(1, Math.sqrt(300000 / compressed.length));
            canvas.width = Math.round(imgEl.width * scale);
            canvas.height = Math.round(imgEl.height * scale);
            canvas.getContext('2d').drawImage(imgEl, 0, 0, canvas.width, canvas.height);
            let q = 0.5;
            let out = canvas.toDataURL('image/jpeg', q);
            while (out.length > 400000 && q > 0.2) { q -= 0.07; out = canvas.toDataURL('image/jpeg', q); }
            compressed = out;
          }
          if (prev) prev.innerHTML = `<img src="${compressed}" style="width:80px;height:80px;object-fit:cover;border-radius:10px;margin-bottom:4px"/>`;
          if (previewId === 'photo-preview') window._idPhotoBase64 = compressed;
          if (previewId === 'selfie-preview') window._selfieBase64 = compressed;
        } catch (err) {
          showToast('Image impossible à traiter', 'var(--err)');
          if (prev) prev.innerHTML = '';
          console.error(err);
        }
      }
    }

    async function previewPhotoReg(input, previewId, zoneId, stepId) {
      await previewPhoto(input, previewId);
      const zone = document.getElementById(zoneId);
      const step = document.getElementById(stepId);
      if (zone) zone.style.borderColor = 'var(--ok)';
      if (step) {
        step.style.color = 'var(--ok)';
        const circle = step.querySelector('span');
        if (circle) { circle.style.background = 'var(--ok)'; circle.style.color = '#fff'; circle.textContent = '✓'; }
      }
      if (window._idPhotoBase64 && window._selfieBase64) {
        const s3 = document.getElementById('step3-ind');
        if (s3) {
          s3.style.color = 'var(--ok)';
          const c3 = s3.querySelector('span');
          if (c3) { c3.style.background = 'var(--ok)'; c3.style.color = '#fff'; }
        }
      }
    }

    async function submitRegister(role) {
      const nom = $('r-nom').value.trim();
      const email = $('r-email').value.trim().toLowerCase();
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
      if (!nom || !email || !pass) { showToast('Remplis tous les champs obligatoires.', 'var(--err)'); return; }
      if (pass.length < 6) { showToast('Le mot de passe doit faire au moins 6 caractères.', 'var(--err)'); return; }
      const btn = $('register-btn');
      if (btn) { btn.textContent = 'Création en cours...'; btn.disabled = true; }
      try {
        const metier = ($('r-metier') || {}).value || '';
        const ville = ($('r-ville') || {}).value || '';
        const tel = ($('r-tel') || {}).value || '';

        let verifStatut = 'non_soumis';
        let cni = '';
        if (role === 'prestataire') {
          if (!window._idPhotoBase64) {
            const photoZone = document.getElementById('photo-zone');
            if (photoZone) photoZone.style.borderColor = 'var(--err)';
            showToast('La photo de votre pièce d\'identité est obligatoire pour vous inscrire comme prestataire', 'var(--err)');
            if (btn) { btn.textContent = 'Créer mon profil prestataire'; btn.disabled = false; }
            return;
          }
          if (window._idPhotoBase64 && window._selfieBase64) {
            verifStatut = 'en_attente';
          } else {
            verifStatut = 'incomplet';
          }
          if (window._idPhotoBase64) sessionStorage.setItem('verif_photo_' + email, window._idPhotoBase64);
          if (window._selfieBase64) sessionStorage.setItem('verif_selfie_' + email, window._selfieBase64);
        }

        const result = await window.FB.fbRegister(email, pass, role, nom, {
          metier, ville, tel, cni, verifStatut,
          idPhotoBase64: window._idPhotoBase64 || '',
          selfieBase64: window._selfieBase64 || ''
        });
        window._idPhotoBase64 = null;
        window._selfieBase64 = null;

        await sendVerificationEmailIfNeeded();
        const user = await window.FB.fbLogin(email, pass);
        STATE.user = user;
        try { await db.collection('users').doc(user.uid).set({ online: true }, { merge: true }); } catch (e) { }
        STATE.screen = 'app';
        STATE.tab = role === 'prestataire' ? 'profile' : 'home';
        startRealtime();
        if (user.roles && user.roles.length > 1) {
          showRoleChooser(user.roles);
        }
        if (!user.emailVerified) {
          showToast('📧 Vérifie ton email pour confirmer ton inscription');
        } else if (result.addedRole) {
          showToast('✅ Deuxième profil ajouté à cet email');
        } else if (verifStatut === 'en_attente') {
          showToast('✅ Compte créé ! Demande de vérification envoyée 🛡️');
        } else if (verifStatut === 'incomplet') {
          showToast('✅ Compte créé. Ajoutez un selfie depuis votre profil pour finaliser la vérification.');
        } else {
          showToast(`✅ Bienvenue ${nom} !`);
        }
        render();
      } catch (e) {
        let msg = 'Erreur lors de la création du compte.';
        if (e.code === 'auth/email-already-in-use') msg = 'Cet email est déjà utilisé.';
        if (e.code === 'profile/already-exists') msg = 'Ce profil existe déjà pour cet email.';
        if (e.code === 'auth/invalid-email') msg = 'Email invalide.';
        if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') msg = 'Cet email existe déjà. Utilise le même mot de passe pour lui ajouter un second profil.';
        if (e.code === 'auth/weak-password') msg = 'Mot de passe trop faible.';
        showToast(msg, 'var(--err)');
        if (btn) { btn.textContent = role === 'prestataire' ? 'Créer mon profil prestataire' : 'Créer mon compte'; btn.disabled = false; }
      }
    }

    // ══════════════════════════════════════════════
    //  ADMIN PIN
    // ══════════════════════════════════════════════
    let pinVal = '', pinError = false;

    function showAdminPin() {
      pinVal = ''; pinError = false;
      document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay" id="pin-modal" style="align-items:center;padding:24px">
      <div style="background:var(--bg);border:1.5px solid var(--border);border-radius:24px;padding:32px 28px;width:100%;max-width:320px;text-align:center;animation:fadeUp .3s ease" id="pin-box">
        <div style="font-size:40px;margin-bottom:12px">🛡️</div>
        <h2 style="font-size:19px;font-weight:800;margin-bottom:6px">Accès Administrateur</h2>
        <p style="color:var(--muted);font-size:13px;margin-bottom:28px">Entrez le code PIN administrateur</p>
        <div id="pin-dots" style="display:flex;justify-content:center;gap:16px;margin-bottom:28px"></div>
        <div id="pin-error" style="color:var(--err);font-size:12px;font-weight:700;margin-bottom:12px;display:none">Code incorrect. Réessayez.</div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:11px;margin-bottom:14px">
          ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
        k === '' ? `<div></div>` :
          `<button onclick="pinKey('${k}')" style="height:58px;border-radius:13px;background:var(--card);border:1.5px solid var(--border);color:${k === '⌫' ? 'var(--err)' : 'var(--text)'};font-size:${k === '⌫' ? '20' : '22'}px;font-weight:700">${k}</button>`
      ).join('')}
        </div>
        <button class="btn-ghost" onclick="closePin()">Annuler</button>
      </div>
    </div>`);
      renderPinDots();
    }

    function renderPinDots() {
      const d = $('pin-dots');
      if (!d) return;
      d.innerHTML = [0, 1, 2, 3].map(i => `
    <div style="width:18px;height:18px;border-radius:50%;background:${i < pinVal.length ? (pinError ? 'var(--err)' : 'var(--gold)') : 'var(--border)'};border:2px solid ${i < pinVal.length ? (pinError ? 'var(--err)' : 'var(--gold)') : 'var(--border)'};transition:all .2s;transform:${i < pinVal.length ? 'scale(1.15)' : 'scale(1)'}"></div>
  `).join('');
    }

    function pinKey(k) {
      if (k === '⌫') { pinVal = pinVal.slice(0, -1); pinError = false; $('pin-error').style.display = 'none'; renderPinDots(); return; }
      if (pinVal.length >= 4) return;
      pinVal += k;
      renderPinDots();
      if (pinVal.length === 4) {
        if (pinVal === ADMIN_PIN) {
          setTimeout(() => { closePin(); goRegister('admin'); }, 300);
        } else {
          pinError = true; renderPinDots();
          $('pin-error').style.display = 'block';
          const box = $('pin-box'); box.style.animation = 'shakeX .6s ease';
          setTimeout(() => { pinVal = ''; pinError = false; renderPinDots(); $('pin-error').style.display = 'none'; box.style.animation = ''; }, 700);
        }
      }
    }

    function closePin() { const m = $('pin-modal'); if (m) m.remove(); }

    // ══════════════════════════════════════════════
    //  LOGIN
    // ══════════════════════════════════════════════
    function renderCompleteProfile() {
      setNav(false);
      const isRejete = STATE.user && STATE.user.verifStatut === 'rejete';
      const rejeteHtml = isRejete ? `<div style="background:rgba(224,85,85,.12);border:1.5px solid rgba(224,85,85,.4);border-radius:14px;padding:14px 16px;margin-bottom:16px;display:flex;gap:10px;align-items:flex-start">
    <span style="font-size:22px">❌</span>
    <div><div style="font-weight:800;color:var(--err);font-size:14px">Dossier refusé</div><div style="font-size:12px;color:var(--text2);margin-top:4px;line-height:1.5">Ton dossier a été refusé par l'administrateur. Soumet à nouveau une pièce d'identité valide pour accéder à l'application.</div></div>
  </div>` : '';
      s(`<div style="min-height:100%;background:var(--bg);padding:28px 20px;display:flex;flex-direction:column">
    <div style="text-align:center;margin-bottom:24px">
      <div style="font-size:36px;margin-bottom:8px">🪪</div>
      <div style="font-size:20px;font-weight:800">Complète ton profil</div>
      <div style="font-size:13px;color:var(--muted);margin-top:6px;line-height:1.5">Pour accéder à KoneKt, tu dois soumettre ta pièce d'identité. C'est obligatoire pour les prestataires.</div>
    </div>
    ${rejeteHtml}
    <div style="background:var(--card);border:1.5px solid var(--border);border-radius:18px;padding:16px;margin-bottom:14px">
      <div style="font-weight:700;margin-bottom:10px">📄 Pièce d'identité <span style="color:var(--err);font-size:11px;font-weight:800">Obligatoire</span></div>
      <label style="display:flex;align-items:center;gap:10px;cursor:pointer;background:var(--sand);border-radius:12px;padding:12px">
        <span style="font-size:22px">📷</span>
        <span id="cp-photo-lbl" style="font-size:13px;color:var(--muted)">Choisir une photo</span>
        <input type="file" accept="image/*" style="display:none" onchange="cpPhotoChange(this)">
      </label>
      <div id="cp-photo-preview" style="margin-top:8px;display:none"><img id="cp-photo-img" style="width:100%;max-height:160px;object-fit:cover;border-radius:10px"></div>
    </div>
    <div style="background:var(--card);border:1.5px solid var(--border);border-radius:18px;padding:16px;margin-bottom:20px">
      <div style="font-weight:700;margin-bottom:10px">🤳 Selfie avec la pièce <span style="color:#5BB8F5;font-size:11px;font-weight:800">Recommandé</span></div>
      <label style="display:flex;align-items:center;gap:10px;cursor:pointer;background:var(--sand);border-radius:12px;padding:12px">
        <span style="font-size:22px">🤳</span>
        <span id="cp-selfie-lbl" style="font-size:13px;color:var(--muted)">Choisir un selfie</span>
        <input type="file" accept="image/*" style="display:none" onchange="cpSelfieChange(this)">
      </label>
      <div id="cp-selfie-preview" style="margin-top:8px;display:none"><img id="cp-selfie-img" style="width:100%;max-height:160px;object-fit:cover;border-radius:10px"></div>
    </div>
    <button id="cp-submit-btn" onclick="submitCompleteProfile()" style="width:100%;padding:16px;border-radius:16px;border:none;background:var(--accent);color:#fff;font-size:15px;font-weight:800;cursor:pointer">Soumettre</button>
    <button onclick="logout()" style="width:100%;padding:12px;border-radius:16px;border:none;background:transparent;color:var(--muted);font-size:13px;margin-top:8px;cursor:pointer">Se déconnecter</button>
  </div>`);

      window._cpPhoto = ''; window._cpSelfie = '';
    }

    window.cpPhotoChange = async function (input) {
      const file = input.files[0]; if (!file) return;
      const lbl = document.getElementById('cp-photo-lbl');
      const prev = document.getElementById('cp-photo-preview');
      const img = document.getElementById('cp-photo-img');
      if (lbl) lbl.textContent = '⏳ Compression...';
      try {
        let compressed = await compressImageFile(file, { maxWidth: 800, maxHeight: 800, targetBytes: 300000, minQuality: 0.3 });
        if (compressed.length > 400000) {
          const imgEl = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = compressed; });
          const canvas2 = document.createElement('canvas');
          const scale = Math.min(1, Math.sqrt(300000 / compressed.length));
          canvas2.width = Math.round(imgEl.width * scale);
          canvas2.height = Math.round(imgEl.height * scale);
          canvas2.getContext('2d').drawImage(imgEl, 0, 0, canvas2.width, canvas2.height);
          let q = 0.5;
          let out = canvas2.toDataURL('image/jpeg', q);
          while (out.length > 400000 && q > 0.2) { q -= 0.07; out = canvas2.toDataURL('image/jpeg', q); }
          compressed = out;
        }
        window._cpPhoto = compressed;
        if (lbl) lbl.textContent = file.name;
        if (img) img.src = compressed;
        if (prev) prev.style.display = 'block';
      } catch (e) {
        showToast('Impossible de traiter cette image.', 'var(--err)');
        if (lbl) lbl.textContent = 'Choisir une photo';
      }
    };

    window.cpSelfieChange = async function (input) {
      const file = input.files[0]; if (!file) return;
      const lbl = document.getElementById('cp-selfie-lbl');
      const prev = document.getElementById('cp-selfie-preview');
      const img = document.getElementById('cp-selfie-img');
      if (lbl) lbl.textContent = '⏳ Compression...';
      try {
        let compressed = await compressImageFile(file, { maxWidth: 800, maxHeight: 800, targetBytes: 300000, minQuality: 0.3 });
        if (compressed.length > 400000) {
          const imgEl = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = compressed; });
          const canvas2 = document.createElement('canvas');
          const scale = Math.min(1, Math.sqrt(300000 / compressed.length));
          canvas2.width = Math.round(imgEl.width * scale);
          canvas2.height = Math.round(imgEl.height * scale);
          canvas2.getContext('2d').drawImage(imgEl, 0, 0, canvas2.width, canvas2.height);
          let q = 0.5;
          let out = canvas2.toDataURL('image/jpeg', q);
          while (out.length > 400000 && q > 0.2) { q -= 0.07; out = canvas2.toDataURL('image/jpeg', q); }
          compressed = out;
        }
        window._cpSelfie = compressed;
        if (lbl) lbl.textContent = file.name;
        if (img) img.src = compressed;
        if (prev) prev.style.display = 'block';
      } catch (e) {
        showToast('Impossible de traiter cette image.', 'var(--err)');
        if (lbl) lbl.textContent = 'Choisir un selfie';
      }
    };

    async function submitCompleteProfile() {
      if (!window._cpPhoto) { showToast('La pièce d\'identité est obligatoire.', 'var(--err)'); return; }
      const btn = document.getElementById('cp-submit-btn');
      if (btn) { btn.textContent = 'Envoi...'; btn.disabled = true; }
      try {
        const verifStatut = window._cpSelfie ? 'en_attente' : 'incomplet';
        await db.collection('users').doc(STATE.user.uid).update({
          idPhotoBase64: window._cpPhoto,
          selfieBase64: window._cpSelfie || '',
          verifStatut
        });
        STATE.user.idPhotoBase64 = window._cpPhoto;
        STATE.user.selfieBase64 = window._cpSelfie || '';
        STATE.user.verifStatut = verifStatut;
        showToast('Dossier soumis ✓');
        STATE.screen = 'app';
        STATE.tab = 'profile';
        render();
      } catch (e) {
        showToast('Erreur: ' + e.message, 'var(--err)');
        if (btn) { btn.textContent = 'Soumettre'; btn.disabled = false; }
      }
    }

    function renderLogin() {
      setNav(false);
      s(`<div id="login-screen" style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%;padding:32px 24px;background:var(--bg);position:relative;overflow:hidden">
    <div style="position:absolute;top:-60px;right:-60px;width:200px;height:200px;border-radius:50%;background:linear-gradient(135deg,#1A8A4A,#2952CC);opacity:.05;pointer-events:none"></div>
    <div style="width:100%;max-width:400px;animation:fadeUp .5s cubic-bezier(.22,1,.36,1)">
      ${langSwitchHTML()}
      <button onclick="STATE.screen='welcome';render()" style="background:var(--sand);border:none;border-radius:12px;color:var(--text2);font-size:18px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;margin-bottom:28px;font-weight:700">←</button>
      <div style="margin-bottom:28px">
        <h2 style="font-size:26px;font-weight:800;color:var(--text);letter-spacing:-.5px;margin-bottom:6px">${t('login_title')}</h2>
        <p style="color:var(--muted);font-size:15px">${t('login_sub')}</p>
      </div>
      <div class="input-wrap"><label>${t('email')}</label><div class="input-field"><input type="email" id="l-email" placeholder="ton@email.com"/></div></div>
      <div class="input-wrap"><label>${t('password')}</label><div class="input-field" style="display:flex;align-items:center"><input type="password" id="l-pass" placeholder="••••••••" style="flex:1"/><button type="button" onclick="togglePass('l-pass',this)" style="background:none;border:none;cursor:pointer;font-size:18px;padding:0 8px;color:var(--muted)">👁️</button></div></div>
      <button class="btn btn-primary" onclick="doLogin()" style="margin-top:6px;border-radius:16px;font-size:15px;padding:16px">${t('sign_in')}</button>
      <p style="text-align:center;color:var(--muted);font-size:14px;margin-top:22px">Pas encore de compte ? <button class="btn-ghost" onclick="STATE.screen='welcome';render()">S'inscrire →</button></p>
    </div>
  </div>`);
    }

    async function doLogin() {
      const email = $('l-email').value.trim().toLowerCase();
      const pass = $('l-pass').value.trim();
      if (!email || !pass) { showToast('Remplis tous les champs.', '#EF4444'); return; }
      const btn = document.querySelector('#login-screen .btn-primary');
      if (btn) { btn.textContent = 'Connexion...'; btn.disabled = true; }
      try {
        const user = await window.FB.fbLogin(email, pass);
        if (user.banni) {
          await auth.signOut().catch(() => { });
          showToast('Votre compte a été suspendu. Contactez le support : konekt.cm@gmail.com', 'var(--err)');
          if (btn) { btn.textContent = 'Se connecter'; btn.disabled = false; }
          return;
        }
        STATE.user = user;
        try { await db.collection('users').doc(user.uid).set({ online: true }, { merge: true }); } catch (e) { }
        // Prestataire sans pièce d'identité (nouvelle procédure : idPhotoBase64 requis) ou rejeté → écran de complétion obligatoire
        if (user.role === 'prestataire' && (!user.idPhotoBase64 || user.verifStatut === 'rejete')) {
          STATE.screen = 'complete-profile';
          startRealtime();
          renderCompleteProfile();
          return;
        }
        STATE.screen = 'app';
        STATE.tab = user.role === 'admin' ? 'admin' : (user.role === 'prestataire' ? 'profile' : 'home');
        startRealtime();
        render();
        if (user.roles && user.roles.length > 1) {
          showRoleChooser(user.roles);
        }
        if (!user.emailVerified) {
          showToast('📧 Email non confirmé. Vérifie ta boîte mail.');
        }
      } catch (e) {
        let msg = 'Une erreur est survenue. Réessaie.';
        if (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential') msg = 'Aucun compte avec cet email.';
        if (e.code === 'auth/wrong-password') msg = 'Mot de passe incorrect.';
        if (e.code === 'auth/invalid-email') msg = 'Email invalide.';
        if (e.code === 'auth/too-many-requests') msg = 'Trop de tentatives. Réessaie dans quelques minutes.';
        if (e.code === 'auth/network-request-failed') msg = 'Problème de connexion internet.';
        showToast(msg, 'var(--err)');
        if (btn) { btn.textContent = 'Se connecter'; btn.disabled = false; }
      }
    }

    // ══════════════════════════════════════════════
    //  APP SHELL
    // ══════════════════════════════════════════════
    function renderApp() {
      const t = STATE.tab;
      const isAdmin = STATE._adminMode === true && STATE.user && STATE.user.role === 'admin';

      if (isAdmin) {
        // Admin has its own nav inside
        $('bottom-nav').className = '';
        renderAdmin();
        setTimeout(function () { try { translateUI(document.body); } catch (e) { } }, 0);
        return;
      }

      setNav(true, t);
      if (t === 'home') renderHome();
      else if (t === 'msgs') { if (selConvId) renderChat(); else renderMsgList(); }
      else if (t === 'cmds') { if (selCmdId) renderCmdDetail(); else renderCmdList(); }
      else if (t === 'profile') renderProfile();
      setTimeout(function () { try { translateUI(document.body); } catch (e) { } }, 0);
    }

    function goTab(tab) {
      if (tab !== 'msgs') { try { if (CHAT_UNSUB) CHAT_UNSUB(); } catch (e) { } CHAT_UNSUB = null; selConvId = null; }
      STATE.tab = tab; selCmdId = null; STATE.selPrest = null;
      renderApp();
    }

    // ══════════════════════════════════════════════
    //  HOME — LISTE PRESTATAIRES
    // ══════════════════════════════════════════════
    function computeFiltered() {
      const q = (searchVal || '').toLowerCase();
      let list = PRESTS.map(function (p) {
        const hay = [p.nom, p.metier, p.ville].concat(Array.isArray(p.tags) ? p.tags : []).join(' ').toLowerCase();
        const match = (activeCat === 'all' || p.cat === activeCat) && (!q || hay.includes(q));
        const dist = USER_GEO ? distanceKm(USER_GEO.lat, USER_GEO.lng, p.lat, p.lng) : null;
        return Object.assign({}, p, { _match: match, _dist: dist });
      }).filter(function (p) { return p._match; });
      if (USER_GEO) {
        list.sort(function (a, b) {
          const ad = a._dist == null ? 1e9 : a._dist;
          const bd = b._dist == null ? 1e9 : b._dist;
          return ad - bd;
        });
      }
      return list;
    }

    function buildCards(filtered) {
      return filtered.map((p, i) => `
    <div onclick="selPrest('${p.id}')" style="background:var(--card);border:1.5px solid var(--border);border-radius:22px;padding:0;cursor:pointer;animation:fadeUp .45s cubic-bezier(.22,1,.36,1) ${i * .06}s both;overflow:hidden;margin-bottom:14px;box-shadow:0 2px 12px rgba(4,13,26,.06);transition:transform .2s,box-shadow .2s"
      onmouseenter="this.style.transform='translateY(-3px)';this.style.boxShadow='0 12px 32px rgba(4,13,26,.12)'"
      onmouseleave="this.style.transform='';this.style.boxShadow='0 2px 12px rgba(4,13,26,.06)'">
      <div style="height:5px;background:${p.couleur};"></div>
      <div style="padding:15px 16px">
        <div style="display:flex;align-items:flex-start;gap:13px;margin-bottom:11px">
          <div class="avatar" style="width:52px;height:52px;background:${p.couleur}18;font-size:26px;flex-shrink:0;overflow:hidden;${p.photoURL ? 'cursor:pointer' : ''}" ${p.photoURL ? `onclick="event.stopPropagation();openImageZoom('${p.photoURL}')"` : ''} >${p.photoURL ? `<img src="${p.photoURL}" style="width:100%;height:100%;object-fit:cover;pointer-events:none"/>` : p.emoji}</div>
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-weight:800;font-size:15px;color:var(--text)">${p.nom}</span>
              ${p.verifie ? `<span style="font-size:11px;background:rgba(26,138,74,.12);color:var(--ok);padding:1px 6px;border-radius:20px;font-weight:700">✓ ${t('verified')}</span>` : ''}
            </div>
            <div style="color:${p.couleur};font-size:12px;font-weight:700;margin-top:2px">${p.metier}</div>
            <div style="color:var(--muted);font-size:11px;margin-top:3px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span>📍 ${p.ville}</span>
              ${p._dist != null ? `<span>• ${p._dist.toFixed(1)} km</span>` : ''}
            </div>
          </div>
          <div style="padding:4px 10px;border-radius:50px;background:${p.online ? 'rgba(26,138,74,.1)' : 'rgba(100,100,100,.08)'};color:${p.online ? 'var(--ok)' : 'var(--muted)'};font-size:10px;font-weight:800;flex-shrink:0;white-space:nowrap">${p.online ? t('online_status') : t('offline_status')}</div>
        </div>
        <p style="font-size:12px;color:var(--muted);margin-bottom:11px;line-height:1.6;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${p.bio}</p>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:13px">
          ${(Array.isArray(p.tags) ? p.tags : []).map(t => `<span style="background:#1A3A5A;color:#C8DCF0;font-size:10px;padding:3px 8px;border-radius:6px;font-weight:600">${t}</span>`).join('')}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding-top:11px;border-top:1px solid var(--border)">
          <div style="display:flex;align-items:center;gap:5px"><span style="color:var(--gold);font-size:13px">★</span><span style="font-weight:700;font-size:13px;color:var(--text)">${p.note}</span><span style="color:var(--muted);font-size:12px">(${p.avis})</span></div>
          <span style="color:var(--accent);font-weight:800;font-size:14px">${p.tarif ? fmt(p.tarif) + ' /' + p.unite : t('on_quote')}</span>
        </div>
      </div>
    </div>`).join('');
    }

    function updatePrestList() {
      const inp = document.getElementById('search-home');
      const sel = inp ? inp.selectionStart : null;

      const filtered = computeFiltered();
      const cards = buildCards(filtered);

      const listEl = document.getElementById('prest-list');
      if (listEl) listEl.innerHTML = cards || `<div class="card" style="text-align:center;color:var(--muted)">${t('no_provider')}</div>`;

      const countEl = document.getElementById('prest-count');
      if (countEl) countEl.textContent = `${filtered.length} ${t('providers_label')}`;

      const dispoEl = document.getElementById('prest-dispo');
      if (dispoEl) dispoEl.textContent = `${filtered.filter(p => p.online).length} ${t('online_label')}`;

      const activeEl = document.getElementById('prest-active-count');
      if (activeEl) activeEl.textContent = `🔗 ${filtered.length} ${t('active_providers')}`;

      if (inp && sel !== null) { inp.focus(); inp.setSelectionRange(sel, sel); }
    }

    function renderHome() {
      if (STATE.selPrest) { renderPrestDetail(); return; }

      const catBtns = CATS.map(c => `
    <button onclick="setCat('${c.id}')" style="flex-shrink:0;display:flex;align-items:center;gap:6px;padding:8px 14px;border-radius:50px;border:none;background:${activeCat === c.id ? 'var(--accent)' : 'var(--sand)'};color:${activeCat === c.id ? '#fff' : 'var(--text2)'};font-size:12px;font-weight:700;transition:all .2s">
      <span>${c.icon}</span><span>${c.label}</span>
    </button>`).join('');

      s(`
    <div style="padding-bottom:90px;background:var(--bg)">
      <div style="padding:20px 16px 0;background:rgba(7,20,40,.95);position:sticky;top:0;z-index:10;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
          <div onclick="handleLogoTap()" style="cursor:default;user-select:none">
            <div style="font-size:22px;font-weight:800;letter-spacing:-.5px"><span style="color:#1A8A4A">K</span>one<span style="color:#5BB8F5">K</span>t</div>
            <div style="font-size:11px;color:var(--muted);font-weight:700;letter-spacing:.5px">📍 ${USER_GEO ? t('around_you') : t('all_cameroon')}</div>
          </div>
          <button onclick="showToast(t('notif_soon'))" style="width:48px;height:48px;border:none;border-radius:16px;background:var(--card);font-size:22px">🔔</button>
        </div>

        <div class="input-field" style="margin-bottom:12px">
          <span style="margin-right:8px;font-size:18px">🔎</span>
          <input id="search-home" value="${searchVal.replace(/"/g, '&quot;')}" oninput="searchVal=this.value; updatePrestList()" placeholder="${t('search_placeholder')}"/>
        </div>

        <div style="overflow:hidden;padding-bottom:10px;margin-bottom:8px"
             ontouchstart="document.getElementById('cat-track').classList.add('paused')"
             ontouchend="document.getElementById('cat-track').classList.remove('paused')">
          <div id="cat-track" class="cat-track">${catBtns}${catBtns}</div>
        </div>

        <div style="display:flex;gap:8px;overflow:auto;padding-bottom:8px;margin-bottom:10px">
          <button onclick="requestUserLocation()" style="flex-shrink:0;padding:8px 14px;border-radius:50px;border:none;background:${USER_GEO ? 'rgba(26,138,74,.14)' : 'var(--sand)'};color:${USER_GEO ? 'var(--ok)' : 'var(--text2)'};font-size:12px;font-weight:700">${GEO_BUSY ? '⏳ Localisation...' : '📍 ' + t('near_me')}</button>
          ${USER_GEO ? `<button onclick="USER_GEO=null; renderHome()" style="flex-shrink:0;padding:8px 14px;border-radius:50px;border:none;background:rgba(224,85,85,.12);color:var(--err);font-size:12px;font-weight:700">✕ ${t('clear')}</button>` : ''}
        </div>
      </div>

      <div style="padding:12px 16px 0">${verificationBannerHTML()}
        <div id="hero-carousel" style="border-radius:26px;overflow:hidden;position:relative;margin-bottom:16px;height:148px">
          <div class="hero-slide hs-active" style="background:linear-gradient(135deg,#1A8A4A,#2952CC);padding:22px 18px">
            <div style="position:absolute;right:-20px;top:-20px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.08);pointer-events:none"></div>
            <div style="position:absolute;right:40px;bottom:-26px;width:90px;height:90px;border-radius:50%;background:rgba(255,255,255,.06);pointer-events:none"></div>
            <div style="font-size:11px;font-weight:800;letter-spacing:1px;opacity:.85;margin-bottom:10px">${t('platform_no1')}</div>
            <div style="font-size:18px;font-weight:800;line-height:1.25;max-width:220px;margin-bottom:14px">${t('find_fast')}</div>
            <div id="prest-active-count" style="display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.16);padding:8px 14px;border-radius:50px;font-weight:700;font-size:13px"></div>
          </div>
          ${[
          'https://plus.unsplash.com/premium_photo-1691411181835-f4f08c97e0a2?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://plus.unsplash.com/premium_photo-1702596364451-0bb71af4a291?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1487546331507-fcf8a5d27ab3?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1534470717-233b39a41c54?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1614023342667-6f060e9d1e04?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1440451185281-11ff5853ce0a?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1531384441138-2736e62e0919?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1473594659356-a404044aa2c2?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1562173512-e4ff9501a9af?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://plus.unsplash.com/premium_photo-1664908242280-2e87db8766ee?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1760411197109-53647aff0b02?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://plus.unsplash.com/premium_photo-1678344181521-4735a1b7c4a4?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://plus.unsplash.com/premium_photo-1682148403197-69741357d444?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1758876202167-f81c995c3fdc?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1764854773860-30908c6f537d?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
          'https://images.unsplash.com/photo-1688240817677-d28b8e232dd4?w=720&h=300&fit=crop&crop=center&auto=format&q=80',
        ].map(url => `<div class="hero-slide"><img src="${url}" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:fill" loading="lazy"></div>`).join('')}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <div id="prest-count" style="font-size:16px;font-weight:800"></div>
          <div id="prest-dispo" style="font-size:12px;color:var(--muted)"></div>
        </div>

        <div id="prest-list"></div>
      </div>
    </div>`);

      updatePrestList();

      // Clear previous hero timer
      if (_heroTimer) { clearInterval(_heroTimer); _heroTimer = null; }
      _heroIdx = 0;

      setTimeout(function () {
        const carousel = document.getElementById('hero-carousel');
        if (!carousel) return;
        const slides = carousel.querySelectorAll('.hero-slide');
        const total = slides.length;
        _heroTimer = setInterval(function () {
          slides[_heroIdx].classList.remove('hs-active');
          _heroIdx = (_heroIdx + 1) % total;
          slides[_heroIdx].classList.add('hs-active');
        }, 3000);
      }, 150);
    }

    function setCat(c) { activeCat = c; renderHome(); }
    function doSearch(v) { searchVal = v; updatePrestList(); }
    function selPrest(id) {
      STATE.selPrest = PRESTS.find(function (p) { return String(p.id) === String(id); });
      if (STATE.selPrest) loadReviewsRealtime(id);
      renderHome();
    }

    // ══════════════════════════════════════════════
    //  PRESTATAIRE DETAIL
    // ══════════════════════════════════════════════
    let prestTab = 'infos';


    function getReviewsForPrest(prestId) {
      return REVIEWS.filter(function (r) { return String(r.prestId) === String(prestId); });
    }

    function loadReviewsRealtime(prestId) {
      if (REVIEWS_UNSUB) try { REVIEWS_UNSUB(); } catch (e) { }
      REVIEWS_UNSUB = db.collection('reviews')
        .where('prestId', '==', String(prestId))
        .onSnapshot(function (snap) {
          REVIEWS = snap.docs.map(function (d) { var obj = d.data(); obj.id = d.id; return obj; });
          var total = REVIEWS.reduce(function (a, r) { return a + (Number(r.note) || 0); }, 0);
          var avg = REVIEWS.length ? Math.round((total / REVIEWS.length) * 10) / 10 : 0;
          var pidx = PRESTS.findIndex(function (p) { return String(p.id) === String(prestId); });
          if (pidx !== -1) { PRESTS[pidx].note = avg; PRESTS[pidx].avis = REVIEWS.length; }
          if (REVIEWS.length > 0) {
            db.collection('users').doc(String(prestId)).update({ note: avg, avis: REVIEWS.length }).catch(function () { });
          }
          if (STATE.selPrest && String(STATE.selPrest.id) === String(prestId) && prestTab === 'avis') {
            renderPrestDetail();
          }
        }, function (e) { console.error('reviews error', e); });
    }

    function canCurrentUserReview(prestId) {
      if (!STATE.user || !STATE.user.uid) return false;
      const role = String(STATE.user.role || '').toLowerCase();
      if (role === 'prestataire' || role === 'admin') return false;
      return String(STATE.user.uid) !== String(prestId);
    }
    function reviewTabLabel(tab) {
      return ({ infos: 'Infos', activites: 'Activités', avis: 'Avis', contact: 'Contact' })[tab] || tab;
    }

    function renderPrestDetail() {
      const p = STATE.selPrest; if (!p) return;
      // Increment profile view counter (once per session per prestataire)
      const _viewKey = '_viewed_' + p.id;
      if (STATE.user && STATE.user.uid !== p.id && !window[_viewKey]) {
        window[_viewKey] = true;
        db.collection('users').doc(p.id).update({ views: firebase.firestore.FieldValue.increment(1) }).catch(function () { });
      }
      // Reset portfolio cache when switching prestataire
      if (PORTFOLIO_OWNER_UID && PORTFOLIO_OWNER_UID !== String(p.id)) { PORTFOLIO = []; PORTFOLIO_OWNER_UID = null; }
      const tabs = ['infos', 'activites', 'avis', 'contact'];
      const tabBtns = tabs.map(t => {
        const action = (t === 'avis') ? 'openAvisTab()' : "setPrestTab('" + t + "')";
        return `<button type="button" data-prest-tab="${t}" onclick="${action};return false;" ontouchend="${action};return false;" onpointerup="${action};return false;" style="flex:1;padding:11px 9px;border-radius:11px;border:1.5px solid ${prestTab === t ? p.couleur : 'var(--border)'};background:${prestTab === t ? p.couleur + '22' : 'transparent'};color:${prestTab === t ? p.couleur : 'var(--muted)'};font-weight:800;font-size:13px;cursor:pointer;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent;position:relative;z-index:3">${reviewTabLabel(t)}</button>`;
      }).join('');
      let tabContent = '';
      if (prestTab === 'infos') tabContent = `
    <div style="background:var(--card);border:1.5px solid var(--border);border-radius:18px;padding:16px;margin-bottom:14px">
      <div class="stitle">${t('about')}</div>
      <p style="font-size:13px;line-height:1.7">${p.bio}</p>
    </div>
    <div style="background:var(--card);border:1.5px solid var(--border);border-radius:18px;padding:16px;margin-bottom:14px">
      ${p.tags.map((t, i) => `<div style="display:flex;align-items:center;gap:9px;padding:9px 0;${i < p.tags.length - 1 ? 'border-bottom:1px solid var(--border)' : ''}"><div style="width:7px;height:7px;border-radius:50%;background:${p.couleur};flex-shrink:0"></div><span style="font-size:13px">${t}</span></div>`).join('')}
    </div>
    ${p.verifie ? `<div style="background:#22C55E11;border:1px solid #22C55E33;border-radius:14px;padding:14px 16px;display:flex;gap:12px;align-items:center"><span style="font-size:24px">🛡️</span><div><div style="font-weight:700;color:var(--ok);font-size:13px">${t('identity_verified')}</div><div style="color:var(--muted);font-size:12px">${t('id_checked_by')}</div></div></div>` : ''}`;
      else if (prestTab === 'activites') {
        // Portfolio grid (photos)
        if (PORTFOLIO_OWNER_UID !== String(p.id)) {
          tabContent = '<div style="text-align:center;padding:30px;color:var(--muted)">⏳ Chargement...</div>';
          loadPortfolioForPrest(String(p.id)).then(function () { if (prestTab === 'activites' && STATE.selPrest && STATE.selPrest.id === p.id) renderPrestDetail(); });
        } else {
          const pfGrid = PORTFOLIO.length
            ? '<div class="portfolio-grid">' + PORTFOLIO.map(function (it) {
              return `<div class="portfolio-item">
              ${it.photoBase64 ? `<img class="portfolio-img" src="${it.photoBase64}" onclick="openImageZoom('${it.photoBase64}')" alt="${it.titre}"/>` : '<div style="width:100%;height:120px;background:var(--sand);display:flex;align-items:center;justify-content:center;font-size:28px;color:var(--muted)">📷</div>'}
              <div style="padding:10px">
                <div style="font-weight:700;font-size:12px;line-height:1.3;margin-bottom:3px">${it.titre}</div>
                ${it.description ? `<div style="font-size:11px;color:var(--muted);line-height:1.4">${it.description}</div>` : ''}
              </div>
            </div>`;
            }).join('') + '</div>'
            : '';
          // Service catalog
          const items = PRODUCTS.filter(function (it) { return String(it.ownerUid) === String(p.id); });
          const catalogHTML = items.length ? `<div class="stitle" style="margin-top:${PORTFOLIO.length ? '16' : '0'}px">Services & tarifs</div>` + items.map(function (it) {
            return `<div onclick="openProductPublic('${it.id}')" style="background:var(--card);border:1.5px solid var(--border);border-radius:18px;padding:16px;margin-bottom:10px;cursor:pointer">
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;margin-bottom:6px">
            <div style="font-weight:800;font-size:14px">${it.title}</div>
            <div style="font-weight:800;color:var(--accent);font-size:13px">${it.price ? fmt(it.price) : t('on_quote')}</div>
          </div>
          <div style="color:var(--text2);font-size:12px;line-height:1.6;margin-bottom:10px">${it.description || t('no_description')}</div>
          <button onclick="event.stopPropagation();openProductPublic('${it.id}')" class="btn btn-outline" style="padding:10px 14px">${t('see_quote')}</button>
        </div>`;
          }).join('') : '';
          tabContent = (pfGrid || (!items.length ? `<div style="background:var(--card);border:1.5px dashed var(--border);border-radius:18px;padding:18px;text-align:center;color:var(--muted)">${t('no_activity')}</div>` : '')) + catalogHTML;
        }
      }
      else if (prestTab === 'avis') {
        const reviews = getReviewsForPrest(p.id);
        const canReview = canCurrentUserReview(p.id);
        const existingMine = canReview ? reviews.find(function (r) { return String(r.authorUid) === String(STATE.user.uid); }) : null;
        const cta = canReview
          ? `<button id="leave-review-btn" class="btn btn-primary" onclick="openReviewModal('${p.id}')" style="margin-bottom:12px">${existingMine ? t('edit_review') : t('leave_review')}</button>`
          : (!STATE.user || !STATE.user.uid
            ? `<button class="btn btn-outline" onclick="showToast(t('login_review_toast'),'var(--warn)')" style="margin-bottom:12px">${t('sign_in_rate')}</button>`
            : '');
        const isOwnProfile = STATE.user && STATE.user.uid === p.id;
        tabContent = cta + (reviews.length ? reviews.map(function (a) {
          const hasReponse = a.reponse && a.reponse.trim();
          return `<div id="review-card-${a.id}" style="background:var(--card);border:1.5px solid var(--border);border-radius:18px;padding:16px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;margin-bottom:7px">
          <span style="font-weight:700;font-size:13px">${a.authorName}</span>
          <span class="stars">${stars(a.note)}</span>
        </div>
        <p style="color:var(--muted);font-size:12px;line-height:1.5;margin-bottom:${hasReponse || isOwnProfile ? '10' : '0'}px">${a.comment || t('no_comment')}</p>
        ${hasReponse ? `<div style="background:var(--sand);border-left:3px solid var(--accent);border-radius:0 10px 10px 0;padding:10px 12px;margin-bottom:${isOwnProfile ? '10' : '0'}px">
          <div style="font-size:10px;font-weight:700;color:var(--accent);margin-bottom:4px">Réponse du prestataire</div>
          <p style="font-size:12px;color:var(--text2);line-height:1.5">${a.reponse}</p>
        </div>`: ''}
        ${isOwnProfile ? `<button onclick="repondreAvis('${a.id}')" style="padding:7px 14px;border-radius:10px;border:1px solid var(--border);background:transparent;color:var(--muted);font-size:12px;font-weight:700;cursor:pointer">${hasReponse ? '✏️ Modifier la réponse' : '💬 Répondre'}</button>` : ''}
      </div>`;
        }).join('') : `<div style="background:var(--card);border:1.5px dashed var(--border);border-radius:18px;padding:18px;text-align:center;color:var(--muted)">${canReview ? t('no_reviews_first') : t('no_reviews')}</div>`);
      }
      else tabContent = `
    <button class="btn btn-primary" onclick="goTabMsg('${p.id}')" style="margin-bottom:10px">💬 ${t('send_message_btn')}</button>
    <button class="btn btn-outline" onclick="goTabCmd('${p.id}')" style="margin-bottom:12px">📦 ${t('place_order')}</button>
    <div style="display:flex;gap:10px"></div>
    ${STATE.user && STATE.user.role === 'visiteur' ? `<button onclick="openSignalerModal('${p.id}')" style="width:100%;margin-top:14px;padding:12px;border-radius:14px;border:1.5px solid rgba(239,68,68,.35);background:rgba(239,68,68,.06);color:var(--err);font-size:13px;font-weight:700;cursor:pointer">🚨 Signaler ce prestataire</button>` : ''}`;
      s(`
    <div style="padding-bottom:80px;animation:fadeUp .3s ease">
      <div style="background:linear-gradient(180deg,${p.couleur}12,var(--bg));padding:20px 18px 24px;border-bottom:1px solid var(--border);background:var(--bg)">
        <button onclick="STATE.selPrest=null;renderHome()" style="background:var(--card);border:none;border-radius:11px;color:var(--text);width:38px;height:38px;font-size:19px;margin-bottom:16px;display:flex;align-items:center;justify-content:center">←</button>
        <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">
          <div class="avatar" style="width:68px;height:68px;background:${p.couleur}22;border:2px solid ${p.couleur}55;font-size:34px;overflow:hidden;${p.photoURL ? 'cursor:pointer' : ''}" ${p.photoURL ? `onclick="openImageZoom('${p.photoURL}')"` : ''} >${p.photoURL ? `<img src="${p.photoURL}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit"/>` : p.emoji}</div>
          <div>
            <div style="display:flex;align-items:center;gap:7px"><h2 style="font-size:19px;font-weight:800">${p.nom}</h2>${p.verifie ? '<span>✅</span>' : ''}</div>
            <div style="color:${p.couleur};font-weight:700;font-size:14px">${p.metier}</div>
            <div style="color:var(--muted);font-size:12px;margin-top:3px">📍 ${p.ville}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;background:var(--sand);border-radius:14px;overflow:hidden;border:1px solid var(--border)">
          ${[{ l: 'Note', v: `${p.note} ★` }, { l: 'Avis', v: p.avis }, { l: 'Tarif', v: p.tarif ? `${p.tarif.toLocaleString()}F` : 'Devis' }].map((s, i) => `<div style="text-align:center;padding:13px 6px;${i < 2 ? 'border-right:1px solid var(--border)' : ''}"><div style="font-weight:800;font-size:14px">${s.v}</div><div style="font-size:10px;color:var(--muted);margin-top:2px">${s.l}</div></div>`).join('')}
        </div>
      </div>
      <div style="display:flex;padding:14px 16px 0;gap:7px">${tabBtns}</div>
      <div style="padding:18px 16px">${tabContent}</div>
    </div>`);
    }


    (function () {
      if (window.__prestTabDelegationInstalled) return;
      window.__prestTabDelegationInstalled = true;

      function handlePrestTabDelegation(ev) {
        const target = ev.target && ev.target.closest ? ev.target.closest('[data-prest-tab]') : null;
        if (!target) return;
        const tab = target.getAttribute('data-prest-tab');
        if (!tab) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (tab === 'avis') openAvisTab();
        else setPrestTab(tab);
      }

      document.addEventListener('click', handlePrestTabDelegation, true);
      document.addEventListener('touchend', handlePrestTabDelegation, true);
    })();

    function openAvisTab() {
      prestTab = 'avis';
      window.prestTab = 'avis';
      renderPrestDetail();
      setTimeout(function () {
        var btn = document.getElementById('leave-review-btn');
        if (btn) { try { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { } }
      }, 120);
    }
    function setPrestTab(t) { prestTab = t; renderPrestDetail(); }
    function goTabMsg(prestId) {
      STATE.selPrest = null;
      let cv = CONVS.find(c => String(c.prestId) === String(prestId));
      if (cv) {
        selConvId = cv.id; STATE.tab = 'msgs'; renderApp(); return;
      }
      if (!STATE.user || !STATE.user.uid) { showToast('Connecte-toi d\'abord.', 'var(--err)'); return; }
      const convId = [STATE.user.uid, String(prestId)].sort().join('_');
      db.collection('conversations').doc(convId).set({
        participants: [STATE.user.uid, String(prestId)],
        prestId: String(prestId),
        clientUid: STATE.user.role === 'visiteur' ? STATE.user.uid : '',
        statut: 'Nouveau',
        lastText: '',
        lastTime: '',
        lastSenderUid: '',
        unreadBy: {}
      }, { merge: true }).then(function () {
        STATE.tab = 'msgs'; openConv(convId);
      }).catch(function (e) {
        showToast('Impossible d\'ouvrir la conversation.', 'var(--err)');
      });
    }
    function goTabCmd(prestId) {
      STATE.selPrest = null;
      newOrderForm = { prestId: String(prestId), service: "", adresse: "", date: "", heure: "08:00", duree: 1 };
      newOrderStep = 0; STATE.tab = 'cmds';
      renderApp(); setTimeout(() => openNewOrder(), 100);
    }


    function cartCountForPrest(prestId) {
      return CART.filter(function (it) { return String(it.prestId) === String(prestId); }).length;
    }
    function openProductPublic(productId) {
      const item = PRODUCTS.find(function (it) { return String(it.id) === String(productId); });
      if (!item) { showToast('Article introuvable.', 'var(--err)'); return; }
      selectedProductItem = item;
      const p = prest(item.ownerUid) || prest((STATE.selPrest || {}).id) || STATE.selPrest;
      const old = document.getElementById('product-public-modal'); if (old) old.remove();
      const modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'product-public-modal';
      modal.style.cssText = 'align-items:flex-end;justify-content:center';
      modal.innerHTML = `<div class="modal-sheet" style="padding:0 0 26px">
    <div class="modal-handle"></div>
    <div style="padding:18px 16px 4px">
      ${item.photoBase64 ? `<img src="${item.photoBase64}" style="width:100%;height:210px;object-fit:cover;border-radius:18px;border:1px solid var(--border);margin-bottom:14px"/>` : ''}
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;margin-bottom:8px">
        <div>
          <div style="font-size:20px;font-weight:800">${item.title}</div>
          <div style="font-size:12px;color:var(--muted);margin-top:4px">${(p && p.nom) || ''} ${(p && p.metier) ? ('• ' + p.metier) : ''}</div>
        </div>
        <div style="font-size:16px;font-weight:800;color:var(--accent)">${item.price ? fmt(item.price) : t('on_quote')}</div>
      </div>
      ${item.comment ? `<div style="font-size:13px;color:var(--gold);font-weight:700;margin-bottom:8px">${item.comment}</div>` : ''}
      <div style="font-size:14px;line-height:1.7;color:var(--text2);margin-bottom:16px">${item.description || t('no_description')}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-outline" onclick="addProductToCart('${item.id}')" style="flex:1;min-width:160px">🛒 Ajouter au panier</button>
        <button class="btn btn-primary" onclick="requestQuoteForProduct('${item.id}')" style="flex:1;min-width:160px">📦 Demander un devis</button>
      </div>
      ${p ? `<div style="font-size:12px;color:var(--muted);margin-top:12px">Panier prestataire : ${cartCountForPrest(p.id)} article(s)</div>` : ''}
    </div>
  </div>`;
      document.body.appendChild(modal);
      modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
    }
    function addProductToCart(productId) {
      const item = PRODUCTS.find(function (it) { return String(it.id) === String(productId); });
      if (!item) { showToast('Article introuvable.', 'var(--err)'); return; }
      CART.push({
        id: 'CART-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        productId: item.id,
        prestId: String(item.ownerUid),
        title: item.title,
        price: Number(item.price || 0) || 0,
        comment: item.comment || '',
        description: item.description || '',
        qty: 1
      });
      showToast('Article ajouté au panier');
      const m = document.getElementById('product-public-modal'); if (m) m.remove();
    }
    function requestQuoteForProduct(productId) {
      const item = PRODUCTS.find(function (it) { return String(it.id) === String(productId); });
      if (!item) { showToast('Article introuvable.', 'var(--err)'); return; }
      addProductToCart(productId);
      const m = document.getElementById('product-public-modal'); if (m) m.remove();
      newOrderForm = {
        prestId: String(item.ownerUid),
        service: item.title,
        adresse: '',
        date: '',
        heure: '08:00',
        duree: 1
      };
      STATE.selPrest = null;
      STATE.tab = 'cmds';
      renderApp();
      setTimeout(function () { openNewOrder(); }, 100);
    }


    function recalcOrderTotal() {
      const rows = Array.from(document.querySelectorAll('.cart-qty-input'));
      let total = 0;
      rows.forEach(function (inp) {
        const price = Number(inp.getAttribute('data-price') || 0);
        const qty = Math.max(1, Number(inp.value || 1));
        const line = price * qty;
        total += line;
        const out = document.getElementById('cart-line-total-' + inp.getAttribute('data-id'));
        if (out) out.textContent = line ? fmt(line) : t('on_quote');
      });
      const grand = document.getElementById('ord-total');
      if (grand) grand.value = total || Number(grand.value || 0);
    }

    // ══════════════════════════════════════════════
    //  MESSAGES
    // ══════════════════════════════════════════════
    function getConversationParticipantName(cv) {
  var u = STATE.user || {};
  if (u.role === 'visiteur') {
    var p = prest(cv.prestId);
    return p && p.nom ? p.nom : (cv.otherNom || 'Prestataire');
  }
  return cv.otherNom || cv.clientNom || 'Client';
}
function renderMsgList() {
      const items = CONVS.map((cv, i) => {
        const p = prest(cv.prestId); if (!p) return '';
        const last = cv.msgs[cv.msgs.length - 1];
        return `<div onclick="openConv('${cv.id}')" style="display:flex;gap:13px;padding:14px 16px;border-bottom:1px solid var(--border);cursor:pointer;background:var(--card);animation:fadeUp .4s ease ${i * .07}s both">
      <div style="position:relative">
        <div class="avatar" style="width:48px;height:48px;background:${p.couleur}22;border:2px solid ${p.couleur}55;font-size:22px;overflow:hidden">${p.photoURL ? `<img src="${p.photoURL}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit"/>` : p.emoji}</div>
        ${p.online ? `<div style="position:absolute;bottom:1px;right:1px;width:10px;height:10px;border-radius:50%;background:var(--ok);border:2px solid var(--surface)"></div>` : ''}
      </div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;justify-content:space-between"><span style="font-weight:700;font-size:14px">${p.nom}</span><span style="font-size:11px;color:var(--muted)">${last ? last.time : ''}</span></div>
        <div style="font-size:12px;color:${p.couleur};font-weight:600;margin-bottom:3px">${p.metier}</div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px">${last ? (last.from === 'me' ? 'Vous: ' : '') + last.text : ''}</span>
          ${cv.nonLus > 0 ? `<div style="background:linear-gradient(135deg,#1A8A4A,#2952CC);color:#fff;border-radius:50%;width:18px;height:18px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;flex-shrink:0">${cv.nonLus}</div>` : ''}
        </div>
      </div>
    </div>`;
      }).join('');
      const totalUnread = CONVS.reduce((a, c) => a + c.nonLus, 0);
      s(`<div style="padding-bottom:80px">
    <div style="padding:18px 16px 14px;background:var(--bg);border-bottom:1px solid var(--border);position:sticky;top:0;z-index:10;backdrop-filter:blur(12px)">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2 style="font-size:20px;font-weight:800">Messages ${totalUnread > 0 ? `<span style="color:var(--accent)">(${totalUnread})</span>` : ''}</h2>
        <div onclick="handleLogoTap()" style="cursor:default;user-select:none;font-size:16px;font-weight:800;letter-spacing:-.5px;opacity:.5"><span style="color:#1A8A4A">K</span>one<span style="color:#5BB8F5">K</span>t</div>
      </div>
    </div>
    ${CONVS.length === 0 ? `<div style="text-align:center;padding:60px 0"><div style="font-size:56px;margin-bottom:12px">💬</div><div style="font-weight:700">${t('no_conversation')}</div></div>` : items}
  </div>`);
    }

    function openConv(id) {
      CONVS = CONVS.map(c => String(c.id) === String(id) ? { ...c, nonLus: 0 } : c);
      selConvId = String(id);
      try { if (CHAT_UNSUB) CHAT_UNSUB(); } catch (e) { }
      try {
        db.collection('conversations').doc(String(id)).set({ unreadBy: { [STATE.user.uid]: 0 } }, { merge: true });
      } catch (e) { }
      CHAT_UNSUB = db.collection('conversations').doc(String(id)).collection('messages').orderBy('creeLe', 'asc').onSnapshot(function (snap) {
        const cv = CONVS.find(function (c) { return String(c.id) === String(id); });
        if (!cv) return;
        cv.msgs = snap.docs.map(function (doc) {
          const d = doc.data() || {};
          return { id: doc.id, from: d.from === (STATE.user || {}).uid ? 'me' : 'them', senderUid: safeText(d.from, ''), senderNom: safeText(d.senderNom, ''), text: safeText(d.text, ''), time: safeText(d.time, ''), date: t('today'), type: d.type || 'text', devisId: d.devisId || '', devisData: d.devisData || null };
        });
        if (selConvId === String(id) && STATE.tab === 'msgs') { renderChat(); }
      }, function (err) { console.error('CHAT snapshot error', err); renderChat(); });
      renderChat();
    }

    let typingTimer = null;
    function renderChat() {
      const cv = CONVS.find(c => c.id === selConvId); if (!cv) return;
      const p = prest(cv.prestId); if (!p) return;
      const isPrestChat = STATE.user && STATE.user.role === 'prestataire';
      const chatParticipantName = isPrestChat
  ? (cv.clientNom || cv.otherNom || 'Client')
  : ((p && p.nom) || cv.otherNom || 'Prestataire');
      const bubbles = cv.msgs.map(m => {
        const isMe = m.from === 'me';
        const senderDisplayName = isMe ? safeText((STATE.user || {}).nom, 'Utilisateur') : safeText(chatParticipantName, 'Interlocuteur');
        // Devis special bubble
        if (m.type === 'devis' && m.devisData) {
          var dd = m.devisData;
          var dstatut = dd.statut || 'en_attente';
          var dcolor = dstatut === 'accepte' ? 'var(--ok)' : dstatut === 'refuse' ? 'var(--err)' : 'var(--gold)';
          var dlabel = dstatut === 'accepte' ? '✅ Accepté' : dstatut === 'refuse' ? '❌ Refusé' : '⏳ En attente';
          var canAct = !isMe && dstatut === 'en_attente';
          var safeDD = JSON.stringify(dd).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, "&quot;");
          return `<div style="display:flex;justify-content:${isMe ? 'flex-end' : 'flex-start'};margin-bottom:10px">
        <div class="devis-card">
          <div style="font-size:11px;font-weight:700;color:var(--gold);letter-spacing:.5px;margin-bottom:6px">📋 DEVIS</div>
          <div style="font-weight:800;font-size:14px;margin-bottom:4px">${dd.service || ''}</div>
          ${dd.description ? `<div style="font-size:12px;color:var(--muted);margin-bottom:6px;line-height:1.4">${dd.description}</div>` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            ${dd.delai ? `<span style="font-size:11px;color:var(--muted)">⏱ ${dd.delai}</span>` : '<span></span>'}
            <span style="font-weight:800;color:var(--accent);font-size:15px">${fmt(Number(dd.prix) || 0)}</span>
          </div>
          ${dd.validJusqu ? `<div style="font-size:11px;color:var(--muted);margin-bottom:8px">Valable jusqu'au ${new Date(dd.validJusqu).toLocaleDateString('fr-FR')}</div>` : ''}
          <div style="font-size:11px;font-weight:700;color:${dcolor};margin-bottom:${canAct ? '10' : '0'}px">${dlabel}</div>
          ${canAct ? `<div style="display:flex;gap:8px">
            <button onclick="accepterDevis('${m.devisId}','${selConvId}','${safeDD}')" style="flex:1;padding:9px;border-radius:10px;background:linear-gradient(135deg,#1A8A4A,#2952CC);color:#fff;border:none;font-weight:700;font-size:12px">✓ Accepter</button>
            <button onclick="refuserDevis('${m.devisId}','${selConvId}')" style="flex:1;padding:9px;border-radius:10px;background:rgba(239,68,68,.1);color:var(--err);border:1px solid rgba(239,68,68,.3);font-weight:700;font-size:12px">✕ Refuser</button>
          </div>`: ''}
        </div>
      </div>`;
        }
        return `<div style="display:flex;justify-content:${isMe ? 'flex-end' : 'flex-start'};align-items:flex-end;gap:7px;margin-bottom:6px">
      ${!isMe ? `<div class="avatar" style="width:26px;height:26px;background:${p.couleur}22;border:1px solid ${p.couleur}55;font-size:12px;overflow:hidden">${p.photoURL ? `<img src="${p.photoURL}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit"/>` : p.emoji}</div>` : ''}
      <div>
        <div style="background:${isMe ? `linear-gradient(135deg,var(--accent),var(--accl))` : '#1A2E45'};color:var(--text);padding:10px 14px;border-radius:${isMe ? '17px 17px 4px 17px' : '17px 17px 17px 4px'};font-size:13px;line-height:1.5;max-width:240px;${isMe ? 'box-shadow:0 3px 12px #FF6B2B33' : ''}"><div class="chat-sender-name" style="font-size:10px;font-weight:800;margin-bottom:4px;color:${isMe ? 'var(--accl)' : 'var(--accent)'}">${senderDisplayName}</div>${m.text}</div>
        <div style="font-size:10px;color:var(--muted);margin-top:3px;text-align:${isMe ? 'right' : 'left'}">${m.time}${isMe ? ' ✓✓' : ''}</div>
      </div>
    </div>`;
      }).join('');
      s(`<div style="display:flex;flex-direction:column;height:100%">
    <div style="padding:12px 14px;background:var(--bg);border-bottom:1px solid var(--border);display:flex;align-items:center;gap:11px;flex-shrink:0;position:sticky;top:0;z-index:5">
      <button onclick="selConvId=null;renderMsgList()" style="background:var(--card);border:none;border-radius:10px;color:var(--text);width:36px;height:36px;font-size:17px;display:flex;align-items:center;justify-content:center">←</button>
      <div class="avatar" style="width:40px;height:40px;background:${p.couleur}22;border:1.5px solid ${p.couleur}55;font-size:20px;overflow:hidden">${p.photoURL ? `<img src="${p.photoURL}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit"/>` : p.emoji}</div>
      <div style="flex:1"><div style="font-weight:800;font-size:14px">${chatParticipantName}</div><div id="chat-status" style="font-size:11px;color:${p.couleur};font-weight:600">${p.online ? APP_LANG === 'en' ? 'Online' : 'En ligne' : APP_LANG === 'en' ? 'Offline' : 'Hors ligne'}</div></div>
      <button onclick="openWhatsApp('${p.tel || ''}')" title="WhatsApp" style="width:34px;height:34px;border-radius:10px;background:#25D36618;border:1px solid #25D36633;font-size:17px">💬</button>
      <button onclick="callPrest('${p.tel || ''}')" title="Appeler" style="width:34px;height:34px;border-radius:10px;background:var(--card);border:1px solid var(--border);font-size:17px">📞</button>
    </div>
    <div id="chat-msgs" style="flex:1;overflow-y:auto;padding:14px;-webkit-overflow-scrolling:touch">${bubbles}<div id="chat-bottom"></div></div>
    <div id="typing-ind" style="padding:6px 14px;display:none">
      <div style="display:flex;align-items:flex-end;gap:7px">
        <div class="avatar" style="width:26px;height:26px;background:${p.couleur}22;border:1px solid ${p.couleur}55;font-size:12px;overflow:hidden">${p.photoURL ? `<img src="${p.photoURL}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit"/>` : p.emoji}</div>
        <div style="background:#1A2E45;padding:10px 14px;border-radius:17px 17px 17px 4px;display:flex;gap:4px">
          <div style="width:5px;height:5px;border-radius:50%;background:var(--muted);animation:pulse 1.2s ease 0s infinite"></div>
          <div style="width:5px;height:5px;border-radius:50%;background:var(--muted);animation:pulse 1.2s ease .2s infinite"></div>
          <div style="width:5px;height:5px;border-radius:50%;background:var(--muted);animation:pulse 1.2s ease .4s infinite"></div>
        </div>
      </div>
    </div>
    <div style="padding:10px 14px 18px;background:var(--bg);border-top:1px solid var(--border);flex-shrink:0">
      ${isPrestChat ? `<div style="margin-bottom:8px"><button onclick="openDevisModal('${cv.id}')" style="padding:7px 14px;border-radius:10px;border:1.5px solid var(--gold);background:rgba(212,160,23,.08);color:var(--gold);font-weight:700;font-size:12px;cursor:pointer">📋 Envoyer un devis</button></div>` : ''}
      <div style="display:flex;align-items:flex-end;gap:8px">
        <div style="flex:1;background:var(--card);border:1.5px solid var(--border);border-radius:14px;padding:9px 13px">
          <textarea id="chat-inp" placeholder="${t('write_message')}" rows="1" onkeydown="chatEnter(event)" style="width:100%;background:transparent;border:none;color:var(--text);font-size:13px;outline:none;max-height:80px;overflow-y:auto"></textarea>
        </div>
        <button id="send-btn" onclick="sendMsg()" style="width:42px;height:42px;border-radius:13px;background:var(--card);border:1.5px solid var(--border);font-size:18px;display:flex;align-items:center;justify-content:center">➤</button>
      </div>
    </div>
  </div>`);
      setTimeout(() => { const b = $('chat-bottom'); if (b) b.scrollIntoView(); }, 100);
    }

    function chatEnter(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } }

    function openWhatsApp(tel) {
      if (!tel) { showToast('Numéro WhatsApp non disponible', 'var(--warn)'); return; }
      const num = tel.replace(/[^0-9+]/g, '').replace(/^\+/, '');
      window.open('https://wa.me/' + num, '_blank');
    }
    function callPrest(tel) {
      if (!tel) { showToast('Numéro de téléphone non disponible', 'var(--warn)'); return; }
      window.location.href = 'tel:' + tel;
    }

    function sendMsg() {
      var inp = $('chat-inp'); if (!inp) return;
      var txt = inp.value.trim(); if (!txt) return;
      inp.value = '';
      var u = STATE.user || {};
      var convId = String(selConvId);
      var nowTxt = now();

      var conv = CONVS.find(function (c) { return c.id == convId; }) || {};
      var otherUid = conv.prestId === (u.uid || '') ? (conv.clientUid || '') : (conv.prestId || '');
      db.collection('conversations').doc(convId).set({
        lastText: txt,
        lastTime: nowTxt,
        lastSenderUid: u.uid || '',
        prestId: conv.prestId || '',
        clientUid: conv.clientUid || (u.role === 'visiteur' ? (u.uid || '') : ''),
        participants: safeArray(conv.participants).length ? conv.participants : [u.uid, otherUid].filter(Boolean),
        unreadBy: otherUid ? { [otherUid]: 1 } : {}
      }, { merge: true }).then(function () {
        return db.collection('conversations').doc(convId).collection('messages').add({
          text: txt,
          from: u.uid,
          senderNom: u.nom || 'Utilisateur',
          time: nowTxt,
          creeLe: firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () {
        // Firestore/onSnapshot est la source de verite.
        // Aucun ajout local : le message apparaitra apres confirmation
        // de Firestore via l'ecoute temps reel.
        renderChat();
      }).catch(function (e) {
        // Ne jamais afficher un message comme envoye si Firebase a refuse.
        showToast('Message non envoyÃ© : ' + (e.message || 'erreur Firebase'), 'var(--err)');
        renderChat();
      });
    }

    function openNewOrder() {
      if (STATE.user && STATE.user.role === 'prestataire') { showToast('Les prestataires reçoivent les commandes.', 'var(--warn)'); return; }
      var pid = String(newOrderForm.prestId || '');
      var p = pid ? prest(pid) : null;
      var cartItems = pid ? CART.filter(function (it) { return String(it.prestId) === pid; }) : [];
      var computedTotal = cartItems.reduce(function (sum, it) { return sum + (Number(it.price || 0) || 0); }, 0);
      var old = document.getElementById('order-modal'); if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'order-modal';
      modal.style.cssText = 'align-items:flex-start;padding:0;overflow-y:auto';
      modal.innerHTML = '<div style="background:var(--bg);width:100%;min-height:100%;padding:24px 20px 40px">'
        + '<div style="display:flex;align-items:center;gap:12px;margin-bottom:24px">'
        + '<button id="ord-back" style="background:var(--card);border:none;border-radius:12px;color:var(--text);font-size:18px;width:40px;height:40px;cursor:pointer">←</button>'
        + '<h2 style="font-size:18px;font-weight:800;color:var(--text)">Nouvelle commande</h2></div>'
        + '<div class="card" style="margin-bottom:14px">' + (p ? ('<div style="font-weight:800;font-size:15px;margin-bottom:6px">' + p.nom + '</div><div style="color:var(--muted);font-size:12px">' + (p.metier || 'Prestataire') + ' • ' + (p.ville || '') + '</div>') : '<div style="color:var(--muted)">Choisis d\'abord un prestataire depuis son profil.</div>') + (cartItems.length ? ('<div style="margin-top:12px;border-top:1px solid var(--border);padding-top:12px"><div style="font-weight:700;font-size:13px;margin-bottom:8px">Panier (' + cartItems.length + ')</div>' + cartItems.map(function (it) { return '<div style="padding:8px 0;border-bottom:1px solid var(--border)"><div style="display:flex;justify-content:space-between;gap:10px;font-size:12px;color:var(--text2);padding-bottom:8px"><span style="font-weight:700;color:var(--text)">' + it.title + '</span><span>' + (it.price ? fmt(it.price) : t('on_quote')) + '</span></div><div style="display:grid;grid-template-columns:110px 1fr;gap:10px;align-items:center"><div class="input-field" style="margin:0"><input class="cart-qty-input" data-id="' + it.productId + '" data-price="' + (Number(it.price || 0) || 0) + '" type="number" min="1" value="' + (Number(it.qty || 1) || 1) + '" oninput="recalcOrderTotal()"/></div><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)"><span>Quantité</span><span id="cart-line-total-' + it.productId + '">' + ((Number(it.price || 0) || 0) ? fmt((Number(it.price || 0) || 0) * (Number(it.qty || 1) || 1)) : t('on_quote')) + '</span></div></div></div>'; }).join('') + '</div>') : '') + '</div>'
        + '<div class="input-wrap"><label>Service demandé</label><div class="input-field"><input id="ord-service" type="text" value="' + (newOrderForm.service || (cartItems.length ? cartItems.map(function (it) { return it.title; }).join(', ') : '')) + '" placeholder="Ex: Réparation prise électrique"/></div></div>'
        + '<div class="input-wrap"><label>Adresse</label><div class="input-field"><input id="ord-addr" type="text" value="' + (newOrderForm.adresse || '') + '" placeholder="Quartier, rue, repère"/></div></div>' + (cartItems.length ? '<div style="font-size:12px;color:var(--muted);margin-top:-8px;margin-bottom:10px">Commande multiple pour ' + cartItems.length + ' article(s). Ajuste la quantité pour chaque article.</div>' : '')
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
        + '<div class="input-wrap"><label>Date</label><div class="input-field"><input id="ord-date" type="date" value="' + (newOrderForm.date || '') + '"/></div></div>'
        + '<div class="input-wrap"><label>Heure</label><div class="input-field"><input id="ord-time" type="time" value="' + (newOrderForm.heure || '08:00') + '"/></div></div>'
        + '</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
        + '<div class="input-wrap"><label>Durée (h)</label><div class="input-field"><input id="ord-duree" type="number" min="1" value="' + (newOrderForm.duree || 1) + '"/></div></div>'
        + '<div class="input-wrap"><label>Budget / prix</label><div class="input-field"><input id="ord-total" type="number" min="0" value="' + (computedTotal || ((p && p.tarif && newOrderForm.duree) ? (p.tarif * newOrderForm.duree) : 0)) + '" placeholder="FCFA"/></div></div>'
        + '</div>'
        + '<button id="ord-save" class="btn btn-primary" style="margin-top:10px">Envoyer la commande</button>'
        + '</div>';
      document.body.appendChild(modal);
      document.getElementById('ord-back').onclick = function () { modal.remove(); };
      if (cartItems.length) { setTimeout(recalcOrderTotal, 0); }
      document.getElementById('ord-save').onclick = function () {
        var service = document.getElementById('ord-service').value.trim();
        var adresse = document.getElementById('ord-addr').value.trim();
        var date = document.getElementById('ord-date').value;
        var heure = document.getElementById('ord-time').value || '08:00';
        var duree = Number(document.getElementById('ord-duree').value || 1);
        var total = Number(document.getElementById('ord-total').value || 0);
        var qtyMap = {};
        Array.from(document.querySelectorAll('.cart-qty-input')).forEach(function (inp) { qtyMap[String(inp.getAttribute('data-id'))] = Math.max(1, Number(inp.value || 1)); });
        if (!p) { showToast('Prestataire introuvable.', 'var(--err)'); return; }
        if (!service) { showToast('Renseigne le service demandé.', 'var(--err)'); return; }
        if (!date) { showToast('Choisis une date.', 'var(--err)'); return; }
        var cmdId = 'CMD-' + Date.now();
        var payload = {
          id: cmdId,
          prestId: String(p.id),
          prestataireUid: String(p.id),
          clientUid: String((STATE.user || {}).uid || ''),
          clientNom: (STATE.user || {}).nom || 'Client',
          clientEmail: (STATE.user || {}).email || '',
          statut: 'en_attente',
          service: service,
          items: cartItems.map(function (it) { var qty = qtyMap[String(it.productId)] || Math.max(1, Number(it.qty || 1)); return { productId: it.productId, title: it.title, price: it.price, qty: qty, lineTotal: (Number(it.price || 0) || 0) * qty, comment: it.comment }; }),
          date: date,
          heure: heure,
          duree: duree,
          adresse: adresse,
          total: total,
          cree: new Date().toISOString().slice(0, 10)
        };
        CART = CART.map(function (it) { if (String(it.prestId) === String(p.id)) { var q = qtyMap[String(it.productId)] || it.qty || 1; return Object.assign({}, it, { qty: q }); } return it; });
        db.collection('commandes').doc(cmdId).set(payload, { merge: true }).then(function () {
          showToast('Commande envoyée');
          modal.remove();
          STATE.tab = 'cmds';
          renderApp();
        }).catch(function (e) {
          showToast('Erreur: ' + e.message, 'var(--err)');
        });
      };
    }


    function openReviewModal(prestId) {
      if (!canCurrentUserReview(prestId)) { showToast('Seuls les visiteurs peuvent laisser un avis.', 'var(--warn)'); return; }
      const p = prest(prestId); if (!p) return;
      const mine = getReviewsForPrest(prestId).find(function (r) { return String(r.authorUid) === String(STATE.user.uid); }) || null;
      const old = document.getElementById('review-modal'); if (old) old.remove();
      const modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'review-modal';
      modal.style.cssText = 'align-items:flex-end;justify-content:center';
      modal.innerHTML = `<div class="modal-sheet" style="padding:0 0 24px">
    <div class="modal-handle"></div>
    <div style="padding:18px 16px 4px">
      <div style="font-size:20px;font-weight:800;margin-bottom:4px">${mine ? 'Modifier mon avis' : 'Laisser un avis'}</div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:14px">${p.nom}</div>
      <div style="display:flex;gap:8px;justify-content:center;margin-bottom:16px" id="review-stars">
        ${[1, 2, 3, 4, 5].map(function (n) {
        const active = n <= (mine ? mine.note : 5);
        return `<button onclick="setReviewStars(${n})" data-star="${n}" style="border:none;background:transparent;font-size:30px;cursor:pointer;color:${active ? '#FBBF24' : '#5A6F89'}">★</button>`;
      }).join('')}
      </div>
      <div class="input-wrap"><label>Commentaire</label><div class="input-field"><textarea id="review-comment" rows="4" style="width:100%;background:transparent;border:none;color:var(--text);outline:none">${mine ? (mine.comment || '') : ''}</textarea></div></div>
      <button class="btn btn-primary" onclick="saveReview('${prestId}', ${mine ? ('\'' + mine.id + '\'') : 'null'})" style="margin-top:10px">${mine ? 'Mettre à jour' : 'Publier l\'avis'}</button>
    </div>
  </div>`;
      document.body.appendChild(modal);
      window._reviewStars = mine ? mine.note : 5;
      modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
    }
    function setReviewStars(n) {
      window._reviewStars = n;
      document.querySelectorAll('#review-stars [data-star]').forEach(function (btn) {
        const active = Number(btn.getAttribute('data-star')) <= n;
        btn.style.color = active ? '#FBBF24' : '#5A6F89';
      });
    }
    function saveReview(prestId, reviewId) {
      if (!canCurrentUserReview(prestId)) { return; }
      const payload = {
        prestId: String(prestId),
        authorUid: String(STATE.user.uid),
        authorName: STATE.user.nom || 'Utilisateur',
        note: Number(window._reviewStars || 5),
        comment: (document.getElementById('review-comment') || {}).value || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      const existing = getReviewsForPrest(prestId).find(function (r) { return String(r.authorUid) === String(STATE.user.uid); });
      const ref = reviewId ? db.collection('reviews').doc(reviewId) : (existing ? db.collection('reviews').doc(existing.id) : db.collection('reviews').doc());
      ref.set(payload, { merge: true }).then(function () {
        const modal = document.getElementById('review-modal'); if (modal) modal.remove();
        showToast('Avis enregistré');
      }).catch(function (e) {
        showToast('Impossible d\'enregistrer l\'avis: ' + e.message, 'var(--err)');
      });
    }

    // ══════════════════════════════════════════════
    //  COMMANDES
    // ══════════════════════════════════════════════
    function renderCmdList() {
      const isPrest = STATE.user && STATE.user.role === 'prestataire';
      const actives = CMDS.filter(c => ['en_attente', 'confirme', 'en_cours'].includes(c.statut));
      const terminees = CMDS.filter(c => ['termine', 'annule'].includes(c.statut));
      const cmdTab = window._cmdTab || 'active';
      const list = cmdTab === 'active' ? actives : terminees;
      const cards = list.map((cmd, i) => {
        const p = prest(cmd.prestId) || {};
        const st = STATUTS[cmd.statut] || STATUTS.en_attente;
        return `<div onclick="openCmd('${cmd.id}')" style="background:var(--card);border:1.5px solid var(--border);border-radius:16px;overflow:hidden;cursor:pointer;animation:fadeUp .4s ease ${i * .06}s both;margin-bottom:11px">
      <div style="background:${(p.couleur || '#5BB8F5')}14;padding:12px 14px;display:flex;gap:11px;align-items:center">
        <div class="avatar" style="width:40px;height:40px;background:${(p.couleur || '#5BB8F5')}22;border:1.5px solid ${(p.couleur || '#5BB8F5')}55;font-size:20px">${p.emoji || '🔧'}</div>
        <div style="flex:1">
          <div style="font-weight:800;font-size:14px">${isPrest ? (cmd.clientNom || 'Client') : (p.nom || 'Prestataire')}</div>
          <div style="font-size:11px;color:var(--muted)">${cmd.id}</div>
        </div>
        <span style="background:${st.color}22;color:${st.color};font-size:11px;font-weight:700;padding:3px 9px;border-radius:20px">${st.icon} ${st.label}</span>
      </div>
      <div style="padding:13px 14px">
        <div style="font-weight:700;font-size:13px;margin-bottom:7px">${cmd.service}</div>
        <div style="display:flex;justify-content:space-between">
          <div style="display:flex;gap:12px"><span style="font-size:11px;color:var(--muted)">📅 ${new Date(cmd.date).toLocaleDateString('fr-FR')}</span><span style="font-size:11px;color:var(--muted)">🕐 ${cmd.heure}</span></div>
          <span style="font-weight:800;color:var(--accent);font-size:14px">${fmt(cmd.total)}</span>
        </div>
      </div>
    </div>`;
      }).join('');
      const title = isPrest ? 'Commandes reçues' : 'Mes commandes';
      const emptyTitle = isPrest ? 'Aucune commande reçue' : 'Aucune commande';
      const emptyBtn = isPrest ? '' : '<button class="btn btn-primary" onclick="openNewOrder()" style="margin-top:14px">+ Nouvelle commande</button>';
      const topBtn = isPrest ? '' : '<button onclick="openNewOrder()" style="background:linear-gradient(135deg,var(--accent),var(--accl));border:none;border-radius:11px;color:#fff;padding:9px 14px;font-weight:700;font-size:12px;box-shadow:0 4px 14px #FF6B2B44">+ Nouvelle</button>';
      s(`<div style="padding-bottom:80px">${verificationBannerHTML()}
    <div style="padding:18px 16px 0;background:var(--bg);border-bottom:1px solid var(--border);position:sticky;top:0;z-index:10;backdrop-filter:blur(12px)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <h2 style="font-size:20px;font-weight:800">${title}</h2>
        ${topBtn}
      </div>
      <div style="display:flex">
        <button onclick="setCmdTab('active')" style="flex:1;padding:11px;border:none;border-bottom:2.5px solid ${cmdTab === 'active' ? 'var(--accent)' : 'transparent'};background:transparent;color:${cmdTab === 'active' ? 'var(--accent)' : 'var(--muted)'};font-weight:700;font-size:13px">En cours (${actives.length})</button>
        <button onclick="setCmdTab('done')" style="flex:1;padding:11px;border:none;border-bottom:2.5px solid ${cmdTab === 'done' ? 'var(--accent)' : 'transparent'};background:transparent;color:${cmdTab === 'done' ? 'var(--accent)' : 'var(--muted)'};font-weight:700;font-size:13px">Terminées (${terminees.length})</button>
      </div>
    </div>
    <div style="padding:14px 14px">
      ${list.length === 0 ? `<div style="text-align:center;padding:50px 0"><div style="font-size:56px;margin-bottom:12px">📋</div><div style="font-weight:700;margin-bottom:6px">${emptyTitle}</div>${emptyBtn}</div>` : cards}
    </div>
  </div>`);
    }

    function setCmdTab(t) { window._cmdTab = t; renderCmdList(); }
    function openCmd(id) { selCmdId = id; renderCmdDetail(); }

    function renderCmdDetail() {
      const cmd = CMDS.find(c => c.id === selCmdId); if (!cmd) return;
      const p = prest(cmd.prestId) || {};
      const st = STATUTS[cmd.statut] || STATUTS.en_attente;
      const isPrest = STATE.user && STATE.user.role === 'prestataire';
      const counterpartName = isPrest ? (cmd.clientNom || 'Client') : (p.nom || 'Prestataire');
      const counterpartMeta = isPrest ? (cmd.clientEmail || '') : (p.metier || '');
      const tl = isPrest ? [
        { l: "Commande reçue", done: true },
        { l: "Confirmée", done: ['confirme', 'en_cours', 'termine'].includes(cmd.statut) },
        { l: "Intervention en cours", done: ['en_cours', 'termine'].includes(cmd.statut) },
        { l: "Terminée", done: cmd.statut === 'termine' },
      ] : [
        { l: "Commande envoyée", done: true },
        { l: "Acceptée par le prestataire", done: ['confirme', 'en_cours', 'termine'].includes(cmd.statut) },
        { l: "Intervention en cours", done: ['en_cours', 'termine'].includes(cmd.statut) },
        { l: "Prestation terminée", done: cmd.statut === 'termine' },
      ];
      const clientConfirmBtn = !isPrest && cmd.statut === 'termine' && !cmd.clientConfirme
        ? `<button class="btn btn-primary" onclick="clientConfirmFin('${cmd.id}')" style="margin-top:12px">🎉 Confirmer & laisser un avis</button>`
        : (!isPrest && cmd.statut === 'termine' && cmd.clientConfirme
          ? `<div style="margin-top:12px;padding:10px;background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);border-radius:12px;text-align:center;font-size:13px;color:var(--ok)">✅ Prestation confirmée</div>`
          : '');
      const actionBtn = (isPrest && cmd.statut === 'en_attente'
        ? `<button class="btn btn-primary" onclick="prestAcceptCmd('${cmd.id}')" style="margin-top:12px">✅ Accepter la commande</button>`
        : (isPrest && cmd.statut === 'confirme'
          ? `<button class="btn btn-primary" onclick="prestStartCmd('${cmd.id}')" style="margin-top:12px">🚚 Démarrer l'intervention</button>`
          : (isPrest && cmd.statut === 'en_cours'
            ? `<button class="btn btn-success" onclick="prestFinishCmd('${cmd.id}')" style="margin-top:12px">🎉 Marquer comme terminée</button>`
            : ''))) + clientConfirmBtn;
      s(`<div style="padding-bottom:80px;animation:fadeUp .3s ease">
    <div style="background:linear-gradient(180deg,${(p.couleur || '#5BB8F5')}12,var(--bg));padding:18px 16px 22px;border-bottom:1px solid var(--border)">
      <button onclick="selCmdId=null;renderCmdList()" style="background:var(--card);border:none;border-radius:10px;color:var(--text);width:36px;height:36px;font-size:18px;display:flex;align-items:center;justify-content:center;margin-bottom:14px">←</button>
      <div style="display:flex;gap:13px;align-items:center;margin-bottom:13px">
        <div class="avatar" style="width:54px;height:54px;background:${(p.couleur || '#5BB8F5')}22;border:2px solid ${(p.couleur || '#5BB8F5')}55;font-size:26px">${isPrest ? '👤' : (p.emoji || '🔧')}</div>
        <div><div style="font-weight:800;font-size:17px">${counterpartName}</div><div style="color:${(p.couleur || '#5BB8F5')};font-weight:600;font-size:13px">${counterpartMeta}</div></div>
      </div>
      <span style="background:${st.color}22;color:${st.color};font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px">${st.icon} ${st.label}</span>
    </div>
    <div style="padding:16px">
      <div style="background:var(--sand);border:1px solid var(--border);border-radius:16px;padding:16px;margin-bottom:14px">
        <div class="stitle">Service</div>
        <div style="font-weight:800;font-size:16px;margin-bottom:6px">${cmd.service}</div>
        <div style="color:var(--muted);font-size:13px;line-height:1.6">📍 ${cmd.adresse || 'Adresse non renseignée'}<br>📅 ${new Date(cmd.date).toLocaleDateString('fr-FR')} à ${cmd.heure}<br>⏱️ ${cmd.duree} h<br>💰 ${fmt(cmd.total)}</div>
        ${actionBtn}
      </div>
      <div style="background:var(--card);border:1px solid var(--border);border-radius:16px;padding:16px">
        <div class="stitle">Suivi</div>
        ${tl.map(function (step, i) {
        return `<div style="display:flex;gap:12px;position:relative;padding-bottom:${i < tl.length - 1 ? '14' : '0'}px">
          ${i < tl.length - 1 ? '<div class="step-line"></div>' : ''}
          <div class="step-dot" style="background:${step.done ? 'linear-gradient(135deg,#1A8A4A,#2952CC)' : 'var(--sand)'}">${step.done ? '✓' : (i + 1)}</div>
          <div class="step-content"><div style="font-weight:700;color:${step.done ? 'var(--text)' : 'var(--muted)'}">${step.l}</div></div>
        </div>`;
      }).join('')}
      </div>
    </div>
  </div>`);
    }

    function prestAcceptCmd(cmdId) {
      const cmd = CMDS.find(function (c) { return c.id === cmdId; });
      db.collection('commandes').doc(cmdId).set({ statut: 'confirme' }, { merge: true })
        .then(function () {
          showToast('Commande acceptée');
          if (cmd && cmd.clientUid) sendNotification(cmd.clientUid, '✅ Commande acceptée', 'Votre demande "' + (cmd.service || '') + '" a été acceptée');
        })
        .catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }
    function prestStartCmd(cmdId) {
      const cmd = CMDS.find(function (c) { return c.id === cmdId; });
      db.collection('commandes').doc(cmdId).set({ statut: 'en_cours' }, { merge: true })
        .then(function () {
          showToast('Intervention démarrée');
          if (cmd && cmd.clientUid) sendNotification(cmd.clientUid, '🔄 Intervention démarrée', 'Le prestataire est en route pour "' + (cmd.service || '') + '"');
        })
        .catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }
    function prestFinishCmd(cmdId) {
      const cmd = CMDS.find(function (c) { return c.id === cmdId; });
      db.collection('commandes').doc(cmdId).set({ statut: 'termine' }, { merge: true })
        .then(function () {
          showToast('Commande terminée');
          if (cmd && cmd.clientUid) sendNotification(cmd.clientUid, '🎉 Prestation terminée', 'Confirmez la fin de "' + (cmd.service || '') + '" et laissez un avis');
        })
        .catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }

    // ══════════════════════════════════════════════
    //  PROFIL
    // ══════════════════════════════════════════════
    function editProfile() {
      const u = STATE.user || {};
      var old = document.getElementById('edit-profile-modal');
      if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'edit-profile-modal';
      modal.style.cssText = 'align-items:flex-start;padding:0;overflow-y:auto';
      var currentPhoto = u.photoURL || '';
      modal.innerHTML = '<div style="background:var(--bg);width:100%;min-height:100%;padding:24px 20px 40px">'
        + '<div style="display:flex;align-items:center;gap:12px;margin-bottom:24px">'
        + '<button id="edit-back" style="background:var(--card);border:none;border-radius:12px;color:var(--text);font-size:18px;width:40px;height:40px;cursor:pointer">←</button>'
        + '<h2 style="font-size:18px;font-weight:800;color:var(--text)">' + t('edit_profile') + '</h2></div>'
        + '<div class="input-wrap"><label>Photo de profil</label><div style="border:2px dashed var(--border2);border-radius:14px;padding:14px;text-align:center;background:var(--card)"><input id="ep-photo" type="file" accept="image/*" style="display:none"/><div id="ep-photo-preview">' + (currentPhoto ? '<img src="' + currentPhoto + '" style="width:110px;height:110px;object-fit:cover;border-radius:20px;border:1px solid var(--border)"/>' : '<div style="width:110px;height:110px;margin:0 auto;border-radius:20px;background:var(--sand);display:flex;align-items:center;justify-content:center;font-size:42px">' + (u.role === 'prestataire' ? '🔧' : '👤') + '</div>') + '</div><button id="ep-photo-btn" type="button" class="btn btn-outline" style="margin-top:10px">Choisir une photo</button></div></div>'
        + '<div class="input-wrap"><label>' + t('full_name') + '</label><div class="input-field"><input id="ep-nom" type="text" value="' + (u.nom || '') + '"/></div></div>'
        + (u.role === 'prestataire' ? '<div class="input-wrap"><label>' + t('profession') + '</label><div class="input-field"><input id="ep-metier" type="text" value="' + (u.metier || '') + '"/></div></div>'
          + '<div class="input-wrap"><label>' + t('city') + '</label><div class="input-field"><input id="ep-ville" type="text" value="' + (u.ville || '') + '"/></div></div>'
          + '<div class="input-wrap"><label>' + t('phone') + '</label><div class="input-field"><input id="ep-tel" type="tel" value="' + (u.tel || '') + '"/></div></div>'
          + '<div class="input-wrap"><label>Bio</label><div class="input-field"><textarea id="ep-bio" rows="3" style="width:100%;background:transparent;border:none;color:var(--text);outline:none">' + (u.bio || '') + '</textarea></div></div>'
          : '')
        + '<button id="ep-save" class="btn btn-primary" style="margin-top:16px">' + t('save') + '</button>'
        + '</div>';
      document.body.appendChild(modal);
      document.getElementById('edit-back').addEventListener('click', function () { modal.remove(); });
      document.getElementById('ep-photo-btn').addEventListener('click', function () { document.getElementById('ep-photo').click(); });
      document.getElementById('ep-photo').addEventListener('change', async function (ev) {
        var file = (ev.target.files || [])[0];
        if (!file) return;
        if (!file.type || file.type.indexOf('image/') !== 0) { showToast('Choisis une image', 'var(--err)'); return; }
        var prev = document.getElementById('ep-photo-preview');
        var btn = document.getElementById('ep-photo-btn');
        if (prev) prev.innerHTML = '<div style="padding:20px;color:var(--muted);font-size:13px">⏳ Compression...</div>';
        if (btn) btn.disabled = true;
        try {
          var compressed = await compressImageFile(file, { maxWidth: 400, maxHeight: 400, targetBytes: 150000, minQuality: 0.3 });
          if (compressed.length > 200000) {
            var imgEl = await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = compressed; });
            var c2 = document.createElement('canvas');
            c2.width = Math.min(200, imgEl.width);
            c2.height = Math.round(imgEl.height * c2.width / imgEl.width);
            c2.getContext('2d').drawImage(imgEl, 0, 0, c2.width, c2.height);
            var q = 0.5; var out = c2.toDataURL('image/jpeg', q);
            while (out.length > 200000 && q > 0.2) { q -= 0.07; out = c2.toDataURL('image/jpeg', q); }
            compressed = out;
          }
          currentPhoto = compressed;
          if (prev) prev.innerHTML = '<img src="' + currentPhoto + '" style="width:110px;height:110px;object-fit:cover;border-radius:20px;border:1px solid var(--border)"/>';
        } catch (e) {
          showToast('Impossible de traiter cette image.', 'var(--err)');
          if (prev) prev.innerHTML = '';
        }
        if (btn) btn.disabled = false;
      });
      document.getElementById('ep-save').addEventListener('click', async function () {
        var nom = document.getElementById('ep-nom').value.trim();
        if (!nom) { showToast('Le nom est obligatoire', 'var(--err)'); return; }
        var saveBtn = document.getElementById('ep-save');
        if (saveBtn) { saveBtn.textContent = 'Enregistrement...'; saveBtn.disabled = true; }
        try {
          var photo = currentPhoto || '';
          if (photo && photo.length > 200000) {
            showToast('Image trop grande, compression supplémentaire...', 'var(--warn)');
            var imgEl2 = await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = photo; });
            var c3 = document.createElement('canvas');
            c3.width = Math.min(200, imgEl2.width);
            c3.height = Math.round(imgEl2.height * c3.width / imgEl2.width);
            c3.getContext('2d').drawImage(imgEl2, 0, 0, c3.width, c3.height);
            var q2 = 0.5; var out2 = c3.toDataURL('image/jpeg', q2);
            while (out2.length > 200000 && q2 > 0.15) { q2 -= 0.07; out2 = c3.toDataURL('image/jpeg', q2); }
            photo = out2;
          }
          var updates = { nom: nom, photoURL: photo };
          if (u.role === 'prestataire') {
            updates.metier = (document.getElementById('ep-metier') || {}).value || u.metier || '';
            updates.ville = (document.getElementById('ep-ville') || {}).value || u.ville || '';
            updates.tel = (document.getElementById('ep-tel') || {}).value || u.tel || '';
            updates.bio = (document.getElementById('ep-bio') || {}).value || u.bio || '';
          }
          await db.collection('users').doc(u.uid).set(updates, { merge: true });
          Object.assign(STATE.user, updates);
          PRESTS = PRESTS.map(function (p) { return String(p.id) === String(u.uid) ? Object.assign({}, p, updates) : p; });
          showToast(APP_LANG === 'en' ? 'Profile updated' : 'Profil mis à jour');
          modal.remove();
          renderProfile();
        } catch (e) {
          showToast('Erreur: ' + e.message, 'var(--err)');
          if (saveBtn) { saveBtn.textContent = t('save'); saveBtn.disabled = false; }
        }
      });
    }

    function showSecurityModal() {
      var old = document.getElementById('security-modal');
      if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'security-modal';
      modal.style.cssText = 'align-items:flex-start;padding:0;overflow-y:auto';
      modal.innerHTML = '<div style="background:var(--bg);width:100%;min-height:100%;padding:24px 20px 40px">'
        + '<div style="display:flex;align-items:center;gap:12px;margin-bottom:24px">'
        + '<button id="sec-back" style="background:var(--card);border:none;border-radius:12px;color:var(--text);font-size:18px;width:40px;height:40px;cursor:pointer">←</button>'
        + '<h2 style="font-size:18px;font-weight:800;color:var(--text)">Sécurité</h2></div>'
        + '<div class="input-wrap"><label>Nouveau mot de passe</label><div class="input-field" style="display:flex;align-items:center"><input id="sec-pass" type="password" placeholder="Minimum 6 caractères" style="flex:1"/><button type="button" id="sec-eye" style="background:none;border:none;cursor:pointer;font-size:18px;padding:0 8px;color:var(--muted)">👁️</button></div></div>'
        + '<button id="sec-save" class="btn btn-primary" style="margin-top:16px">Changer le mot de passe</button>'
        + '</div>';
      document.body.appendChild(modal);
      document.getElementById('sec-back').addEventListener('click', function () { modal.remove(); });
      document.getElementById('sec-eye').addEventListener('click', function () {
        var inp = document.getElementById('sec-pass');
        inp.type = inp.type === 'password' ? 'text' : 'password';
        this.innerHTML = inp.type === 'password' ? '👁️' : '🙈';
      });
      document.getElementById('sec-save').addEventListener('click', function () {
        var pass = document.getElementById('sec-pass').value.trim();
        if (pass.length < 6) { showToast('Minimum 6 caractères', 'var(--err)'); return; }
        var cu = auth.currentUser;
        if (!cu) { showToast('Session expirée, reconnecte-toi', 'var(--err)'); return; }
        cu.updatePassword(pass)
          .then(function () { showToast('✅ Mot de passe modifié !'); modal.remove(); })
          .catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
      });
    }

    function openAccountDeletionPage() {
  window.location.href = 'delete-account.html';
}
function renderProfile() {
      const u = STATE.user || {};
      if (u.role === 'prestataire') {
        const myItems = PRODUCTS.filter(function (it) { return String(it.ownerUid) === String(u.uid); });
        const tabs = [
          { id: 'gestion', label: t('management_tab') },
          { id: 'profil', label: t('my_profile') },
          { id: 'activites', label: t('my_activities_tab') },
          { id: 'stats', label: '📊 Stats' }
        ];
        let content = '';
        if (prestMgmtTab === 'gestion') {
          const pending = CMDS.filter(function (c) { return ['en_attente', 'confirme', 'en_cours'].includes(c.statut); }).length;
          content = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div class="card"><div style="font-size:12px;color:var(--muted)">${t('received_orders')}</div><div style="font-size:24px;font-weight:800;margin-top:6px">${CMDS.length}</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted)">${t('pending_ongoing')}</div><div style="font-size:24px;font-weight:800;margin-top:6px">${pending}</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted)">${t('published_activities')}</div><div style="font-size:24px;font-weight:800;margin-top:6px">${myItems.length}</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted)">${t('status_label')}</div><div style="font-size:20px;font-weight:800;margin-top:6px;color:${u.online ? 'var(--ok)' : 'var(--muted)'}">${u.online ? APP_LANG === 'en' ? 'Online' : 'En ligne' : APP_LANG === 'en' ? 'Offline' : 'Hors ligne'}</div></div>
      </div>
      <div class="card">
        <div class="stitle">${t('quick_actions')}</div>
        <button class="btn btn-primary" onclick="prestMgmtTab='activites'; renderProfile()" style="margin-bottom:10px">➕ ${t('publish_activity')}</button>
        <button class="btn btn-outline" onclick="goTab('cmds')" style="margin-bottom:10px">📦 ${t('view_orders')}</button>
        <button class="btn btn-outline" onclick="goTab('msgs')">💬 ${t('view_messages')}</button>
      </div>`;
        } else if (prestMgmtTab === 'profil') {
          content = `<div class="card" style="margin-bottom:16px">
        <div class="stitle">${t('my_pro_profile')}</div>
        <div style="display:grid;gap:12px">
          <div><div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase">${t('name_label')}</div><div style="margin-top:4px">${u.nom || ''}</div></div>
          <div><div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase">${t('job_label')}</div><div style="margin-top:4px">${u.metier || ''}</div></div>
          <div><div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase">${t('city')}</div><div style="margin-top:4px">${u.ville || ''}</div></div>
          <div><div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase">${t('phone')}</div><div style="margin-top:4px">${u.tel || ''}</div></div>
          <div><div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase">${t('gps_position')}</div><div style="margin-top:4px;color:var(--text2)">${(typeof u.lat === 'number' && typeof u.lng === 'number') ? (u.lat.toFixed(5) + ', ' + u.lng.toFixed(5)) : t('not_defined')}</div></div>
          <div><div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase">${t('bio_label')}</div><div style="margin-top:4px;color:var(--text2)">${u.bio || t('no_bio')}</div></div>
        </div>
        <div style="display:flex;gap:10px;margin-top:16px">
          <button class="btn btn-primary" onclick="editProfile()">✏️ ${t('edit_profile')}</button>
          <button class="btn btn-outline" onclick="setPrestGeoFromDevice()">📍 ${t('my_location')}</button>
        </div>
      </div>`;
        } else if (prestMgmtTab === 'stats') {
          content = '<div id="stats-content"><div style="text-align:center;padding:40px 0;color:var(--muted)"><div style="font-size:36px;margin-bottom:10px">⏳</div>Chargement des statistiques...</div></div>';
          setTimeout(async function () {
            var html = await renderStatsContent();
            var el = document.getElementById('stats-content');
            if (el) el.innerHTML = html;
          }, 0);
        } else {
          // Trigger portfolio load if not yet loaded for this user
          if (PORTFOLIO_OWNER_UID !== u.uid) {
            loadPortfolioForPrest(u.uid).then(function () { if (prestMgmtTab === 'activites') renderProfile(); });
          }
          content = `<div class="card" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div>
            <div class="stitle" style="margin-bottom:4px">${t('my_activities_services')}</div>
            <div style="color:var(--muted);font-size:12px">${t('publish_activities_text')}</div>
          </div>
          <button class="btn-ghost" onclick="openPortfolioModal()">+ Réalisation</button>
        </div>
        ${(PORTFOLIO_OWNER_UID === u.uid && PORTFOLIO.length) ? `<div class="stitle" style="margin-bottom:10px">Portfolio photos</div><div class="portfolio-grid" style="margin-bottom:14px">${PORTFOLIO.map(function (it) { return `<div class="portfolio-item"><img class="portfolio-img" src="${it.photoBase64}" onclick="openImageZoom('${it.photoBase64}')"/><div style="padding:8px"><div style="font-weight:700;font-size:11px">${it.titre}</div><div style="display:flex;gap:6px;margin-top:6px"><button onclick="openPortfolioModal('${it.id}')" style="flex:1;padding:5px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:10px;font-weight:700">✏️</button><button onclick="deletePortfolioItem('${it.id}')" style="flex:1;padding:5px;border-radius:8px;border:1px solid rgba(239,68,68,.3);background:transparent;color:var(--err);font-size:10px;font-weight:700">🗑️</button></div></div></div>`; }).join('')}</div>` : ''}
        <div style="display:flex;gap:8px;margin-bottom:12px"><button class="btn-ghost" onclick="openPortfolioModal()">+ Photo</button><button class="btn-ghost" onclick="openProductModal()">+ Service</button></div>
        ${myItems.length ? myItems.map(function (it) {
            return `<div style="border:1px solid var(--border);border-radius:16px;padding:14px;margin-bottom:10px;background:var(--sand)">
            ${it.photoBase64 ? `<img src="${it.photoBase64}" style="width:100%;height:160px;object-fit:cover;border-radius:12px;margin-bottom:10px;border:1px solid var(--border)"/>` : ''}
            <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
              <div>
                <div style="font-weight:800;font-size:14px">${it.title}</div>
                ${it.comment ? `<div style="font-size:12px;color:var(--muted);margin-top:4px">${it.comment}</div>` : ''}
              </div>
              <div style="font-weight:800;color:var(--accent)">${it.price ? fmt(it.price) : t('on_quote')}</div>
            </div>
            <div style="color:var(--text2);font-size:12px;line-height:1.6;margin-top:8px">${it.description || t('no_description')}</div>
            <div style="display:flex;gap:10px;margin-top:12px">
              <button class="btn btn-outline" onclick="openProductModal('${it.id}')" style="padding:10px 14px">Modifier</button>
              <button class="btn btn-danger" onclick="deleteProduct('${it.id}')" style="padding:10px 14px">Supprimer</button>
            </div>
          </div>`;
          }).join('') : `<div style="text-align:center;padding:24px 10px;color:var(--muted)">${t('no_activity_yet')}</div>`}
      </div>`;
        }
        s(`<div style="padding:22px 16px 80px;animation:fadeUp .4s ease">${langSwitchHTML()}${verificationBannerHTML()}
      <div onclick="handleLogoTap()" style="cursor:default;user-select:none;text-align:right;font-size:15px;font-weight:800;letter-spacing:-.5px;opacity:.4;margin-bottom:8px"><span style="color:#1A8A4A">K</span>one<span style="color:#5BB8F5">K</span>t</div>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px">
        <div style="width:68px;height:68px;border-radius:20px;background:linear-gradient(135deg,var(--accent),var(--gold));display:flex;align-items:center;justify-content:center;font-size:32px;overflow:hidden">${u.photoURL ? `<img src="${u.photoURL}" style="width:100%;height:100%;object-fit:cover"/>` : '🔧'}</div>
        <div style="flex:1">
          <div style="font-size:22px;font-weight:800">${u.nom || 'Mon activité'}</div>
          <div style="color:var(--muted);font-size:13px">${u.metier || 'Prestataire'} • ${u.ville || 'Cameroun'}</div>
          <div style="margin-top:6px"><span class="chip ${u.online ? 'chip-ok' : 'chip-gold'}">${u.online ? t('online_status') : t('offline_status')}</span></div>
        </div>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:16px">
        ${tabs.map(function (t) { return `<button onclick="prestMgmtTab='${t.id}'; renderProfile()" style="flex:1;padding:10px;border-radius:12px;border:1.5px solid ${prestMgmtTab === t.id ? 'var(--accent)' : 'var(--border)'};background:${prestMgmtTab === t.id ? 'rgba(91,184,245,.12)' : 'transparent'};color:${prestMgmtTab === t.id ? 'var(--accent)' : 'var(--muted)'};font-weight:700;font-size:12px">${t.label}</button>`; }).join('')}
      </div>
      ${content}
      ${(u.roles && u.roles.length > 1) ? `<button class="btn btn-outline" onclick="showRoleChooser(STATE.user.roles)" style="margin-bottom:10px">🔄 ${t('switch_profile')}</button>` : ``}
      <button class="btn btn-outline" onclick="openAccountDeletionPage()" style="margin-bottom:10px">Supprimer mon compte</button>
      ${legalLinksHTML()}
      <button class="btn btn-outline" onclick="logout()">${t('logout')}</button>
    </div>`);
        return;
      }
      s(`<div style="padding:28px 20px 80px;animation:fadeUp .4s ease">${langSwitchHTML()}${verificationBannerHTML()}
    <div style="text-align:center;margin-bottom:28px">
      <div style="width:80px;height:80px;border-radius:24px;background:linear-gradient(135deg,var(--accent),var(--gold));display:flex;align-items:center;justify-content:center;font-size:40px;margin:0 auto 14px;box-shadow:0 8px 24px #FF6B2B44;overflow:hidden">${u.photoURL ? `<img src="${u.photoURL}" style="width:100%;height:100%;object-fit:cover"/>` : '👤'}</div>
      <h2 style="font-size:22px;font-weight:800">${u.nom || 'Mon profil'}</h2>
      <p style="color:var(--muted);font-size:13px;margin-top:4px">${u.email || ''}</p>
      <span style="background:#3B82F622;color:#3B82F6;font-size:12px;font-weight:700;padding:4px 12px;border-radius:20px;display:inline-block;margin-top:8px">👤 Visiteur</span>
    </div>
    <div style="background:var(--card);border:1px solid var(--border);border-radius:16px;overflow:hidden;margin-bottom:16px">
      ${[{ i: '👤', l: 'Modifier mon profil', fn: 'editProfile()' }, { i: '🔔', l: 'Notifications', fn: 'showToast(\'Notifications activées ✓\')' }, { i: '🌐', l: APP_LANG === 'en' ? 'Language' : 'Langue', fn: 'showLanguageModal()' }, { i: '🔒', l: 'Sécurité & confidentialité', fn: 'showSecurityModal()' }, { i: 'X', l: 'Supprimer mon compte', fn: 'openAccountDeletionPage()' }, { i: '❓', l: 'Aide & support', fn: 'showToast(\'Support : konekt.cm@gmail.com\')' }].map((item, j, arr) => `<div onclick="${item.fn}" style="display:flex;align-items:center;gap:14px;padding:14px 16px;${j < arr.length - 1 ? 'border-bottom:1px solid var(--border)' : ''}cursor:pointer" onmouseenter="this.style.background='var(--surface)'" onmouseleave="this.style.background=''"><span style="font-size:20px">${item.i}</span><span style="font-size:14px;font-weight:600;flex:1">${item.l}</span><span style="color:var(--muted)">›</span></div>`).join('')}
    </div>
    ${(u.roles && u.roles.length > 1) ? `<button class="btn btn-outline" onclick="showRoleChooser(STATE.user.roles)" style="margin-bottom:10px">🔄 ${t('switch_profile')}</button>` : ``}
    <button class="btn btn-outline" onclick="openAccountDeletionPage()" style="margin-bottom:10px">Supprimer mon compte</button>
      ${legalLinksHTML()}
      <button class="btn btn-outline" onclick="logout()">${t('logout')}</button>
  </div>`);
    }

    function openProductModal(productId) {
      var item = PRODUCTS.find(function (it) { return String(it.id) === String(productId); }) || null;
      var old = document.getElementById('product-modal'); if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'product-modal';
      modal.style.cssText = 'align-items:flex-start;padding:0;overflow-y:auto';
      modal.innerHTML = '<div style="background:var(--bg);width:100%;min-height:100%;padding:24px 20px 40px">'
        + '<div style="display:flex;align-items:center;gap:12px;margin-bottom:24px">'
        + '<button id="prod-back" style="background:var(--card);border:none;border-radius:12px;color:var(--text);font-size:18px;width:40px;height:40px;cursor:pointer">←</button>'
        + '<h2 style="font-size:18px;font-weight:800;color:var(--text)">' + (item ? 'Modifier' : 'Nouvelle') + ' activité</h2></div>'
        + '<div class="input-wrap"><label>Titre</label><div class="input-field"><input id="prod-title" type="text" value="' + (item ? item.title : '') + '" placeholder="Ex: Pose de carrelage"/></div></div>'
        + '<div class="input-wrap"><label>Prix</label><div class="input-field"><input id="prod-price" type="number" value="' + (item ? item.price : '') + '" placeholder="Ex: 15000"/></div></div>'
        + '<div class="input-wrap"><label>Commentaire court</label><div class="input-field"><input id="prod-comment" type="text" value="' + (item ? item.comment : '') + '" placeholder="Ex: Devis gratuit"/></div></div>'
        + '<div class="input-wrap"><label>Description</label><div class="input-field"><textarea id="prod-desc" rows="4" style="width:100%;background:transparent;border:none;color:var(--text);outline:none">' + (item ? item.description : '') + '</textarea></div></div>'
        + '<div class="input-wrap"><label>Photo</label><div style="border:2px dashed var(--border2);border-radius:14px;padding:14px;text-align:center;background:var(--card)"><input id="prod-photo" type="file" accept="image/*" style="display:none"/><div id="prod-photo-preview"></div><button id="prod-photo-btn" type="button" class="btn btn-outline" style="margin-top:10px">Choisir une photo</button></div></div>'
        + '<button id="prod-save" class="btn btn-primary" style="margin-top:16px">Enregistrer</button>'
        + '</div>';
      document.body.appendChild(modal);
      var currentPhoto = item && item.photoBase64 ? item.photoBase64 : '';
      var preview = document.getElementById('prod-photo-preview');
      preview.innerHTML = currentPhoto ? '<img src="' + currentPhoto + '" style="width:100%;max-height:180px;object-fit:cover;border-radius:12px;border:1px solid var(--border)"/>' : '<div style="color:var(--muted);font-size:12px">Aucune photo sélectionnée</div>';
      document.getElementById('prod-back').onclick = function () { modal.remove(); };
      document.getElementById('prod-photo-btn').onclick = function () { document.getElementById('prod-photo').click(); };
      document.getElementById('prod-photo').onchange = async function (e) {
        var file = (e.target.files || [])[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { showToast('Choisis une image', 'var(--err)'); return; }
        try {
          currentPhoto = await compressImageFile(file, { maxWidth: 1280, maxHeight: 1280, targetBytes: 700000 });
          preview.innerHTML = '<img src="' + currentPhoto + '" style="width:100%;max-height:180px;object-fit:cover;border-radius:12px;border:1px solid var(--border)"/>';
        } catch (err) {
          showToast('Image impossible à traiter', 'var(--err)');
          console.error(err);
        }
      };
      document.getElementById('prod-save').onclick = function () {
        var title = document.getElementById('prod-title').value.trim();
        var price = Number(document.getElementById('prod-price').value || 0);
        var comment = document.getElementById('prod-comment').value.trim();
        var description = document.getElementById('prod-desc').value.trim();
        if (!title) { showToast('Le titre est obligatoire', 'var(--err)'); return; }
        var payload = { ownerUid: STATE.user.uid, title: title, price: price, comment: comment, description: description, photoBase64: currentPhoto || '', createdAt: firebase.firestore.FieldValue.serverTimestamp() };
        var ref = item ? db.collection('products').doc(item.id) : db.collection('products').doc();
        ref.set(payload, { merge: true }).then(function () { showToast(item ? 'Activité modifiée' : 'Activité publiée'); modal.remove(); })
          .catch(function (e) {
            const msg = (e && e.message || '');
            if (msg.includes('photoBase64') || msg.includes('longer than')) {
              showToast('Image trop lourde. Essaie une photo plus légère.', 'var(--err)');
            } else {
              showToast('Erreur: ' + e.message, 'var(--err)');
            }
          });
      };
    }
    function deleteProduct(productId) {
      if (!confirm('Supprimer cette activité ?')) return;
      db.collection('products').doc(productId).delete()
        .then(function () { showToast('Activité supprimée'); })
        .catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }

    // ══════════════════════════════════════════════
    //  NOTIFICATIONS IN-APP
    // ══════════════════════════════════════════════
    function sendNotification(uid, title, body) {
      if (!uid) return;
      db.collection('notifications').add({
        uid: uid, title: title, body: body, lu: false,
        creeLe: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(function () { });
    }
    function markAllNotifsRead() {
      NOTIFICATIONS.forEach(function (n) {
        db.collection('notifications').doc(n.id).update({ lu: true }).catch(function () { });
      });
      NOTIFICATIONS = [];
      if (STATE.screen === 'app' && STATE.user && !STATE._adminMode) setNav(true, STATE.tab);
    }

    // ══════════════════════════════════════════════
    //  RÉPONSE AUX AVIS
    // ══════════════════════════════════════════════
    function repondreAvis(reviewId) {
      var existing = document.getElementById('reply-form-' + reviewId);
      if (existing) { existing.remove(); return; }
      var parent = document.getElementById('review-card-' + reviewId);
      if (!parent) return;
      var existingReponse = '';
      var rev = REVIEWS.find(function (r) { return r.id === reviewId; });
      if (rev && rev.reponse) existingReponse = rev.reponse;
      var form = document.createElement('div');
      form.id = 'reply-form-' + reviewId;
      form.style.cssText = 'margin-top:10px;padding:10px;background:var(--sand);border-radius:12px;border:1px solid var(--border)';
      form.innerHTML = '<textarea id="reply-inp-' + reviewId + '" placeholder="Votre réponse au client..." rows="3" style="width:100%;background:transparent;border:none;color:var(--text);font-size:13px;outline:none;resize:none;font-family:\'Plus Jakarta Sans\',sans-serif">' + existingReponse + '</textarea>'
        + '<div style="display:flex;gap:8px;margin-top:8px">'
        + '<button onclick="sauvegarderReponseAvis(\'' + reviewId + '\')" style="flex:1;padding:9px;border-radius:10px;background:linear-gradient(135deg,#1A8A4A,#2952CC);color:#fff;border:none;font-weight:700;font-size:12px;cursor:pointer">Publier</button>'
        + '<button onclick="document.getElementById(\'reply-form-' + reviewId + '\').remove()" style="padding:9px 14px;border-radius:10px;background:transparent;color:var(--muted);border:1px solid var(--border);font-size:12px;cursor:pointer">Annuler</button>'
        + '</div>';
      parent.appendChild(form);
    }
    function sauvegarderReponseAvis(reviewId) {
      var inp = document.getElementById('reply-inp-' + reviewId);
      if (!inp) return;
      var texte = inp.value.trim();
      if (!texte) { showToast('Écris une réponse', 'var(--err)'); return; }
      db.collection('reviews').doc(reviewId).update({
        reponse: texte,
        reponduLe: firebase.firestore.FieldValue.serverTimestamp(),
        reponduPar: (STATE.user || {}).nom || 'Prestataire'
      }).then(function () {
        showToast('Réponse publiée');
        var form = document.getElementById('reply-form-' + reviewId);
        if (form) form.remove();
        renderPrestDetail();
      }).catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }

    // ══════════════════════════════════════════════
    //  PORTFOLIO PRESTATAIRE
    // ══════════════════════════════════════════════
    async function loadPortfolioForPrest(uid) {
      PORTFOLIO_OWNER_UID = String(uid);
      PORTFOLIO = [];
      try {
        var snap = await db.collection('users').doc(String(uid)).collection('portfolio').orderBy('creeLe', 'desc').get();
        PORTFOLIO = snap.docs.map(function (doc) {
          var d = doc.data() || {};
          return { id: doc.id, uid: uid, titre: d.titre || '', description: d.description || '', photoBase64: d.photoBase64 || '' };
        });
      } catch (e) { console.error('Portfolio load error', e); }
    }
    function openPortfolioModal(portfolioId) {
      var item = portfolioId ? PORTFOLIO.find(function (it) { return it.id === portfolioId; }) : null;
      var old = document.getElementById('portfolio-modal'); if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'portfolio-modal';
      modal.style.cssText = 'align-items:flex-start;padding:0;overflow-y:auto';
      var currentPhoto = item ? item.photoBase64 : '';
      modal.innerHTML = '<div style="background:var(--bg);width:100%;min-height:100%;padding:24px 20px 40px">'
        + '<div style="display:flex;align-items:center;gap:12px;margin-bottom:24px">'
        + '<button id="pf-back" style="background:var(--card);border:none;border-radius:12px;color:var(--text);font-size:18px;width:40px;height:40px;cursor:pointer">←</button>'
        + '<h2 style="font-size:18px;font-weight:800;color:var(--text)">' + (item ? 'Modifier la réalisation' : 'Ajouter une réalisation') + '</h2></div>'
        + '<div class="input-wrap"><label>Photo</label><div style="border:2px dashed var(--border2);border-radius:14px;padding:14px;text-align:center;background:var(--card)"><input id="pf-photo" type="file" accept="image/*" style="display:none"/><div id="pf-photo-preview">' + (currentPhoto ? '<img src="' + currentPhoto + '" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px"/>' : '<div style="padding:20px;color:var(--muted);font-size:12px">Aucune photo sélectionnée</div>') + '</div><button id="pf-photo-btn" type="button" class="btn btn-outline" style="margin-top:10px">Choisir une photo</button></div></div>'
        + '<div class="input-wrap"><label>Titre</label><div class="input-field"><input id="pf-titre" type="text" value="' + (item ? item.titre : '') + '" placeholder="Ex: Installation tableau électrique"/></div></div>'
        + '<div class="input-wrap"><label>Description</label><div class="input-field"><textarea id="pf-desc" rows="3" style="width:100%;background:transparent;border:none;color:var(--text);outline:none;font-family:\'Plus Jakarta Sans\',sans-serif">' + (item ? item.description : '') + '</textarea></div></div>'
        + '<button id="pf-save" class="btn btn-primary" style="margin-top:16px">Enregistrer</button>'
        + '</div>';
      document.body.appendChild(modal);
      document.getElementById('pf-back').onclick = function () { modal.remove(); };
      document.getElementById('pf-photo-btn').onclick = function () { document.getElementById('pf-photo').click(); };
      document.getElementById('pf-photo').onchange = async function (e) {
        var file = (e.target.files || [])[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { showToast('Choisis une image', 'var(--err)'); return; }
        try {
          currentPhoto = await compressImageFile(file, { maxWidth: 1280, maxHeight: 1280, targetBytes: 300000 });
          document.getElementById('pf-photo-preview').innerHTML = '<img src="' + currentPhoto + '" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px"/>';
        } catch (err) { showToast('Image impossible à traiter', 'var(--err)'); }
      };
      document.getElementById('pf-save').onclick = function () {
        var titre = document.getElementById('pf-titre').value.trim();
        var description = document.getElementById('pf-desc').value.trim();
        if (!titre) { showToast('Le titre est obligatoire', 'var(--err)'); return; }
        if (!currentPhoto) { showToast('Ajoute une photo', 'var(--err)'); return; }
        var uid = (STATE.user || {}).uid; if (!uid) return;
        var payload = { titre: titre, description: description, photoBase64: currentPhoto, creeLe: firebase.firestore.FieldValue.serverTimestamp() };
        var ref = item ? db.collection('users').doc(uid).collection('portfolio').doc(item.id) : db.collection('users').doc(uid).collection('portfolio').doc();
        ref.set(payload, { merge: true }).then(function () {
          showToast(item ? 'Réalisation modifiée' : 'Réalisation ajoutée');
          modal.remove();
          loadPortfolioForPrest(uid).then(function () { renderProfile(); });
        }).catch(function (e) {
          if ((e.message || '').includes('longer than')) showToast('Photo trop lourde', 'var(--err)');
          else showToast('Erreur: ' + e.message, 'var(--err)');
        });
      };
    }
    function deletePortfolioItem(portfolioId) {
      if (!confirm('Supprimer cette réalisation ?')) return;
      var uid = (STATE.user || {}).uid;
      db.collection('users').doc(uid).collection('portfolio').doc(portfolioId).delete()
        .then(function () {
          showToast('Réalisation supprimée');
          PORTFOLIO = PORTFOLIO.filter(function (it) { return it.id !== portfolioId; });
          renderProfile();
        }).catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }

    // ══════════════════════════════════════════════
    //  DEVIS
    // ══════════════════════════════════════════════
    function openDevisModal(convId) {
      var old = document.getElementById('devis-modal'); if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'devis-modal';
      modal.style.cssText = 'align-items:flex-end;justify-content:center';
      modal.innerHTML = '<div class="modal-sheet" style="padding:0 0 28px">'
        + '<div class="modal-handle"></div>'
        + '<div style="padding:18px 16px 4px">'
        + '<div style="font-size:20px;font-weight:800;margin-bottom:14px">📋 Envoyer un devis</div>'
        + '<div class="input-wrap"><label>Service</label><div class="input-field"><input id="dv-service" type="text" placeholder="Ex: Installation tableau électrique"/></div></div>'
        + '<div class="input-wrap"><label>Description</label><div class="input-field"><textarea id="dv-desc" rows="2" style="width:100%;background:transparent;border:none;color:var(--text);outline:none;font-family:\'Plus Jakarta Sans\',sans-serif" placeholder="Détails de la prestation..."></textarea></div></div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
        + '<div class="input-wrap"><label>Prix (FCFA)</label><div class="input-field"><input id="dv-prix" type="number" placeholder="25000"/></div></div>'
        + '<div class="input-wrap"><label>Délai</label><div class="input-field"><input id="dv-delai" type="text" placeholder="Ex: 2 jours"/></div></div>'
        + '</div>'
        + '<div class="input-wrap"><label>Valable jusqu\'au</label><div class="input-field"><input id="dv-valid" type="date"/></div></div>'
        + '<button id="dv-send" class="btn btn-primary" style="margin-top:4px">Envoyer le devis</button>'
        + '</div></div>';
      document.body.appendChild(modal);
      modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
      document.getElementById('dv-send').onclick = function () {
        var service = document.getElementById('dv-service').value.trim();
        var description = document.getElementById('dv-desc').value.trim();
        var prix = Number(document.getElementById('dv-prix').value || 0);
        var delai = document.getElementById('dv-delai').value.trim();
        var validJusqu = document.getElementById('dv-valid').value;
        if (!service) { showToast('Renseigne le service', 'var(--err)'); return; }
        if (!prix) { showToast('Renseigne le prix', 'var(--err)'); return; }
        sendDevis(convId, { service, description, prix, delai, validJusqu });
        modal.remove();
      };
    }
    function sendDevis(convId, data) {
      var u = STATE.user || {};
      var devisId = 'DV-' + Date.now();
      var nowTxt = now();
      var conv = CONVS.find(function (c) { return c.id == convId; }) || {};
      var otherUid = conv.prestId === u.uid ? (conv.clientUid || '') : (conv.prestId || '');
      // Save to devis subcollection
      db.collection('conversations').doc(convId).collection('devis').doc(devisId).set({
        id: devisId, service: data.service, description: data.description || '', prix: data.prix,
        delai: data.delai || '', validJusqu: data.validJusqu || '',
        prestataireUid: u.uid, prestataireNom: u.nom || 'Prestataire',
        statut: 'en_attente', creeLe: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(function () { });
      // Send as special message
      var devisData = { service: data.service, description: data.description || '', prix: data.prix, delai: data.delai || '', validJusqu: data.validJusqu || '', statut: 'en_attente' };
      db.collection('conversations').doc(convId).set({
        lastText: '📋 Devis: ' + data.service + ' — ' + fmt(data.prix),
        lastTime: nowTxt, lastSenderUid: u.uid || '',
        unreadBy: otherUid ? { [otherUid]: 1 } : {}
      }, { merge: true }).then(function () {
        return db.collection('conversations').doc(convId).collection('messages').add({
          text: '📋 Devis: ' + data.service, type: 'devis', devisId: devisId, devisData: devisData,
          from: u.uid, senderNom: u.nom || 'Prestataire', time: nowTxt,
          creeLe: firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () {
        if (otherUid) sendNotification(otherUid, '📋 Devis reçu', data.service + ' — ' + fmt(data.prix));
        showToast('Devis envoyé');
      }).catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }
    function accepterDevis(devisId, convId, devisDataStr) {
      if (!confirm('Accepter ce devis et créer une commande ?')) return;
      var devisData = {};
      try { devisData = typeof devisDataStr === 'string' ? JSON.parse(devisDataStr.replace(/&quot;/g, '"')) : devisDataStr; } catch (e) { }
      db.collection('conversations').doc(convId).collection('devis').doc(devisId).update({ statut: 'accepte' }).catch(function () { });
      db.collection('conversations').doc(convId).collection('messages').where('devisId', '==', devisId).get().then(function (snap) {
        snap.docs.forEach(function (doc) { doc.ref.update({ 'devisData.statut': 'accepte' }); });
      }).catch(function () { });
      var conv = CONVS.find(function (c) { return c.id == convId; }) || {};
      var u = STATE.user || {};
      var cmdId = 'CMD-' + Date.now();
      var today = new Date().toISOString().slice(0, 10);
      db.collection('commandes').doc(cmdId).set({
        id: cmdId, prestId: conv.prestId || '', prestataireUid: conv.prestId || '',
        clientUid: u.uid || '', clientNom: u.nom || 'Client', clientEmail: u.email || '',
        statut: 'en_attente', service: devisData.service || '', adresse: '', date: today,
        heure: '08:00', duree: 1, total: Number(devisData.prix || 0), cree: today, devisId: devisId
      }, { merge: true }).then(function () {
        showToast('Devis accepté — commande créée !');
        if (conv.prestId) sendNotification(conv.prestId, '✅ Devis accepté', (devisData.service || 'Devis') + ' accepté par ' + (u.nom || 'Client'));
        goTab('cmds');
      }).catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }
    function refuserDevis(devisId, convId) {
      if (!confirm('Refuser ce devis ?')) return;
      db.collection('conversations').doc(convId).collection('devis').doc(devisId).update({ statut: 'refuse' }).catch(function () { });
      db.collection('conversations').doc(convId).collection('messages').where('devisId', '==', devisId).get().then(function (snap) {
        snap.docs.forEach(function (doc) { doc.ref.update({ 'devisData.statut': 'refuse' }); });
      }).catch(function () { });
      showToast('Devis refusé');
      var conv = CONVS.find(function (c) { return c.id == convId; }) || {};
      if (conv.prestId) sendNotification(conv.prestId, '❌ Devis refusé', 'Le client a refusé votre devis');
    }

    // ══════════════════════════════════════════════
    //  CONFIRMATION FIN DE PRESTATION (client)
    // ══════════════════════════════════════════════
    function clientConfirmFin(cmdId) {
      if (!confirm('Confirmer que la prestation est bien terminée ?')) return;
      db.collection('commandes').doc(cmdId).update({ clientConfirme: true }).then(function () {
        showToast('Prestation confirmée !');
        var cmd = CMDS.find(function (c) { return c.id === cmdId; });
        if (cmd && cmd.prestId) sendNotification(cmd.prestId, '👍 Prestation confirmée', 'Le client a confirmé la fin de "' + (cmd.service || '') + '"');
        // Propose leaving a review
        setTimeout(function () {
          var cmd2 = CMDS.find(function (c) { return c.id === cmdId; });
          if (cmd2) {
            var p = prest(cmd2.prestId);
            if (p && canCurrentUserReview(p.id)) {
              STATE.selPrest = p;
              STATE.tab = 'home';
              renderApp();
              setTimeout(function () { openAvisTab(); }, 300);
            }
          }
        }, 800);
      }).catch(function (e) { showToast('Erreur: ' + e.message, 'var(--err)'); });
    }

    // ══════════════════════════════════════════════
    //  STATISTIQUES PRESTATAIRE
    // ══════════════════════════════════════════════
    async function renderStatsContent() {
      const u = STATE.user || {};
      const uid = u.uid;
      // Fetch views from Firestore
      var views = Number(u.views || 0);
      try {
        var udoc = await db.collection('users').doc(uid).get();
        views = Number((udoc.data() || {}).views || 0);
      } catch (e) { }
      // Stats from local data
      const myReviews = REVIEWS.filter(function (r) { return String(r.prestId) === String(uid); });
      const avgNote = myReviews.length ? (myReviews.reduce(function (a, r) { return a + (Number(r.note) || 0); }, 0) / myReviews.length).toFixed(1) : '—';
      const convWithReply = CONVS.filter(function (cv) {
        return cv.msgs && cv.msgs.some(function (m) { return m.from === 'me'; });
      }).length;
      const responseRate = CONVS.length ? Math.round((convWithReply / CONVS.length) * 100) : 0;
      const rateColor = responseRate >= 70 ? 'var(--ok)' : responseRate >= 40 ? 'var(--gold)' : 'var(--err)';
      // 7-day bar chart from CMDS
      const nowDate = new Date();
      const days = [];
      for (var i = 6; i >= 0; i--) {
        var d = new Date(nowDate); d.setDate(d.getDate() - i);
        var dayStr = d.toISOString().slice(0, 10);
        var label = d.toLocaleDateString('fr-FR', { weekday: 'short' });
        var count = CMDS.filter(function (c) { return c.cree === dayStr; }).length;
        days.push({ label: label, count: count });
      }
      var maxCount = Math.max.apply(null, days.map(function (d) { return d.count; }).concat([1]));
      var barChart = '<div class="stat-bars">'
        + days.map(function (d) {
          var h = Math.max(6, Math.round((d.count / maxCount) * 70));
          return '<div class="stat-bar-col">'
            + '<div style="font-size:9px;color:var(--muted);height:14px;line-height:14px">' + (d.count || '') + '</div>'
            + '<div class="stat-bar" style="height:' + h + 'px;background:' + (d.count > 0 ? 'linear-gradient(to top,#1A8A4A,#2952CC)' : 'var(--border)') + '"></div>'
            + '<div style="font-size:9px;color:var(--muted);margin-top:4px">' + d.label + '</div>'
            + '</div>';
        }).join('')
        + '</div>';
      return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">'
        + '<div class="card"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">👁️ Vues profil</div><div style="font-size:28px;font-weight:800">' + views.toLocaleString('fr') + '</div></div>'
        + '<div class="card"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">💬 Conversations</div><div style="font-size:28px;font-weight:800">' + CONVS.length + '</div></div>'
        + '<div class="card"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">📦 Commandes</div><div style="font-size:28px;font-weight:800">' + CMDS.length + '</div></div>'
        + '<div class="card"><div style="font-size:11px;color:var(--muted);margin-bottom:4px">⭐ Note moyenne</div><div style="font-size:28px;font-weight:800">' + avgNote + '</div><div style="font-size:10px;color:var(--muted)">' + myReviews.length + ' avis</div></div>'
        + '</div>'
        + '<div class="card" style="margin-bottom:14px">'
        + '<div class="stitle">Taux de réponse</div>'
        + '<div style="font-size:30px;font-weight:800;color:' + rateColor + '">' + responseRate + '%</div>'
        + '<div style="background:var(--border);border-radius:4px;height:7px;margin-top:8px"><div style="height:100%;width:' + responseRate + '%;border-radius:4px;background:' + rateColor + ';transition:width .5s ease"></div></div>'
        + '<div style="font-size:11px;color:var(--muted);margin-top:6px">' + convWithReply + ' réponses / ' + CONVS.length + ' conversations</div>'
        + '</div>'
        + '<div class="card"><div class="stitle">Commandes — 7 derniers jours</div>' + barChart + '</div>'
        + (NOTIFICATIONS.length ? '<div class="card" style="margin-top:14px"><div style="display:flex;justify-content:space-between;align-items:center"><div class="stitle" style="margin-bottom:0">🔔 Notifications non lues (' + NOTIFICATIONS.length + ')</div><button onclick="markAllNotifsRead()" style="font-size:11px;font-weight:700;color:var(--accent);background:none;border:none;cursor:pointer">Tout marquer lu</button></div><div style="margin-top:10px;display:flex;flex-direction:column;gap:8px">' + NOTIFICATIONS.slice(0, 5).map(function (n) { return '<div style="padding:10px;background:var(--sand);border-radius:12px;border-left:3px solid var(--accent)"><div style="font-weight:700;font-size:13px">' + n.title + '</div><div style="font-size:12px;color:var(--muted);margin-top:2px">' + n.body + '</div></div>'; }).join('') + '</div></div>' : '');
    }

    async function logout() {
      try { await window.FB.fbLogout(); } catch (e) { }
      STATE._adminMode = false;
      STATE.user = null;
      STATE.tab = 'home';
      STATE.screen = 'welcome';
      const nav = document.getElementById('bottom-nav');
      if (nav) nav.innerHTML = `
    <button class="nav-btn active" id="nav-home" onclick="goTab('home')"><span class="nav-icon">🏠</span><span class="nav-lbl">Accueil</span></button>
    <button class="nav-btn" id="nav-msgs" onclick="goTab('msgs')"><span class="nav-icon">💬</span><span class="nav-lbl">Messages</span></button>
    <button class="nav-btn" id="nav-cmds" onclick="goTab('cmds')"><span class="nav-icon">📦</span><span class="nav-lbl">Commandes</span></button>
    <button class="nav-btn" id="nav-profile" onclick="goTab('profile')"><span class="nav-icon">👤</span><span class="nav-lbl">Profil</span></button>`;
      render();
    }

    // ══════════════════════════════════════════════
    //  ADMIN
    // ══════════════════════════════════════════════
    function renderAdmin() {
      // Si auth Firebase pas encore prête, on attend
      if (!auth.currentUser) {
        console.warn('renderAdmin: auth.currentUser null, retry in 600ms...');
        s('<div style="padding:40px;text-align:center;color:var(--muted)"><div style="font-size:40px">⏳</div><div style="margin-top:12px">Chargement de la session...</div></div>');
        setTimeout(renderAdmin, 600);
        return;
      }
      // Sync uid depuis auth.currentUser si manquant
      if (STATE.user && !STATE.user.uid) STATE.user.uid = auth.currentUser.uid;
      // Nettoyer les vérifications non conformes une seule fois par session admin
      if (!window._nonCompliantCleaned) { window._nonCompliantCleaned = true; cleanNonCompliantVerifications(); }

      const t = adminTab;
      // Inject admin-specific nav into bottom nav
      $('bottom-nav').className = 'show';
      $('bottom-nav').innerHTML = `
    <button class="nav-btn ${t === 'home' ? 'active' : ''}" onclick="setAdminTab('home')"><span class="nav-icon">🏠</span><span class="nav-lbl">Accueil</span></button>
    <button class="nav-btn ${t === 'users' ? 'active' : ''}" onclick="setAdminTab('users')"><span class="nav-icon">👥</span><span class="nav-lbl">${APP_LANG === 'en' ? 'Users' : 'Utilisateurs'}</span></button>
    <button class="nav-btn ${t === 'verifs' ? 'active' : ''}" onclick="setAdminTab('verifs')" style="position:relative">
      <span class="nav-icon">🛡️</span><span class="nav-lbl">${APP_LANG === 'en' ? 'Verifs' : 'Vérifs'}</span>
      <div class="nav-badge" style="display:none" id="verif-badge">0</div>
    </button>
    <button class="nav-btn ${t === 'sigs' ? 'active' : ''}" onclick="setAdminTab('sigs')" style="position:relative">
      <span class="nav-icon">🚨</span><span class="nav-lbl">${APP_LANG === 'en' ? 'Reports' : 'Signalements'}</span>
      ${signals.length > 0 ? `<div class="nav-badge" style="background:var(--err)">${signals.length}</div>` : ''}
    </button>
    <button class="nav-btn" onclick="logout()"><span class="nav-icon">🚪</span><span class="nav-lbl">Quitter</span></button>`;
      if (t === 'home') renderAdminHome().catch(e => console.error(e));
      else if (t === 'users') renderAdminUsers();
      else if (t === 'verifs') renderAdminVerifs().catch(e => console.error(e));
      else if (t === 'sigs') renderAdminSigs().catch(e => console.error(e));
      else if (t === 'val') renderAdminVal().catch(e => console.error(e));
    }

    function setAdminTab(t) { adminTab = t; renderAdmin(); }

    async function exitAdminMode() {
      STATE._adminMode = false;
      STATE.screen = 'app';
      STATE.tab = 'home';
      // Restaure le HTML original de la nav avant render()
      $('bottom-nav').innerHTML = `
    <button class="nav-btn" id="nav-home" onclick="goTab('home')">
      <span class="nav-icon">🏠</span><span class="nav-lbl">Accueil</span>
    </button>
    <button class="nav-btn" id="nav-msgs" onclick="goTab('msgs')">
      <span class="nav-icon">💬</span><span class="nav-lbl">Messages</span>
    </button>
    <button class="nav-btn" id="nav-cmds" onclick="goTab('cmds')">
      <span class="nav-icon">📦</span><span class="nav-lbl">Commandes</span>
    </button>
    <button class="nav-btn" id="nav-profile" onclick="goTab('profile')">
      <span class="nav-icon">👤</span><span class="nav-lbl">Profil</span>
    </button>`;
      // Recharge le vrai profil Firestore pour avoir le bon rôle
      try {
        const cu = auth.currentUser;
        if (cu) {
          const snap = await db.collection('users').doc(cu.uid).get();
          if (snap.exists) STATE.user = { uid: cu.uid, ...snap.data() };
          else STATE.user = { uid: cu.uid, role: 'visiteur', nom: cu.email };
        }
      } catch (e) { console.error('exitAdminMode:', e); }
      STATE.tab = 'home';
      render();
    }

    function enterAdminMode() {
      STATE._adminMode = true;
      if (STATE.user && !STATE.user.uid && auth.currentUser) STATE.user.uid = auth.currentUser.uid;
      STATE.tab = 'admin';
      adminTab = 'home';
      render();
    }


    function renderAdminUsers() {
      db.collection('users').get().then(function (snap) {
        const users = snap.docs.map(function (doc) { return { id: doc.id, ...(doc.data() || {}) }; });
        const visitors = users.filter(function (u) { return getUserRoles(u).includes('visiteur'); });
        const prests = users.filter(function (u) { return getUserRoles(u).includes('prestataire'); });

        const section = function (title, arr, icon) {
          return `<div class="card" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div style="font-weight:800;font-size:16px">${icon} ${title}</div>
          <div style="color:var(--muted);font-size:12px">${arr.length}</div>
        </div>
        ${arr.length ? arr.map(function (u) {
            const emailLine = u.email ? u.email : '<span style="color:var(--err)">' + (APP_LANG === 'en' ? 'No email' : 'Aucun email') + '</span>';
            const city = u.ville ? (' • ' + u.ville) : '';
            const resetBtn = u.email ? `<button class="btn btn-outline" onclick="adminSendPasswordReset('${String(u.email).replace(/'/g, "&#39;")}')" style="padding:9px 12px;font-size:12px;width:auto">${APP_LANG === 'en' ? 'Reset password' : 'Réinitialiser le mot de passe'}</button>` : '';
            return `<div style="padding:12px 0;border-top:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">
              <div style="min-width:0;flex:1">
                <div style="font-weight:700">${u.nom || 'Sans nom'}</div>
                <div style="font-size:12px;color:var(--muted);line-height:1.5">${emailLine}${city}</div>
                <div style="font-size:11px;color:${u.emailVerified ? 'var(--ok)' : 'var(--warn)'};margin-top:4px">${u.email ? (u.emailVerified ? (APP_LANG === 'en' ? 'Email verified' : 'Email vérifié') : (APP_LANG === 'en' ? 'Email not verified' : 'Email non vérifié')) : ''}</div>
              </div>
              ${resetBtn}
            </div>
          </div>`;
          }).join('') : '<div style="color:var(--muted)">' + (APP_LANG === 'en' ? 'No user.' : 'Aucun utilisateur.') + '</div>'}
      </div>`;
        };

        s(`<div style="padding:18px 14px 80px">
      <div style="margin-bottom:18px">
        <div style="font-size:20px;font-weight:800">${APP_LANG === 'en' ? 'Real users' : 'Utilisateurs réels'}</div>
        <div style="color:var(--muted);font-size:13px">${APP_LANG === 'en' ? 'List of registered visitors and providers. Reset emails can be sent from here.' : 'Liste des visiteurs et prestataires inscrits. Les emails de réinitialisation peuvent être envoyés depuis ici.'}</div>
      </div>
      ${section(APP_LANG === 'en' ? 'Visitors' : 'Visiteurs', visitors, '👤')}
      ${section(APP_LANG === 'en' ? 'Providers' : 'Prestataires', prests, '🔧')}
    </div>`);
        setTimeout(function () { try { translateUI(document.body); } catch (e) { } }, 0);
      }).catch(function (e) {
        s(`<div style="padding:18px 14px 80px"><div class="card"><div style="font-weight:800;margin-bottom:8px">Erreur</div><div style="color:var(--muted)">${e.message}</div></div></div>`);
      });
    }

    async function renderAdminHome() {
      s(`<div style="padding:18px 14px 80px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">
      <div><div style="font-size:11px;color:var(--muted);font-weight:700;letter-spacing:1px;text-transform:uppercase">Administration</div><div style="font-size:19px;font-weight:800"><span style="color:#1A8A4A">K</span>one<span style="color:#5BB8F5">K</span>t</div></div>
      <button onclick="exitAdminMode()" style="display:flex;align-items:center;gap:6px;background:var(--card);border:1.5px solid var(--border);border-radius:12px;color:var(--text);font-size:12px;font-weight:700;padding:8px 12px;cursor:pointer">👤 <span>Mode visiteur</span></button>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-bottom:20px" id="admin-stats-grid">
      ${[0, 1, 2, 3].map(() => '<div style="background:var(--card);border:1.5px solid var(--border);border-radius:20px;padding:16px;text-align:center;color:var(--muted)">⏳</div>').join('')}
    </div>
  </div>`);
      if (!STATE.user || !STATE.user.uid) {
        console.error('renderAdminHome: uid manquant, retry...');
        setTimeout(() => renderAdminHome(), 500);
        return;
      }
      try {
        console.log('Admin UID:', STATE.user && STATE.user.uid);
        console.log('auth.currentUser:', auth.currentUser && auth.currentUser.uid);
        console.log('Lancement des requêtes Firestore admin...');
        const [prestsSnap, visitorsSnap, commandesSnap] = await Promise.all([
          db.collection('users').where('role', '==', 'prestataire').get()
            .then(s => { console.log('✅ prestataires OK:', s.size); return s; })
            .catch(e => { console.error('❌ prestataires FAIL:', e.code, e.message); throw e; }),
          db.collection('users').where('role', '==', 'visiteur').get()
            .then(s => { console.log('✅ visiteurs OK:', s.size); return s; })
            .catch(e => { console.error('❌ visiteurs FAIL:', e.code, e.message); throw e; }),
          db.collection('commandes').get()
            .then(s => { console.log('✅ commandes OK:', s.size); return s; })
            .catch(e => { console.error('❌ commandes FAIL:', e.code, e.message); return { size: 0, docs: [] }; })
        ]);
        const nbPrests = prestsSnap.size;
        const nbVisitors = visitorsSnap.size;
        const totalUsers = nbPrests + nbVisitors;
        const nbCommandes = commandesSnap.size;
        const stats = [
          { l: "Utilisateurs", v: totalUsers, d: "inscrits", i: "👤", c: "var(--teal)", fn: null },
          { l: "Prestataires", v: nbPrests, d: "enregistrés", i: "🔧", c: "var(--accent)", fn: "renderAdminPrestataires()" },
          { l: "Visiteurs", v: nbVisitors, d: "inscrits", i: "🏠", c: "#5BB8F5", fn: "renderAdminVisiteurs()" },
          { l: "Commandes", v: nbCommandes, d: "total", i: "📦", c: "var(--gold)", fn: "renderAdminCommandes()" },
        ];
        const statCards = stats.map((st, i) => `<div ${st.fn ? `onclick="${st.fn}" style="cursor:pointer;` : 'style="'}background:var(--card);border:1.5px solid var(--border);border-radius:20px;padding:16px;animation:fadeUp .4s ease ${i * .06}s both;position:relative;overflow:hidden${st.fn ? ';box-shadow:0 2px 8px rgba(0,0,0,.06)' : ''}"><div style="position:absolute;top:-20px;right:-20px;width:80px;height:80px;border-radius:50%;background:${st.c}18;pointer-events:none"></div><div style="font-size:26px;margin-bottom:7px">${st.i}</div><div style="font-size:20px;font-weight:800">${st.v}</div><div style="font-size:12px;color:var(--muted);margin-top:2px">${st.l}</div><div style="font-size:10px;color:${st.c};font-weight:700;margin-top:5px">${st.fn ? '↗ ' : ''}}${st.d}</div></div>`).join('');
        const grid = document.getElementById('admin-stats-grid');
        if (grid) grid.innerHTML = statCards;
      } catch (e) {
        console.error('ADMIN ERROR:', e.code, e.message, e);
        const grid = document.getElementById('admin-stats-grid');
        if (grid) grid.innerHTML = `<div style="grid-column:1/-1;background:rgba(204,34,34,.1);border-radius:12px;padding:16px"><div style="color:var(--err);font-weight:700">Erreur: ${e.message}</div></div>`;
      }
    }

    async function renderAdminPrestataires() {
      s(`<div style="padding:18px 14px 80px">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px">
      <button onclick="setAdminTab('home')" style="background:var(--card);border:1.5px solid var(--border);border-radius:10px;padding:8px 12px;font-size:13px;font-weight:700;color:var(--text);cursor:pointer">← Retour</button>
      <div style="font-size:17px;font-weight:800">🔧 Prestataires</div>
    </div>
    <div id="admin-prests-list"><div style="text-align:center;padding:40px;color:var(--muted)">Chargement...</div></div>
  </div>`);
      try {
        const snap = await db.collection('users').where('role', '==', 'prestataire').get();
        const el = document.getElementById('admin-prests-list');
        if (!el) return;
        if (snap.empty) { el.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted)">Aucun prestataire inscrit.</div>'; return; }
        el.innerHTML = snap.docs.map(d => {
          const p = { id: d.id, ...d.data() };
          const dateInscrit = p.createdAt ? new Date(p.createdAt.toDate ? p.createdAt.toDate() : p.createdAt).toLocaleDateString('fr-FR') : '—';
          const stars = p.rating ? '⭐ ' + Number(p.rating).toFixed(1) : '—';
          const statut = p.verifie ? '<span style="color:#1A8A4A;font-weight:700;font-size:11px">✓ Vérifié</span>'
            : p.verifStatut === 'en_attente' ? '<span style="color:#F59E0B;font-weight:700;font-size:11px">⏳ En attente</span>'
              : '<span style="color:var(--muted);font-size:11px">Non vérifié</span>';
          return `<div onclick="renderAdminPrestFiche('${p.id}')" style="background:var(--card);border:1.5px solid var(--border);border-radius:16px;padding:14px;margin-bottom:10px;cursor:pointer;display:flex;align-items:center;gap:12px">
        <div style="width:42px;height:42px;border-radius:50%;background:var(--accent)22;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0">🔧</div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.nom || '—'}</div>
          <div style="font-size:12px;color:var(--muted)">${p.metier || '—'} · ${p.ville || '—'}</div>
          <div style="font-size:11px;margin-top:3px;display:flex;align-items:center;gap:8px">${statut}<span style="color:var(--muted)">${stars}</span>${p.avertissements > 0 ? `<span style="color:var(--warn);font-weight:700">⚠️ ${p.avertissements}</span>` : ''}</div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-size:10px;color:var(--muted)">${dateInscrit}</div>
          <div style="font-size:10px;color:var(--muted);margin-top:2px">${p.banni ? '<span style="color:var(--err);font-weight:700">🚫 Banni</span>' : ''}</div>
        </div>
      </div>`;
        }).join('');
      } catch (e) {
        const el = document.getElementById('admin-prests-list');
        if (el) el.innerHTML = `<div style="color:var(--err);padding:20px">Erreur: ${e.message}</div>`;
      }
    }

    async function renderAdminPrestFiche(uid) {
      s(`<div style="padding:18px 14px 80px">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px">
      <button onclick="renderAdminPrestataires()" style="background:var(--card);border:1.5px solid var(--border);border-radius:10px;padding:8px 12px;font-size:13px;font-weight:700;color:var(--text);cursor:pointer">← Retour</button>
      <div style="font-size:17px;font-weight:800">Fiche prestataire</div>
    </div>
    <div id="admin-prest-fiche"><div style="text-align:center;padding:40px;color:var(--muted)">Chargement...</div></div>
  </div>`);
      try {
        const doc = await db.collection('users').doc(uid).get();
        const el = document.getElementById('admin-prest-fiche');
        if (!el) return;
        if (!doc.exists) { el.innerHTML = '<div style="color:var(--muted)">Profil introuvable.</div>'; return; }
        const p = { id: doc.id, ...doc.data() };
        const dateInscrit = p.createdAt ? new Date(p.createdAt.toDate ? p.createdAt.toDate() : p.createdAt).toLocaleDateString('fr-FR') : '—';
        const statut = p.verifie ? '✅ Vérifié' : p.verifStatut === 'en_attente' ? '⏳ En attente de validation' : '❌ Non vérifié';
        const rows = [
          ['📍 Ville', p.ville || '—'], ['📞 Téléphone', p.telephone || '—'],
          ['✉️ Email', p.email || '—'], ['📅 Inscrit le', dateInscrit],
          ['⭐ Note', p.rating ? Number(p.rating).toFixed(1) + ' / 5' : '—'],
          ['🛡️ Statut', statut], ['💰 Tarif', p.tarif ? p.tarif + ' FCFA/h' : '—'],
          ['📝 Bio', p.bio || '—'],
        ];
        el.innerHTML = `
      <div style="background:var(--card);border:1.5px solid var(--border);border-radius:18px;padding:18px;margin-bottom:12px">
        <div style="text-align:center;margin-bottom:16px">
          <div style="width:64px;height:64px;border-radius:50%;background:var(--accent)22;display:flex;align-items:center;justify-content:center;font-size:32px;margin:0 auto 8px">🔧</div>
          <div style="font-size:18px;font-weight:800">${p.nom || '—'}</div>
          <div style="color:var(--muted);font-size:13px">${p.metier || '—'}</div>
        </div>
        ${rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--border)">
          <span style="color:var(--muted);font-size:13px;flex-shrink:0">${k}</span>
          <span style="font-size:13px;font-weight:600;text-align:right;max-width:60%;word-break:break-word">${v}</span>
        </div>`).join('')}
      </div>`;
      } catch (e) {
        const el = document.getElementById('admin-prest-fiche');
        if (el) el.innerHTML = `<div style="color:var(--err);padding:20px">Erreur: ${e.message}</div>`;
      }
    }

    async function renderAdminVisiteurs() {
      s(`<div style="padding:18px 14px 80px">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px">
      <button onclick="setAdminTab('home')" style="background:var(--card);border:1.5px solid var(--border);border-radius:10px;padding:8px 12px;font-size:13px;font-weight:700;color:var(--text);cursor:pointer">← Retour</button>
      <div style="font-size:17px;font-weight:800">👤 Visiteurs</div>
    </div>
    <div id="admin-visitors-list"><div style="text-align:center;padding:40px;color:var(--muted)">Chargement...</div></div>
  </div>`);
      try {
        const [visSnap, cmdsSnap] = await Promise.all([
          db.collection('users').where('role', '==', 'visiteur').get(),
          db.collection('commandes').get().catch(() => ({ docs: [] }))
        ]);
        const el = document.getElementById('admin-visitors-list');
        if (!el) return;
        if (visSnap.empty) { el.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted)">Aucun visiteur inscrit.</div>'; return; }
        const cmdsByClient = {};
        cmdsSnap.docs.forEach(d => { const uid = d.data().clientUid; if (uid) cmdsByClient[uid] = (cmdsByClient[uid] || 0) + 1; });
        el.innerHTML = visSnap.docs.map(d => {
          const v = { id: d.id, ...d.data() };
          const dateInscrit = v.createdAt ? new Date(v.createdAt.toDate ? v.createdAt.toDate() : v.createdAt).toLocaleDateString('fr-FR') : '—';
          const nbCmds = cmdsByClient[v.id] || 0;
          return `<div style="background:var(--card);border:1.5px solid var(--border);border-radius:16px;padding:14px;margin-bottom:10px;display:flex;align-items:center;gap:12px">
        <div style="width:42px;height:42px;border-radius:50%;background:#5BB8F522;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0">👤</div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v.nom || '—'}</div>
          <div style="font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v.email || '—'}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:3px;display:flex;gap:8px;align-items:center">📦 ${nbCmds} commande${nbCmds > 1 ? 's' : ''}${v.avertissements > 0 ? `<span style="color:var(--warn);font-weight:700">⚠️ ${v.avertissements}</span>` : ''}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0;align-items:flex-end">
          <div style="font-size:10px;color:var(--muted)">${dateInscrit}</div>
          ${v.banni ? '<span style="font-size:10px;color:var(--err);font-weight:700">🚫 Banni</span>' : ''}
          <button onclick="ouvrirGestionUser('${v.id}','${(v.nom || '').replace(/'/g, '')}',${v.avertissements || 0})" style="font-size:11px;padding:5px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text2);cursor:pointer;font-weight:700">⚙️ Gérer</button>
        </div>
      </div>`;
        }).join('');
      } catch (e) {
        const el = document.getElementById('admin-visitors-list');
        if (el) el.innerHTML = `<div style="color:var(--err);padding:20px">Erreur: ${e.message}</div>`;
      }
    }

    async function renderAdminCommandes() {
      s(`<div style="padding:18px 14px 80px">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px">
      <button onclick="setAdminTab('home')" style="background:var(--card);border:1.5px solid var(--border);border-radius:10px;padding:8px 12px;font-size:13px;font-weight:700;color:var(--text);cursor:pointer">← Retour</button>
      <div style="font-size:17px;font-weight:800">📦 Commandes</div>
    </div>
    <div id="admin-cmds-list"><div style="text-align:center;padding:40px;color:var(--muted)">Chargement...</div></div>
  </div>`);
      try {
        const snap = await db.collection('commandes').get();
        const el = document.getElementById('admin-cmds-list');
        if (!el) return;
        if (snap.empty) { el.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted)">Aucune commande.</div>'; return; }
        const STATUT_COLOR = { en_attente: '#F59E0B', accepte: '#1A8A4A', refuse: '#EF4444', termine: '#5BB8F5', annule: '#6B7280' };
        el.innerHTML = snap.docs.map(d => {
          const c = { id: d.id, ...d.data() };
          const date = c.createdAt ? new Date(c.createdAt.toDate ? c.createdAt.toDate() : c.createdAt).toLocaleDateString('fr-FR') : '—';
          const color = STATUT_COLOR[c.statut] || 'var(--muted)';
          const montant = c.montant ? c.montant + ' FCFA' : c.tarif ? c.tarif + ' FCFA' : '—';
          return `<div style="background:var(--card);border:1.5px solid var(--border);border-radius:16px;padding:14px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
          <div style="font-weight:700;font-size:14px">${c.service || 'Service non défini'}</div>
          <span style="font-size:11px;font-weight:700;color:${color};background:${color}18;border-radius:8px;padding:3px 8px">${c.statut || '—'}</span>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:3px">👤 Client : ${c.clientNom || c.clientUid || '—'}</div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:3px">🔧 Prestataire : ${c.prestataireNom || c.prestataireUid || '—'}</div>
        <div style="display:flex;justify-content:space-between;margin-top:6px">
          <span style="font-size:12px;color:var(--gold);font-weight:700">${montant}</span>
          <span style="font-size:11px;color:var(--muted)">${date}</span>
        </div>
      </div>`;
        }).join('');
      } catch (e) {
        const el = document.getElementById('admin-cmds-list');
        if (el) el.innerHTML = `<div style="color:var(--err);padding:20px">Erreur: ${e.message}</div>`;
      }
    }

    async function renderAdminVal() {
      s(`<div style="padding:18px 14px 80px">
    <h2 style="font-size:18px;font-weight:800;margin-bottom:6px">Validations</h2>
    <div id="val-list"><div style="text-align:center;padding:40px;color:var(--muted)"><div style="font-size:40px">⏳</div><div style="margin-top:12px">Chargement...</div></div></div>
  </div>`);
      try {
        // Single where() to avoid requiring a composite Firestore index; filter client-side
        const snap = await db.collection('users').where('role', '==', 'prestataire').get();
        const prests = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => !p.verifie);
        const el = document.getElementById('val-list');
        if (!el) return;
        if (prests.length === 0) {
          el.innerHTML = `<p style="color:var(--muted);font-size:13px;margin-bottom:18px">0 demande en attente</p><div style="text-align:center;padding:50px 0"><div style="font-size:56px">🎉</div><div style="font-weight:700;margin-top:12px">Tout est traité !</div></div>`;
          return;
        }
        el.innerHTML = `<p style="color:var(--muted);font-size:13px;margin-bottom:18px">${prests.length} demande${prests.length > 1 ? 's' : ''} en attente</p>` + prests.map((p, i) => `
      <div style="background:var(--card);border:1.5px solid var(--border);border-radius:14px;overflow:hidden;animation:fadeUp .4s ease ${i * .07}s both;margin-bottom:10px">
        <div style="padding:13px 14px;display:flex;gap:11px;align-items:center">
          <div class="avatar" style="width:44px;height:44px;background:var(--accent)22;border:1.5px solid var(--accent)55;font-size:22px">🔧</div>
          <div style="flex:1">
            <div style="font-weight:800;font-size:14px">${p.nom || 'Sans nom'}</div>
            <div style="color:var(--accent);font-size:12px;font-weight:600">${p.metier || 'Prestataire'} · ${p.ville || ''}</div>
            <span style="background:${p.photoBase64 ? '#22C55E22' : '#F59E0B22'};color:${p.photoBase64 ? 'var(--ok)' : 'var(--warn)'};font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px;margin-top:5px;display:inline-block">${p.photoBase64 ? '🪪 ID soumise' : '⚠️ ID manquante'}</span>
          </div>
        </div>
        <div style="display:flex;border-top:1px solid var(--border)">
          <button onclick="validerPrest('${p.id}','non')" style="flex:1;padding:11px;background:none;border:none;color:var(--err);font-weight:700;font-size:12px;border-right:1px solid var(--border)">✕ Refuser</button>
          <button onclick="validerPrest('${p.id}','ok')" style="flex:1;padding:11px;background:none;border:none;color:var(--ok);font-weight:700;font-size:12px">✓ Valider</button>
        </div>
      </div>`).join('');
      } catch (e) {
        const el = document.getElementById('val-list');
        if (el) el.innerHTML = `<div style="background:rgba(204,34,34,.1);border-radius:12px;padding:16px"><div style="color:var(--err);font-weight:700">Erreur: ${e.message}</div></div>`;
      }
    }

    async function validerPrest(id, action) {
      try {
        if (action === 'ok') {
          await db.collection('users').doc(id).update({ verifie: true, verifStatut: 'approuve' });
        } else {
          await db.collection('users').doc(id).update({ verifie: false, verifStatut: 'refuse' });
        }
        showToast(action === 'ok' ? '✅ Prestataire validé !' : '❌ Demande refusée.', action === 'ok' ? '#22C55E' : '#EF4444');
        renderAdminVal();
      } catch (e) {
        showToast('Erreur: ' + e.message, 'var(--err)');
      }
    }

    function setVerifTab(tab) { verifTab = tab; renderAdminVerifs(); }

    async function renderAdminVerifs() {
      s('<div style="padding:20px 16px 90px;background:var(--bg);min-height:100%">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">'
        + '<div><div style="font-size:11px;color:var(--muted);font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px">Administration</div>'
        + '<h2 style="font-size:22px;font-weight:800;color:var(--text)">Vérifications 🛡️</h2></div>'
        + '<button onclick="nettoyerAnciennesVerifs()" style="background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);border-radius:12px;color:var(--err);font-size:11px;font-weight:700;padding:8px 12px;cursor:pointer">🗑️ Nettoyer</button>'
        + '</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px">'
        + '<button onclick="setVerifTab(\'pending\')" style="padding:10px;border-radius:12px;border:1.5px solid ' + (verifTab === 'pending' ? 'var(--accent)' : 'var(--border)') + ';background:' + (verifTab === 'pending' ? 'rgba(91,184,245,.12)' : 'var(--card)') + ';color:' + (verifTab === 'pending' ? 'var(--accent)' : 'var(--muted)') + ';font-weight:700;font-size:13px;cursor:pointer">⏳ En attente</button>'
        + '<button onclick="setVerifTab(\'verified\')" style="padding:10px;border-radius:12px;border:1.5px solid ' + (verifTab === 'verified' ? 'var(--ok)' : 'var(--border)') + ';background:' + (verifTab === 'verified' ? 'rgba(26,138,74,.12)' : 'var(--card)') + ';color:' + (verifTab === 'verified' ? 'var(--ok)' : 'var(--muted)') + ';font-weight:700;font-size:13px;cursor:pointer">✓ Vérifiés</button>'
        + '</div>'
        + '<div id="verif-list"><div style="text-align:center;padding:40px;color:var(--muted)"><div style="font-size:40px">⏳</div><div style="margin-top:12px">Chargement...</div></div></div></div>');
      const el = document.getElementById('verif-list');
      try {
        const snap = await db.collection('users').where('role', '==', 'prestataire').get();
        const allPrests = snap.docs.map(d => { const obj = d.data(); obj.id = d.id; return obj; });
        window._pendingVerifs = allPrests;
        if (!el) return;

        if (verifTab === 'pending') {
          const pending = allPrests.filter(v => v.idPhotoBase64 && v.selfieBase64 && v.verifStatut !== 'approuve');
          if (pending.length === 0) {
            el.innerHTML = '<div style="text-align:center;padding:40px"><div style="font-size:48px">📭</div><div style="margin-top:12px;color:var(--muted)">Aucun dossier en attente</div></div>';
            return;
          }
          let html = '<p style="color:var(--muted);font-size:13px;margin-bottom:16px">' + pending.length + ' dossier(s) à traiter</p>';
          pending.forEach(v => {
            html += '<div id="card-' + v.id + '" style="background:var(--card);border:1.5px solid var(--border);border-radius:16px;padding:16px;margin-bottom:12px;cursor:pointer">';
            html += '<div style="display:flex;align-items:center;gap:12px">';
            html += '<div style="width:46px;height:46px;border-radius:12px;background:rgba(245,158,11,.12);display:flex;align-items:center;justify-content:center;font-size:22px">🧑‍🔧</div>';
            html += '<div style="flex:1"><div style="font-weight:800;font-size:15px;color:var(--text)">' + (v.nom || 'Sans nom') + '</div>';
            html += '<div style="font-size:12px;color:var(--muted);margin-top:2px">' + (v.metier || 'Métier non renseigné') + '</div>';
            html += '<div style="font-size:11px;margin-top:4px;display:flex;gap:6px"><span style="background:rgba(34,197,94,.15);color:var(--ok);padding:2px 7px;border-radius:20px;font-weight:700">🪪 Pièce</span><span style="background:rgba(34,197,94,.15);color:var(--ok);padding:2px 7px;border-radius:20px;font-weight:700">🤳 Selfie</span></div></div>';
            html += '<div style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;background:rgba(212,160,23,.15);color:var(--gold)">En attente</div>';
            html += '</div><div style="margin-top:8px;font-size:11px;color:var(--accent);font-weight:600">👁️ Voir le dossier →</div></div>';
          });
          el.innerHTML = html;
          pending.forEach(v => {
            const card = document.getElementById('card-' + v.id);
            if (card) card.addEventListener('click', () => showVerifDetail(v.id, false));
          });
        } else {
          const verified = allPrests.filter(v => v.verifie === true && v.verifStatut === 'approuve');
          if (verified.length === 0) {
            el.innerHTML = '<div style="text-align:center;padding:40px"><div style="font-size:48px">✅</div><div style="margin-top:12px;color:var(--muted)">Aucun prestataire vérifié</div></div>';
            return;
          }
          let html = '<p style="color:var(--muted);font-size:13px;margin-bottom:16px">' + verified.length + ' prestataire(s) vérifié(s)</p>';
          verified.forEach(v => {
            html += '<div style="background:var(--card);border:1.5px solid rgba(26,138,74,.3);border-radius:16px;padding:16px;margin-bottom:12px">';
            html += '<div style="display:flex;align-items:center;gap:12px">';
            html += '<div style="width:46px;height:46px;border-radius:12px;background:rgba(26,138,74,.12);display:flex;align-items:center;justify-content:center;font-size:22px">🧑‍🔧</div>';
            html += '<div style="flex:1"><div style="font-weight:800;font-size:15px;color:var(--text)">' + (v.nom || 'Sans nom') + '</div>';
            html += '<div style="font-size:12px;color:var(--muted);margin-top:2px">' + (v.metier || 'Métier non renseigné') + '</div></div>';
            html += '<div style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;background:rgba(26,138,74,.15);color:var(--ok)">✓ Vérifié</div>';
            html += '</div>';
            html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">';
            html += '<button id="view-' + v.id + '" style="padding:10px;background:var(--bg);border:1.5px solid var(--border);border-radius:12px;color:var(--text);font-size:12px;font-weight:700;cursor:pointer">👁️ Voir dossier</button>';
            html += '<button id="rev-' + v.id + '" style="padding:10px;background:rgba(239,68,68,.1);border:1.5px solid rgba(239,68,68,.3);border-radius:12px;color:var(--err);font-size:12px;font-weight:700;cursor:pointer">🚫 Révoquer</button>';
            html += '</div></div>';
          });
          el.innerHTML = html;
          verified.forEach(v => {
            const viewBtn = document.getElementById('view-' + v.id);
            const revBtn = document.getElementById('rev-' + v.id);
            if (viewBtn) viewBtn.addEventListener('click', () => showVerifDetail(v.id, true));
            if (revBtn) revBtn.addEventListener('click', () => revoquerBadge(v.id));
          });
        }
      } catch (e) {
        if (el) el.innerHTML = '<div style="background:rgba(204,34,34,.1);border-radius:12px;padding:16px"><div style="color:var(--err);font-weight:700">Erreur: ' + e.message + '</div></div>';
        console.error('renderAdminVerifs:', e);
      }
    }

    async function revoquerBadge(id) {
      if (!confirm('Révoquer le badge de ce prestataire ?')) return;
      try {
        await db.collection('users').doc(id).update({ verifie: false, verifStatut: 'rejete' });
        showToast('Badge révoqué.', 'var(--warn)');
        renderAdminVerifs();
      } catch (e) { showToast('Erreur: ' + e.message, 'var(--err)'); }
    }

    async function nettoyerAnciennesVerifs() {
      if (!confirm('Nettoyer :\n• Les docs "verifications" sans photo/selfie\n• Remettre à "incomplet" les prestataires sans pièce\n\nContinuer ?')) return;
      let cleaned = 0;
      try {
        // 1. Supprimer les docs 'verifications' sans photos
        const vSnap = await db.collection('verifications').get();
        const batch1 = db.batch();
        vSnap.docs.forEach(d => {
          const data = d.data();
          if (!data.photoBase64 || !data.selfieBase64) { batch1.delete(d.ref); cleaned++; }
        });
        if (cleaned > 0) await batch1.commit();

        // 2. Remettre verifStatut='incomplet' pour les prestataires sans photoBase64
        const uSnap = await db.collection('users').where('role', '==', 'prestataire').where('verifStatut', '==', 'en_attente').get();
        const batch2 = db.batch();
        let fixed = 0;
        uSnap.docs.forEach(d => {
          if (!d.data().photoBase64) { batch2.update(d.ref, { verifStatut: 'incomplet' }); fixed++; }
        });
        if (fixed > 0) await batch2.commit();

        showToast(`🗑️ ${cleaned} vérification(s) supprimée(s), ${fixed} statut(s) corrigé(s).`);
      } catch (e) {
        showToast('Erreur: ' + e.message, 'var(--err)');
        console.error('nettoyerAnciennesVerifs:', e);
      }
      renderAdminVerifs();
    }

    async function cleanNonCompliantVerifications() {
      try {
        const snap = await db.collection('users').where('role', '==', 'prestataire').get();
        const batch = db.batch();
        const notifBatch = db.batch();
        let count = 0;
        snap.docs.forEach(d => {
          const data = d.data();
          if (data.verifStatut === 'approuve') return;
          if (!data.idPhotoBase64 || !data.selfieBase64) {
            batch.update(d.ref, { verifStatut: 'rejete', verifie: false, photoBase64: '', selfieBase64: '', idPhotoBase64: '' });
            const notifRef = db.collection('notifications').doc();
            notifBatch.set(notifRef, {
              uid: d.id,
              type: 'verif_rejetee',
              message: "Votre demande de vérification ne respecte pas la procédure. Veuillez soumettre votre pièce d'identité et un selfie.",
              lu: false,
              creeLe: firebase.firestore.FieldValue.serverTimestamp()
            });
            count++;
          }
        });
        if (count > 0) { await batch.commit(); await notifBatch.commit(); }
      } catch (e) { console.error('cleanNonCompliantVerifications:', e); }
    }

    function openImageZoom(src) {
      var old = document.getElementById('image-zoom-modal');
      if (old) old.remove();
      var overlay = document.createElement('div');
      overlay.id = 'image-zoom-modal';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center';
      overlay.innerHTML = '<button id="zoom-close" style="position:absolute;top:16px;right:16px;background:rgba(255,255,255,.15);border:none;border-radius:50%;width:40px;height:40px;color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:1">✕</button>'
        + '<div id="zoom-img-wrap" style="overflow:hidden;width:100%;height:100%;display:flex;align-items:center;justify-content:center;touch-action:none">'
        + '<img src="' + src + '" id="zoom-img" style="max-width:100%;max-height:100%;object-fit:contain;transform-origin:center;user-select:none;transition:transform .1s"/></div>';
      document.body.appendChild(overlay);
      document.getElementById('zoom-close').addEventListener('click', function () { overlay.remove(); });
      overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });

      // Pinch-to-zoom
      var img = document.getElementById('zoom-img');
      var scale = 1, startDist = 0, startScale = 1;
      var tx = 0, ty = 0, startTx = 0, startTy = 0, startMid = null;
      overlay.addEventListener('touchstart', function (e) {
        if (e.touches.length === 2) {
          startDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          startScale = scale;
          startMid = { x: (e.touches[0].clientX + e.touches[1].clientX) / 2, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 };
        } else if (e.touches.length === 1 && scale > 1) {
          startTx = tx - e.touches[0].clientX;
          startTy = ty - e.touches[0].clientY;
        }
      }, { passive: true });
      overlay.addEventListener('touchmove', function (e) {
        if (e.touches.length === 2) {
          var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          scale = Math.min(5, Math.max(1, startScale * d / startDist));
          img.style.transform = 'scale(' + scale + ') translate(' + tx + 'px,' + ty + 'px)';
        } else if (e.touches.length === 1 && scale > 1) {
          tx = e.touches[0].clientX + startTx;
          ty = e.touches[0].clientY + startTy;
          img.style.transform = 'scale(' + scale + ') translate(' + tx + 'px,' + ty + 'px)';
        }
      }, { passive: true });
      overlay.addEventListener('touchend', function (e) {
        if (scale <= 1) { scale = 1; tx = 0; ty = 0; img.style.transform = 'scale(1)'; }
      }, { passive: true });
    }

    function showVerifDetail(id, readOnly) {
      var vList = window._pendingVerifs || [];
      var v = null;
      for (var i = 0; i < vList.length; i++) { if (vList[i].id === id) { v = vList[i]; break; } }
      if (!v) { showToast('Introuvable', 'var(--err)'); return; }

      var old = document.getElementById('verif-modal');
      if (old) old.remove();

      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'verif-modal';
      modal.style.cssText = 'align-items:flex-start;padding:0;overflow-y:auto';

      var photoSrc = v.idPhotoBase64 || v.photoBase64 || '';
      var photoHtml = photoSrc
        ? '<img id="vd-photo-img" src="' + photoSrc + '" style="width:100%;height:100%;object-fit:cover;cursor:zoom-in"/>'
        : '<div style="text-align:center;padding:20px"><div style="font-size:36px">📄</div><div style="font-size:10px;color:var(--muted);margin-top:6px">Non soumise</div></div>';

      var selfieHtml = v.selfieBase64
        ? '<img id="vd-selfie-img" src="' + v.selfieBase64 + '" style="width:100%;height:100%;object-fit:cover;cursor:zoom-in"/>'
        : '<div style="text-align:center;padding:20px"><div style="font-size:36px">🤳</div><div style="font-size:10px;color:var(--muted);margin-top:6px">Non soumis</div></div>';

      var inner = '<div style="background:var(--bg);width:100%;min-height:100%;padding:24px 20px 40px">';
      inner += '<div style="display:flex;align-items:center;gap:12px;margin-bottom:24px">';
      inner += '<button id="modal-back" style="background:var(--card);border:none;border-radius:12px;color:var(--text);font-size:18px;width:40px;height:40px;cursor:pointer">←</button>';
      inner += '<h2 style="font-size:18px;font-weight:800;color:var(--text)">Dossier complet' + (readOnly ? ' <span style="font-size:11px;font-weight:600;color:var(--ok);background:rgba(26,138,74,.12);padding:3px 8px;border-radius:20px">✓ Vérifié</span>' : '') + '</h2></div>';
      inner += '<div style="background:var(--card);border-radius:16px;padding:16px;margin-bottom:16px">';
      inner += '<div style="font-weight:800;font-size:16px;color:var(--text)">' + (v.nom || 'Sans nom') + '</div>';
      inner += '<div style="font-size:13px;color:var(--accent);margin-top:4px">' + (v.metier || 'Prestataire') + '</div>';
      inner += '<div style="font-size:12px;color:var(--muted);margin-top:4px">' + (v.email || '') + '</div>';
      if (v.cni) inner += '<div style="margin-top:10px;background:var(--bg);border-radius:10px;padding:10px"><div style="font-size:10px;color:var(--muted);font-weight:700;margin-bottom:4px">CNI / PASSEPORT</div><div style="font-size:15px;font-weight:800;letter-spacing:2px;color:var(--text)">' + v.cni + '</div></div>';
      inner += '</div>';
      inner += '<div style="font-weight:800;font-size:14px;color:var(--text);margin-bottom:12px">📸 Comparaison identité</div>';
      inner += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px">';
      inner += '<div><div style="font-size:10px;color:var(--muted);font-weight:700;text-align:center;margin-bottom:8px">PIÈCE</div><div style="background:var(--card);border-radius:14px;overflow:hidden;aspect-ratio:1;display:flex;align-items:center;justify-content:center">' + photoHtml + '</div></div>';
      inner += '<div><div style="font-size:10px;color:var(--muted);font-weight:700;text-align:center;margin-bottom:8px">SELFIE</div><div style="background:var(--card);border-radius:14px;overflow:hidden;aspect-ratio:1;display:flex;align-items:center;justify-content:center">' + selfieHtml + '</div></div>';
      inner += '</div>';
      if (!readOnly) {
        inner += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">';
        inner += '<button id="btn-refuse" style="padding:16px;background:rgba(204,34,34,.1);border:1.5px solid var(--err);border-radius:16px;color:var(--err);font-weight:800;font-size:14px;cursor:pointer">✕ Refuser</button>';
        inner += '<button id="btn-approuve" style="padding:16px;background:linear-gradient(135deg,#1A8A4A,#2952CC);border:none;border-radius:16px;color:#fff;font-weight:800;font-size:14px;cursor:pointer">✓ Approuver</button>';
        inner += '</div>';
      }
      inner += '</div>';

      modal.innerHTML = inner;
      document.body.appendChild(modal);

      document.getElementById('modal-back').addEventListener('click', function () { modal.remove(); });
      if (!readOnly) {
        document.getElementById('btn-refuse').addEventListener('click', function () { traiterVerif(v.id, 'refuse'); modal.remove(); });
        document.getElementById('btn-approuve').addEventListener('click', function () { traiterVerif(v.id, 'approuve'); modal.remove(); });
      }
      var pImg = document.getElementById('vd-photo-img');
      var sImg = document.getElementById('vd-selfie-img');
      if (pImg) pImg.addEventListener('click', function () { openImageZoom(photoSrc); });
      if (sImg) sImg.addEventListener('click', function () { openImageZoom(v.selfieBase64); });
    }


    async function traiterVerif(id, action) {
      try {
        if (action === 'approuve') {
          await db.collection('users').doc(id).update({ verifie: true, verifStatut: 'approuve' });
        } else {
          // Refus : effacer les photos pour forcer une re-soumission, et marquer 'rejete'
          await db.collection('users').doc(id).update({
            verifie: false,
            verifStatut: 'rejete',
            photoBase64: '',
            selfieBase64: '',
            idPhotoBase64: ''
          });
        }
      } catch (e) { console.error(e); }
      showToast(action === 'approuve' ? '✅ Badge ✓ accordé au prestataire !' : '❌ Vérification refusée.', action === 'approuve' ? 'var(--ok)' : 'var(--err)');
      setTimeout(() => renderAdminVerifs(), 100);
    }

    function openSignalerModal(prestId) {
      var prestNom = (STATE.selPrest && STATE.selPrest.nom) || 'Ce prestataire';
      var old = document.getElementById('sig-modal'); if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'sig-modal';
      var motifs = ['Comportement inapproprié', 'Arnaque / Fraude', 'Fausses informations', 'Contenu offensant', 'Usurpation d\'identité', 'Autre'];
      modal.innerHTML = '<div class="modal-sheet" style="padding:0 0 28px"><div class="modal-handle"></div><div style="padding:20px 18px 0">'
        + '<div style="font-size:18px;font-weight:800;margin-bottom:4px">🚨 Signaler ce prestataire</div>'
        + '<div style="font-size:12px;color:var(--muted);margin-bottom:16px">' + prestNom + '</div>'
        + '<div style="margin-bottom:14px"><div style="font-size:12px;font-weight:700;color:var(--text2);margin-bottom:8px">Motif</div>'
        + '<select id="sig-motif" style="width:100%;padding:11px 12px;border-radius:12px;border:1.5px solid var(--border);background:var(--card);color:var(--text);font-size:13px">'
        + motifs.map(m => '<option value="' + m + '">' + m + '</option>').join('')
        + '</select></div>'
        + '<div style="margin-bottom:16px"><div style="font-size:12px;font-weight:700;color:var(--text2);margin-bottom:8px">Décrivez le problème <span style="color:var(--err)">*</span></div>'
        + '<textarea id="sig-desc" rows="4" placeholder="Minimum 20 caractères..." style="width:100%;padding:11px 12px;border-radius:12px;border:1.5px solid var(--border);background:var(--card);color:var(--text);font-size:13px;resize:none;box-sizing:border-box"></textarea></div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
        + '<button id="sig-cancel" style="padding:13px;border-radius:14px;border:1.5px solid var(--border);background:var(--card);color:var(--muted);font-weight:700;font-size:14px;cursor:pointer">Annuler</button>'
        + '<button id="sig-send" style="padding:13px;border-radius:14px;border:none;background:var(--err);color:#fff;font-weight:800;font-size:14px;cursor:pointer">Envoyer</button>'
        + '</div></div></div>';
      document.body.appendChild(modal);
      modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
      document.getElementById('sig-cancel').addEventListener('click', function () { modal.remove(); });
      document.getElementById('sig-send').addEventListener('click', async function () {
        var motif = document.getElementById('sig-motif').value;
        var desc = document.getElementById('sig-desc').value.trim();
        if (desc.length < 20) { showToast('La description doit faire au moins 20 caractères.', 'var(--err)'); return; }
        var btn = document.getElementById('sig-send');
        if (btn) { btn.textContent = 'Envoi...'; btn.disabled = true; }
        try {
          await db.collection('signalements').add({
            prestataireUid: prestId, prestataireNom: prestNom,
            auteurUid: STATE.user.uid, auteurNom: STATE.user.nom || '',
            motif: motif, description: desc, statut: 'ouvert',
            creeLe: firebase.firestore.FieldValue.serverTimestamp()
          });
          showToast('✅ Signalement envoyé. Merci de votre vigilance.');
          modal.remove();
        } catch (e) {
          showToast('Erreur: ' + e.message, 'var(--err)');
          if (btn) { btn.textContent = 'Envoyer'; btn.disabled = false; }
        }
      });
    }

    async function renderAdminSigs() {
      s('<div style="padding:18px 14px 80px"><h2 style="font-size:18px;font-weight:800;margin-bottom:6px">Signalements</h2><div id="sigs-list"><div style="text-align:center;padding:40px;color:var(--muted)"><div style="font-size:40px">⏳</div><div style="margin-top:12px">Chargement...</div></div></div></div>');
      try {
        const snap = await db.collection('signalements').get();
        const sigs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        window._adminSigs = sigs;
        const el = document.getElementById('sigs-list');
        if (!el) return;
        if (sigs.length === 0) {
          el.innerHTML = '<p style="color:var(--muted);font-size:13px;margin-bottom:18px">0 signalement ouvert</p><div style="text-align:center;padding:50px 0"><div style="font-size:56px">✅</div><div style="font-weight:700;margin-top:12px">Aucun signalement</div></div>';
          return;
        }
        const ouverts = sigs.filter(s => s.statut === 'ouvert' || !s.statut);
        const traites = sigs.filter(s => s.statut === 'traite' || s.statut === 'cloture');
        el.innerHTML = '<p style="color:var(--muted);font-size:13px;margin-bottom:16px">' + ouverts.length + ' ouvert(s) · ' + traites.length + ' traité(s)</p>'
          + ouverts.concat(traites).map((sg, i) => {
            const isOpen = sg.statut === 'ouvert' || !sg.statut;
            const bord = isOpen ? 'rgba(239,68,68,.3)' : 'var(--border)';
            const nom = sg.prestataireNom || sg.cible || sg.contre || 'Inconnu';
            const auteur = sg.auteurNom || sg.auteur || sg.de || 'Inconnu';
            const motif = sg.motif || sg.type || 'Signalement';
            return '<div id="sigcard-' + sg.id + '" style="background:var(--card);border:1.5px solid ' + bord + ';border-radius:14px;padding:14px;margin-bottom:10px;cursor:pointer;opacity:' + (isOpen ? 1 : .65) + ';">'
              + '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">'
              + '<div style="font-weight:800;font-size:14px;color:var(--text)">🚨 ' + motif + '</div>'
              + '<span style="font-size:10px;font-weight:700;padding:3px 8px;border-radius:20px;background:' + (isOpen ? 'rgba(239,68,68,.12)' : 'rgba(107,114,128,.12)') + ';color:' + (isOpen ? 'var(--err)' : 'var(--muted)') + '">' + (isOpen ? 'Ouvert' : 'Traité') + '</span>'
              + '</div>'
              + '<div style="font-size:12px;color:var(--muted)">Contre : <b style="color:var(--text)">' + nom + '</b></div>'
              + '<div style="font-size:12px;color:var(--muted)">Par : ' + auteur + '</div>'
              + '<div style="font-size:12px;color:var(--text2);margin-top:6px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + (sg.description || sg.desc || '—') + '</div>'
              + '<div style="font-size:11px;color:var(--accent);font-weight:600;margin-top:8px">👁️ Voir le dossier →</div>'
              + '</div>';
          }).join('');
        sigs.forEach(sg => {
          const card = document.getElementById('sigcard-' + sg.id);
          if (card) card.addEventListener('click', () => showSigDetail(sg.id));
        });
      } catch (e) {
        const el = document.getElementById('sigs-list');
        if (el) el.innerHTML = '<div style="background:rgba(204,34,34,.1);border-radius:12px;padding:16px"><div style="color:var(--err);font-weight:700">Erreur: ' + e.message + '</div></div>';
      }
    }

    async function showSigDetail(sigId) {
      var sigs = window._adminSigs || [];
      var sg = sigs.find(function (s) { return s.id === sigId; });
      if (!sg) { showToast('Signalement introuvable', 'var(--err)'); return; }
      var old = document.getElementById('sig-detail-modal'); if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'sig-detail-modal';
      modal.style.cssText = 'align-items:flex-start;padding:0;overflow-y:auto';

      var prestData = null; var avertHistory = [];
      try {
        if (sg.prestataireUid) {
          const [ps, as] = await Promise.all([
            db.collection('users').doc(sg.prestataireUid).get(),
            db.collection('avertissements').where('uid', '==', sg.prestataireUid).get()
          ]);
          if (ps.exists) prestData = { id: ps.id, ...ps.data() };
          avertHistory = as.docs.map(d => ({ id: d.id, ...d.data() }));
        }
      } catch (e) { console.error(e); }

      var nbAvert = prestData ? (prestData.avertissements || 0) : 0;
      var photoSrc = prestData ? (prestData.idPhotoBase64 || prestData.photoBase64 || '') : '';
      var selfieSrc = prestData ? (prestData.selfieBase64 || '') : '';
      var motif = sg.motif || sg.type || 'Signalement';
      var desc = sg.description || sg.desc || '—';
      var auteurNom = sg.auteurNom || sg.auteur || sg.de || 'Inconnu';

      var inner = '<div style="background:var(--bg);width:100%;min-height:100%;padding:24px 20px 40px">';
      inner += '<div style="display:flex;align-items:center;gap:12px;margin-bottom:20px"><button id="sig-detail-back" style="background:var(--card);border:none;border-radius:12px;color:var(--text);font-size:18px;width:40px;height:40px;cursor:pointer">←</button><h2 style="font-size:18px;font-weight:800">🚨 Dossier signalement</h2></div>';

      inner += '<div style="background:rgba(239,68,68,.08);border:1.5px solid rgba(239,68,68,.25);border-radius:16px;padding:14px;margin-bottom:14px">'
        + '<div style="font-size:10px;color:var(--muted);font-weight:700;text-transform:uppercase;margin-bottom:5px">Motif</div>'
        + '<div style="font-weight:800;font-size:15px;color:var(--err)">' + motif + '</div>'
        + '<div style="font-size:10px;color:var(--muted);font-weight:700;text-transform:uppercase;margin:10px 0 5px">Description</div>'
        + '<div style="font-size:13px;line-height:1.6">' + desc + '</div>'
        + '<div style="font-size:11px;color:var(--muted);margin-top:8px">Par : ' + auteurNom + '</div></div>';

      if (prestData) {
        inner += '<div style="background:var(--card);border:1.5px solid var(--border);border-radius:16px;padding:14px;margin-bottom:14px">'
          + '<div style="font-size:10px;color:var(--muted);font-weight:700;text-transform:uppercase;margin-bottom:8px">Prestataire signalé</div>'
          + '<div style="font-weight:800;font-size:15px">' + (prestData.nom || '—') + '</div>'
          + '<div style="font-size:12px;color:var(--accent);margin-top:2px">' + (prestData.metier || '—') + '</div>'
          + '<div style="font-size:12px;color:var(--muted);margin-top:2px">📍 ' + (prestData.ville || '—') + '</div>'
          + '<div style="margin-top:6px">' + (prestData.banni ? '<span style="color:var(--err);font-size:11px;font-weight:700">🚫 Banni</span>' : prestData.verifie ? '<span style="color:var(--ok);font-size:11px;font-weight:700">✓ Vérifié</span>' : '<span style="color:var(--muted);font-size:11px">Non vérifié</span>') + '</div>';
        if (photoSrc || selfieSrc) {
          inner += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">';
          if (photoSrc) inner += '<div><div style="font-size:10px;color:var(--muted);font-weight:700;margin-bottom:4px">PIÈCE</div><img id="sdp-photo" src="' + photoSrc + '" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;cursor:zoom-in"/></div>';
          if (selfieSrc) inner += '<div><div style="font-size:10px;color:var(--muted);font-weight:700;margin-bottom:4px">SELFIE</div><img id="sdp-selfie" src="' + selfieSrc + '" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;cursor:zoom-in"/></div>';
          inner += '</div>';
        }
        inner += '</div>';
      }

      inner += '<div style="background:var(--card);border:1.5px solid var(--border);border-radius:16px;padding:14px;margin-bottom:20px">'
        + '<div style="font-size:10px;color:var(--muted);font-weight:700;text-transform:uppercase;margin-bottom:8px">Historique avertissements (' + avertHistory.length + ')</div>';
      if (avertHistory.length === 0) {
        inner += '<div style="font-size:12px;color:var(--muted)">Aucun avertissement précédent</div>';
      } else {
        avertHistory.forEach(function (a) {
          var d = a.creeLe ? new Date(a.creeLe.toDate ? a.creeLe.toDate() : a.creeLe).toLocaleDateString('fr-FR') : '—';
          inner += '<div style="padding:8px 0;border-bottom:1px solid var(--border)"><div style="font-size:11px;color:var(--warn);font-weight:700">⚠️ ' + d + '</div><div style="font-size:12px;margin-top:3px">' + a.message + '</div></div>';
        });
      }
      inner += '</div>';

      inner += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">'
        + '<button id="btn-avert" style="padding:14px;background:rgba(245,158,11,.1);border:1.5px solid rgba(245,158,11,.4);border-radius:14px;color:var(--gold);font-weight:800;font-size:13px;cursor:pointer">⚠️ Avertissement</button>'
        + '<button id="btn-ban" style="padding:14px;background:rgba(239,68,68,.1);border:1.5px solid rgba(239,68,68,.4);border-radius:14px;color:var(--err);font-weight:800;font-size:13px;cursor:pointer">🚫 Bannir</button>'
        + '</div>'
        + '<button id="btn-reject-sig" style="width:100%;padding:13px;background:var(--card);border:1.5px solid var(--border);border-radius:14px;color:var(--muted);font-weight:700;font-size:13px;cursor:pointer">✓ Rejeter le signalement</button>'
        + '</div>';

      modal.innerHTML = inner;
      document.body.appendChild(modal);

      document.getElementById('sig-detail-back').addEventListener('click', function () { modal.remove(); });
      var pEl = document.getElementById('sdp-photo'), sEl = document.getElementById('sdp-selfie');
      if (pEl) pEl.addEventListener('click', function () { openImageZoom(photoSrc); });
      if (sEl) sEl.addEventListener('click', function () { openImageZoom(selfieSrc); });

      document.getElementById('btn-avert').addEventListener('click', function () {
        modal.remove();
        envoyerAvertissement(sg.prestataireUid, sg.prestataireNom || (prestData && prestData.nom) || '—', sigId, nbAvert);
      });
      document.getElementById('btn-ban').addEventListener('click', function () {
        modal.remove();
        bannirUtilisateur(sg.prestataireUid, sg.prestataireNom || (prestData && prestData.nom) || '—', sigId);
      });
      document.getElementById('btn-reject-sig').addEventListener('click', async function () {
        try { await db.collection('signalements').doc(sigId).update({ statut: 'traite' }); showToast('Signalement rejeté.'); }
        catch (e) { showToast('Erreur: ' + e.message, 'var(--err)'); }
        modal.remove(); renderAdminSigs();
      });
    }

    function envoyerAvertissement(uid, nom, sigId, currentCount) {
      var old = document.getElementById('avert-modal'); if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'avert-modal';
      modal.innerHTML = '<div class="modal-sheet" style="padding:0 0 28px"><div class="modal-handle"></div><div style="padding:20px 18px 0">'
        + '<div style="font-size:17px;font-weight:800;margin-bottom:4px">⚠️ Avertissement</div>'
        + '<div style="font-size:12px;color:var(--muted);margin-bottom:14px">' + nom + '</div>'
        + '<div style="margin-bottom:14px"><div style="font-size:12px;font-weight:700;color:var(--text2);margin-bottom:8px">Message d\'avertissement</div>'
        + '<textarea id="avert-msg" rows="4" placeholder="Expliquez la raison de cet avertissement..." style="width:100%;padding:11px 12px;border-radius:12px;border:1.5px solid var(--border);background:var(--card);color:var(--text);font-size:13px;resize:none;box-sizing:border-box"></textarea></div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
        + '<button id="avert-cancel" style="padding:13px;border-radius:14px;border:1.5px solid var(--border);background:var(--card);color:var(--muted);font-weight:700;font-size:14px;cursor:pointer">Annuler</button>'
        + '<button id="avert-send" style="padding:13px;border-radius:14px;border:none;background:var(--gold);color:#fff;font-weight:800;font-size:14px;cursor:pointer">Envoyer</button>'
        + '</div></div></div>';
      document.body.appendChild(modal);
      modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
      document.getElementById('avert-cancel').addEventListener('click', function () { modal.remove(); });
      document.getElementById('avert-send').addEventListener('click', async function () {
        var msg = document.getElementById('avert-msg').value.trim();
        if (!msg) { showToast('Le message est obligatoire.', 'var(--err)'); return; }
        var btn = document.getElementById('avert-send');
        if (btn) { btn.textContent = 'Envoi...'; btn.disabled = true; }
        try {
          var newCount = (currentCount || 0) + 1;
          await Promise.all([
            db.collection('avertissements').add({ uid, nom, message: msg, adminUid: STATE.user.uid, creeLe: firebase.firestore.FieldValue.serverTimestamp() }),
            db.collection('users').doc(uid).update({ avertissements: newCount }),
            db.collection('notifications').add({ uid, type: 'avertissement', message: msg, lu: false, creeLe: firebase.firestore.FieldValue.serverTimestamp() })
          ]);
          if (sigId) await db.collection('signalements').doc(sigId).update({ statut: 'traite' }).catch(() => { });
          showToast('⚠️ Avertissement envoyé.');
          modal.remove();
          if (newCount >= 3 && confirm('⚠️ Ce profil a maintenant ' + newCount + ' avertissements. Voulez-vous le bannir ?')) {
            bannirUtilisateur(uid, nom, null); return;
          }
          renderAdminSigs();
        } catch (e) {
          showToast('Erreur: ' + e.message, 'var(--err)');
          if (btn) { btn.textContent = 'Envoyer'; btn.disabled = false; }
        }
      });
    }

    async function bannirUtilisateur(uid, nom, sigId) {
      var raison = prompt('Raison du bannissement :', 'Violation des conditions d\'utilisation');
      if (raison === null) return;
      try {
        await db.collection('users').doc(uid).update({ banni: true, bannedAt: firebase.firestore.FieldValue.serverTimestamp(), bannedReason: raison || 'Violation des CGU' });
        if (sigId) await db.collection('signalements').doc(sigId).update({ statut: 'traite' }).catch(() => { });
        await db.collection('notifications').add({ uid, type: 'banni', message: 'Votre compte a été suspendu. Contactez le support : konekt.cm@gmail.com', lu: false, creeLe: firebase.firestore.FieldValue.serverTimestamp() });
        showToast('🚫 ' + nom + ' a été banni.', 'var(--err)');
        renderAdminSigs();
      } catch (e) { showToast('Erreur: ' + e.message, 'var(--err)'); }
    }

    function ouvrirGestionUser(uid, nom, currentCount) {
      var old = document.getElementById('user-mgmt-modal'); if (old) old.remove();
      var modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'user-mgmt-modal';
      modal.innerHTML = '<div class="modal-sheet" style="padding:0 0 28px"><div class="modal-handle"></div><div style="padding:20px 18px 0">'
        + '<div style="font-size:17px;font-weight:800;margin-bottom:4px">⚙️ Gérer l\'utilisateur</div>'
        + '<div style="font-size:12px;color:var(--muted);margin-bottom:18px">' + nom + '</div>'
        + '<div style="display:flex;flex-direction:column;gap:10px">'
        + '<button id="umgmt-avert" style="padding:14px;background:rgba(245,158,11,.1);border:1.5px solid rgba(245,158,11,.4);border-radius:14px;color:var(--gold);font-weight:800;font-size:14px;cursor:pointer">⚠️ Envoyer un avertissement</button>'
        + '<button id="umgmt-ban" style="padding:14px;background:rgba(239,68,68,.1);border:1.5px solid rgba(239,68,68,.4);border-radius:14px;color:var(--err);font-weight:800;font-size:14px;cursor:pointer">🚫 Bannir ce compte</button>'
        + '<button id="umgmt-cancel" style="padding:13px;background:var(--card);border:1.5px solid var(--border);border-radius:14px;color:var(--muted);font-weight:700;font-size:14px;cursor:pointer">Annuler</button>'
        + '</div></div></div>';
      document.body.appendChild(modal);
      modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
      document.getElementById('umgmt-cancel').addEventListener('click', function () { modal.remove(); });
      document.getElementById('umgmt-avert').addEventListener('click', function () { modal.remove(); envoyerAvertissement(uid, nom, null, currentCount); });
      document.getElementById('umgmt-ban').addEventListener('click', function () { modal.remove(); bannirUtilisateur(uid, nom, null); });
    }

    async function cloturerSig(id) {
      try {
        await db.collection('signalements').doc(id).update({ statut: 'cloture' });
        showToast('✅ Signalement clôturé.');
      } catch (e) { showToast('Erreur: ' + e.message, 'var(--err)'); }
      renderAdminSigs();
    }

    async function supprimerSig(id) {
      if (!confirm('Supprimer définitivement ce signalement ?')) return;
      try {
        await db.collection('signalements').doc(id).delete();
        showToast('🗑️ Signalement supprimé.');
      } catch (e) { showToast('Erreur: ' + e.message, 'var(--err)'); }
      renderAdminSigs();
    }

    // ══════════════════════════════════════════════
    //  BOOT
    // ══════════════════════════════════════════════


    // Boot - wrap in try/catch to handle any errors
    try {
      var _visited = false;
      try { _visited = !!localStorage.getItem('konekt_visited'); } catch (e) { }
      if (_visited) { STATE.screen = 'welcome'; }
      render();
      try { setTimeout(function () { localStorage.setItem('konekt_visited', '1'); }, 3000); } catch (e) { }
    } catch (err) {
      document.body.style.background = '#071428';
      document.body.innerHTML = '<div style="color:#fff;padding:40px;text-align:center"><div style="font-size:48px">⚠️</div><div style="margin-top:16px;font-size:16px">Erreur de démarrage</div><div style="margin-top:8px;font-size:12px;opacity:.7">' + err.message + '</div></div>';
    }

    // Alias de fonctions pour compatibilité avec les onclick HTML
    // (certains boutons référencent ces noms historiques)
    function submitReview(prestId, reviewId) { saveReview(prestId, reviewId); }
    function editReview(prestId) { openReviewModal(prestId); }
    function openOrderModal() { openNewOrder(); }
    function submitOrder() {
      var btn = document.getElementById('ord-save');
      if (btn) btn.click();
    }
    function adminApprove(id) { validerPrest(id, 'ok'); }
    function adminReject(id) { validerPrest(id, 'non'); }
    function deleteAccount() {
      if (!STATE.user || !STATE.user.uid) { showToast('Non connecté', 'var(--err)'); return; }
      if (!confirm('Supprimer définitivement ton compte ? Cette action est irréversible.')) return;
      const uid = STATE.user.uid;
      const cu = auth.currentUser;
      db.collection('users').doc(uid).delete()
        .then(function () { return cu ? cu.delete() : Promise.resolve(); })
        .then(function () {
          STATE.user = null; STATE.screen = 'welcome'; render();
          showToast('Compte supprimé');
        })
        .catch(function (e) { showToast('Erreur suppression: ' + e.message, 'var(--err)'); });
    }

    // Global click handler for dynamically rendered buttons
    document.addEventListener('click', function (e) {
      if (e.target && e.target.id === 'go-login-btn') {
        STATE.screen = 'login'; render();
      }
    });

    function togglePass(id, btn) {
      const inp = document.getElementById(id);
      if (inp.type === 'password') {
        inp.type = 'text';
        btn.innerHTML = '🙈';
      } else {
        inp.type = 'password';
        btn.innerHTML = '👁️';
      }
    }

    auth.onAuthStateChanged(async function (user) {
      if (user) {
        try {
          await user.reload();
          await db.collection('users').doc(user.uid).set({ online: true, emailVerified: !!user.emailVerified }, { merge: true });
          if (STATE.user && STATE.user.uid === user.uid) {
            STATE.user.emailVerified = !!user.emailVerified;
          }
        } catch (e) { }
      }
    });


    window.addEventListener('beforeunload', function () {
      if (STATE.user && STATE.user.uid) {
        try { db.collection('users').doc(STATE.user.uid).update({ online: false }); } catch (e) { }
      }
    });
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js')
          .catch(err => console.warn('SW registration failed:', err));
      });
    }











/* ============================================================
   KoneKt — NOTIFICATIONS PUSH FCM
   ============================================================ */
const KONEKT_FCM_VAPID_KEY = "BL7JwBGRxNL2-A6KLn08MbOlHkKaCUtsp1LlS0k-kkKX3B0PEnij5lbgH-johyH1LgAr4W2HfKS1Wsb62GEy5Yk";

async function initKoneKtPushNotifications() {
  try {
    if (!window.firebase || !firebase.messaging) return;
    if (!("Notification" in window) || !("serviceWorker" in navigator)) return;

    const u = STATE.user || {};
    if (!u.uid) return;

    if (KONEKT_FCM_VAPID_KEY === "BL7JwBGRxNL2-A6KLn08MbOlHkKaCUtsp1LlS0k-kkKX3B0PEnij5lbgH-johyH1LgAr4W2HfKS1Wsb62GEy5Yk") {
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

