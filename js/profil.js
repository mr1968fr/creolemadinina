/* Créole Madinina — profils & suivi personnalisé (100 % navigateur)
   Pas de serveur : chaque appareil garde ses profils dans localStorage.
   Le mot de passe est haché (SHA-256 salé quand crypto.subtle est dispo,
   sinon petite empreinte de secours) : c'est un cadenas de courtoisie
   pour la famille, pas une protection contre un bidouilleur — toute la
   donnée vit sur l'appareil. */
(function(){
"use strict";
var K_PROFILS="madininaProfils", K_ACTIF="madininaProfilActif";

function lire(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function ecrire(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}

function djb2(s){var h=5381;for(var i=0;i<s.length;i++){h=((h<<5)+h+s.charCodeAt(i))&0x7fffffff}return "d"+h.toString(36)}
function hasher(mdp,sel){
  var brut=sel+"::"+mdp;
  if(window.crypto&&crypto.subtle&&crypto.subtle.digest&&window.isSecureContext!==false){
    var donnees=new TextEncoder().encode(brut);
    return crypto.subtle.digest("SHA-256",donnees).then(function(buf){
      var t=new Uint8Array(buf),s="";
      for(var i=0;i<t.length;i++)s+=("0"+t[i].toString(16)).slice(-2);
      return "s256$"+s;
    });
  }
  return Promise.resolve(djb2(brut));
}

var M={
  profils:function(){return lire(K_PROFILS,{})},
  actif:function(){return lire(K_ACTIF,null)},

  listeCodes:function(){return Object.keys(M.profils()).sort()},

  creer:function(code,mdp){
    code=(code||"").trim().toLowerCase();
    if(!code)return Promise.resolve({ok:false,erreur:"Choisis un prénom ou un pseudo."});
    if(!/^[a-z0-9 _-]{2,20}$/.test(code))return Promise.resolve({ok:false,erreur:"2 à 20 lettres/chiffres, sans accent ni majuscule."});
    if(!mdp||mdp.length<4)return Promise.resolve({ok:false,erreur:"Mot de passe : 4 caractères minimum."});
    var p=M.profils();
    if(p[code])return Promise.resolve({ok:false,erreur:"Ce pseudonyme existe déjà sur cet appareil."});
    var sel=(""+Date.now()).slice(-6)+code.length;
    return hasher(mdp,sel).then(function(h){
      p[code]={sel:sel,hash:h,creeLe:new Date().toISOString(),lecons:{}};
      ecrire(K_PROFILS,p);
      ecrire(K_ACTIF,code);
      return {ok:true,code:code};
    });
  },

  connecter:function(code,mdp){
    code=(code||"").trim().toLowerCase();
    var p=M.profils(),f=p[code];
    if(!f)return Promise.resolve({ok:false,erreur:"Profil inconnu sur cet appareil."});
    return hasher(mdp,f.sel).then(function(h){
      if(h!==f.hash)return {ok:false,erreur:"Mot de passe incorrect."};
      ecrire(K_ACTIF,code);
      return {ok:true,code:code};
    });
  },

  deconnecter:function(){try{localStorage.removeItem(K_ACTIF)}catch(e){}},

  /* ----- suivi des leçons ----- */
  lecons:function(){
    var a=M.actif();if(!a)return null;
    var p=M.profils();return p[a]?p[a].lecons:null;
  },
  etatLecon:function(id){
    var l=M.lecons();return l&&l[id]?l[id]:null;
  },
  termine:function(id,score,total){
    var a=M.actif();if(!a)return;
    var p=M.profils(),f=p[a];if(!f)return;
    var eu=f.lecons[id]||{};
    var meilleur=Math.max(score,(eu.quiz&&eu.quiz.s)||0);
    var hist=eu.hist||[];
    hist.push({d:new Date().toISOString().slice(0,10),s:score,t:total});
    if(hist.length>20)hist=hist.slice(-20);
    f.lecons[id]={ok:true,quiz:{s:meilleur,t:total},date:new Date().toISOString().slice(0,10),dernier:score,hist:hist};
    ecrire(K_PROFILS,p);
  },
  /* Score enregistré à la fin d'un quiz : termine la leçon si score ≥ moitié,
     conserve le meilleur score, et empile la tentative dans l'historique
     (20 dernières par leçon : date + score). */
  scoreLecon:function(id,s,t){
    var a=M.actif();if(!a)return;
    var p=M.profils(),f=p[a];if(!f)return;
    var eu=f.lecons[id]||{};
    var meilleur=Math.max(s,(eu.quiz&&eu.quiz.s)||0);
    var hist=eu.hist||[];
    hist.push({d:new Date().toISOString().slice(0,10),s:s,t:t});
    if(hist.length>20)hist=hist.slice(-20);
    f.lecons[id]={ok:(eu.ok||s>=Math.ceil(t/2)),quiz:{s:meilleur,t:t},date:new Date().toISOString().slice(0,10),dernier:s,hist:hist};
    ecrire(K_PROFILS,p);
  },

  nbTerminees:function(total){
    var l=M.lecons()||{};var n=0;
    for(var id in l)if(l[id]&&l[id].ok)n++;
    return n;
  },

  /* Petite puce cliquable affichant le profil actif (ou invitant à se connecter). */
  puce:function(el,lien){
    lien=lien||"../mon-espace/";
    var d=typeof el==="string"?document.querySelector(el):el;
    if(!d)return;
    var a=M.actif();
    d.innerHTML='<a href="'+lien+'" style="text-decoration:none;font-weight:800;font-size:.82rem;border:1.5px solid var(--line,#d9e1eb);border-radius:999px;padding:6px 13px;color:inherit;background:rgba(255,255,255,.7)">'+
      (a?'👤 '+a.charAt(0).toUpperCase()+a.slice(1):'👤 Se connecter')+'</a>';
  }
};
window.MADININA=M;
})();
