// Bulle Chifouri : s'affiche en bas à droite de n'importe quelle page du site
(function () {
  if (document.getElementById('chf-bulle')) return;

  var css = document.createElement('style');
  css.textContent =
    '#chf-bulle{position:fixed;right:22px;bottom:22px;z-index:9998;display:flex;align-items:center;gap:10px;' +
    'padding:10px 18px 10px 10px;border:0;border-radius:999px;cursor:pointer;font:700 16px system-ui,Segoe UI,sans-serif;' +
    'color:#fff;background:linear-gradient(90deg,#16906b,#22d3ee);box-shadow:0 10px 28px #0007;transition:transform .2s}' +
    '#chf-bulle:hover{transform:translateY(-3px) scale(1.03)}' +
    '#chf-bulle img{width:40px;height:40px;border-radius:50%;background:#e9f5f0;object-fit:cover;object-position:left top}' +
    '#chf-panneau{position:fixed;right:22px;bottom:88px;z-index:9999;width:400px;height:600px;max-width:calc(100vw - 24px);' +
    'max-height:calc(100vh - 110px);border-radius:18px;overflow:hidden;background:#f4f8f6;border:2px solid #16906b;' +
    'box-shadow:0 20px 50px #000a;display:none;flex-direction:column}' +
    '#chf-panneau.on{display:flex;animation:chfup .25s both}' +
    '@keyframes chfup{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}' +
    '#chf-panneau .chf-top{display:flex;justify-content:space-between;align-items:center;padding:8px 14px;' +
    'background:#132c47;color:#fff;font:700 15px system-ui,Segoe UI,sans-serif}' +
    '#chf-panneau .chf-top button{background:none;border:0;color:#fff;font-size:22px;cursor:pointer}' +
    '#chf-panneau iframe{flex:1;width:100%;border:0;background:#f4f8f6}';
  document.head.appendChild(css);

  var bulle = document.createElement('button');
  bulle.id = 'chf-bulle';
  bulle.type = 'button';
  bulle.setAttribute('aria-label', 'Ouvrir Chifouri, assistant de voyage');
  bulle.innerHTML = '<img src="chifouri.png" alt=""><span>Chifouri</span>';

  var panneau = document.createElement('div');
  panneau.id = 'chf-panneau';
  panneau.innerHTML = '<div class="chf-top"><span>Chifouri, assistant de voyage</span>' +
    '<button type="button" aria-label="Fermer">&times;</button></div>';
  var cadre = null;

  function styleCompact() {
    try {
      var d = cadre.contentDocument;
      var s = d.createElement('style');
      s.textContent = 'header{padding:6px 12px!important;border-bottom-width:3px!important}' +
        '.mascotte{height:42px!important}header h1{font-size:18px!important}header p,.liens{display:none!important}' +
        '#progression{padding:4px 12px!important}.statut{margin-top:2px!important}' +
        '.msg{font-size:15px!important}.etapes{font-size:11px!important}';
      d.head.appendChild(s);
    } catch (e) {}
  }

  function basculer() {
    var ouvert = panneau.classList.toggle('on');
    if (ouvert && !cadre) {
      cadre = document.createElement('iframe');
      cadre.title = 'Chifouri';
      cadre.src = 'chifouri.html';
      cadre.addEventListener('load', styleCompact);
      panneau.appendChild(cadre);
    }
    if (!ouvert && window.TR) {            // rafraîchit la page après une réservation
      try { window.TR.chargerTrajets(); window.TR.mesBillets(); } catch (e) {}
    }
  }

  bulle.addEventListener('click', basculer);
  panneau.querySelector('.chf-top button').addEventListener('click', basculer);
  document.body.appendChild(panneau);
  document.body.appendChild(bulle);
})();
