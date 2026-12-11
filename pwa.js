(function () {
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  var standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone) return;
  var hero = document.querySelector(".hero");
  if (!hero) return;
  var box = document.createElement("div");
  box.style.cssText = "display:flex;justify-content:center";
  hero.appendChild(box);
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e;
    box.innerHTML = '<button class="pill" id="inst">Installa l\'app</button>';
    document.getElementById("inst").onclick = function () {
      deferred.prompt();
      deferred.userChoice.finally(function () { deferred = null; box.innerHTML = ""; });
    };
  });
  window.addEventListener("appinstalled", function () { box.innerHTML = ""; });
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
    box.innerHTML = '<span style="font-size:.85rem;opacity:.95">Per installarla: Condividi, poi Aggiungi alla schermata Home</span>';
  }
})();

/* Aggiornamento automatico: al ritorno nell'app controlla se c'è una versione nuova e ricarica. */
(function () {
  var first = null;
  function get() { return fetch("index.html", { cache: "no-store" }).then(function (r) { return r.text(); }); }
  get().then(function (t) { first = t; }).catch(function () {});
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible" || first === null) return;
    get().then(function (t) { if (t !== first) location.reload(); }).catch(function () {});
  });
})();
