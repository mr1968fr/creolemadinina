/* Créole Madinina — banque de mots audio authentiques (extraits radio / chansons)
   Un seul bouton 🔊 partout : <button class="jm" data-mot="bonjou"></button>
   Les fichiers vivent dans /audio/mots/<mot>.mp3 (noms normalisés, sans accent).
   S'il n'y a pas de fichier, le bouton se grise discrètement. */
(function(){
"use strict";
/* Banque : mot -> variations disponibles (plusieurs voix d'un même mot) */
var BANQUE = {
  // leçon 1
  "bonjou":   ["bonjou_1","bonjou_2","bonjou_3"],
  "sa-ou-fe": ["sa-ou-fe_2","sa-ou-fe_4"],
  "merci":    ["merci_1","merci_2"],
  "bonswè":   ["bonswè_1"],
  "parle":    ["parle_2","parle_3"],
  // leçon 3
  "san":      ["san_1","san_2","san_4"],
  // leçon 5
  "ale":      ["ale_1"], "travay": ["travay_1"], "jwe": ["jwe_1"],
  "matin":    ["matin_1","matin_2"], "midi": ["midi_1"],
  // leçon 6
  "souple":   ["souple_1"],
  "aswe":     ["aswe_2"],
  // bonus chanson
  "foulard":  ["foulard_2"], "madras": ["madras_2"],
  "kreyol":   ["kreyol_1","kreyol_2","kreyol_4"],
  // vague 4 — episodes radio cibles (selection ecoutee du 18/10/2026)
  "lendi":    ["lendi_1"], "dimanch": ["dimanch_1"],
  "twa":      ["twa_1"], "sis": ["sis_1"], "dis": ["dis_1"],
  "soley":    ["soley_1","soley_2"], "cho": ["cho_1"]
};

var CHEMIN = null; /* calculé à la première utilisation */
function base(){
  if(CHEMIN !== null) return CHEMIN;
  var s = document.querySelector('script[data-mots-base]');
  if(s) CHEMIN = s.getAttribute('data-mots-base');
  else {
    /* auto : js/mots.js est chargé depuis <racine>/js/ -> audio dans <racine>/audio/mots/ */
    var scripts = document.getElementsByTagName('script');
    for(var i=0;i<scripts.length;i++){
      var src = scripts[i].src||"";
      var p = src.lastIndexOf("js/mots.js");
      if(p>=0){ CHEMIN = src.slice(0,p)+"audio/mots/"; break; }
    }
    if(CHEMIN===null) CHEMIN = "../audio/mots/";
  }
  return CHEMIN;
}

var jouant = null;
function jouer(btn,fichier){
  var url = base()+fichier+".mp3";
  if(jouant){ jouant.pause(); }
  if(btn._a && !btn._a.ended){ btn._a.pause(); }
  var a = btn._a = btn._a || new Audio();
  a.src = url; jouant = a;
  btn.classList.add("on");
  a.onended = a.onerror = function(){ btn.classList.remove("on"); if(a.error) btn.classList.add("absent"); };
  a.play().catch(function(){ btn.classList.add("absent"); });
}

function brancher(racine){
  (racine||document).querySelectorAll("button.jm[data-mot], span.jm[data-mot]").forEach(function(el){
    if(el._jm) return; el._jm = true;
    var mot = el.getAttribute("data-mot"), fichiers = BANQUE[mot];
    el.classList.add("pret");
    el.setAttribute("role","button");
    el.setAttribute("title","🔊 Écouter « "+mot+" »");
    if(el.tagName==="SPAN"){ el.tabIndex = 0; }
    var go = function(){
      if(!fichiers){ el.classList.add("absent"); return; }
      /* rotation : une autre voix à chaque clic si plusieurs versions */
      var i = (el._i||0) % fichiers.length; el._i = (el._i||0)+1;
      jouer(el,fichiers[i]);
    };
    el.addEventListener("click",function(e){ e.preventDefault(); e.stopPropagation(); go(); });
    el.addEventListener("keydown",function(e){ if(e.key===" "||e.key==="Enter"){ e.preventDefault(); go(); } });
  });
}

/* Puce CSS inline : aucun fichier externe requis */
var css = document.createElement("style");
css.textContent =
 ".jm{display:inline-grid;place-items:center;width:24px;height:24px;vertical-align:-4px;margin-left:6px;border-radius:50%;border:1.5px solid var(--line,#e5e5d9);background:#fff;cursor:pointer;font-size:12px;line-height:1;transition:background .15s,border-color .15s}" +
 ".jm:before{content:'🔊';filter:grayscale(.25);opacity:.75}" +
 ".jm:hover{border-color:var(--hibis,var(--green,#c2185b));background:#fce4ec}" +
 ".jm.on{background:#e4f2e5;border-color:#2e7d32}" +
 ".jm.absent{opacity:.35;pointer-events:none}";
document.head.appendChild(css);

/* Joue un mot de la banque (voix au hasard s'il y en a plusieurs). Renvoie true si joué. */
function jouerMot(mot){
  var f = BANQUE[mot];
  if(!f) return false;
  if(jouant){ jouant.pause(); }
  var a = new Audio(base()+f[Math.floor(Math.random()*f.length)]+".mp3");
  jouant = a; a.play().catch(function(){});
  return true;
}

window.MADMOTS = { BANQUE: BANQUE, brancher: brancher, base: base, jouerMot: jouerMot };
if(document.readyState==="loading"){ document.addEventListener("DOMContentLoaded",function(){brancher()}); }
else { brancher(); }
})();
