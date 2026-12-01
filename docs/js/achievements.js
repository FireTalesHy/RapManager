/* ============================================================
   RAP MANAGER — Succès
   ------------------------------------------------------------
   Ajoute un succès en copiant un bloc. Champs :
     id      identifiant unique (sans espace)
     icon    un emoji
     title   nom du succès
     desc    ce qu'il faut faire
     reward  prime en € quand il est débloqué (0 = aucune)
     secret  true = caché tant qu'il n'est pas débloqué (facultatif)
     when    la condition (voir les types ci-dessous)

   Types de conditions (champ "type") :
     rank         un artiste du label atteint un rang au classement live
                  { type:"rank", artist:"luther", rank:1 }
                  artist : id d'un rappeur (nom en minuscules, tirets),
                           "fictif" (un talent fictif), ou "any" (n'importe lequel)
     projects     nombre de sorties (12 mois glissants pour un artiste précis,
                  depuis le début pour "any" ; "fictif" = un même talent fictif)
                  { type:"projects", artist:"laylow", kind:"album", count:2 }
                  kind : "album", "ep", "single", "etb" (Empty the bin) ou "project" (EP + album)
     cert         une certification
                  { type:"cert", level:"or"|"platine"|"diamant", kind:"single"|"project"|"any", artist?:"id" }
     sign         signer un artiste précis      { type:"sign", artist:"ninho" }
     roster       taille du roster              { type:"roster", count:5 }
     cash         trésorerie                    { type:"cash", amount:1000000 }
     rep          réputation du label           { type:"rep", value:80 }
     viral        nombre de singles viraux      { type:"viral", count:3 }
     ovr          note globale d'un artiste     { type:"ovr", value:90, artist?:"id" }
     upgrades     améliorations au max (niv. 5) { type:"upgrades", count:6, artist?:"id" }
     year         atteindre une année de jeu    { type:"year", year:2030 }
     sales        ventes totales du label       { type:"sales", amount:1000000 }
     all          toutes les conditions de la liste "of"
                  { type:"all", of:[ {...}, {...} ] }
   ============================================================ */
window.ACHIEVEMENTS = [
  // ---------- Premiers pas ----------
  { id: "first_single", icon: "🎵", title: "Premier son", desc: "Sortir ton premier single.", reward: 5000,
    when: { type: "projects", artist: "any", kind: "single", count: 1 } },
  { id: "etb1", icon: "🗑️", title: "Fonds de tiroir", desc: "Sortir un Empty the bin.", reward: 10000,
    when: { type: "projects", artist: "any", kind: "etb", count: 1 } },
  { id: "first_album", icon: "💿", title: "L'album de la maturité", desc: "Sortir un premier album.", reward: 20000,
    when: { type: "projects", artist: "any", kind: "album", count: 1 } },
  { id: "crew", icon: "👥", title: "Le crew", desc: "Avoir 5 artistes signés en même temps.", reward: 50000,
    when: { type: "roster", count: 5 } },

  // ---------- Certifications ----------
  { id: "gold", icon: "📀", title: "Disque d'or", desc: "Décrocher une certification Or.", reward: 30000,
    when: { type: "cert", level: "or", kind: "any" } },
  { id: "diamond_single", icon: "💎", title: "Single diamant", desc: "Un single certifié Diamant (50 M de streams).", reward: 200000,
    when: { type: "cert", level: "diamant", kind: "single" } },
  { id: "diamond_album", icon: "💠", title: "Album diamant", desc: "Un projet certifié Diamant (500 000 ventes).", reward: 500000,
    when: { type: "cert", level: "diamant", kind: "project" } },
  { id: "viral3", icon: "🔥", title: "Roi de TikTok", desc: "Faire 3 singles viraux.", reward: 60000,
    when: { type: "viral", count: 3 } },

  // ---------- Au sommet ----------
  { id: "fictif_top1", icon: "🌟", title: "Sorti de nulle part", desc: "Emmener un talent fictif N°1 du classement live.", reward: 1000000,
    when: { type: "rank", artist: "fictif", rank: 1 } },
  { id: "luther_top1", icon: "🩶", title: "Luther au sommet", desc: "Emmener Luther N°1 du classement live.", reward: 750000,
    when: { type: "rank", artist: "luther", rank: 1 } },
  { id: "top10_any", icon: "🔟", title: "Dans le top 10", desc: "Un de tes artistes entre dans le top 10 live.", reward: 100000,
    when: { type: "rank", artist: "any", rank: 10 } },

  // ---------- Défis d'artistes ----------
  { id: "laylow_2albums", icon: "🔴", title: "Laylow ne dort plus", desc: "Faire sortir 2 albums à Laylow en 12 mois.", reward: 300000,
    when: { type: "projects", artist: "laylow", kind: "album", count: 2 } },
  { id: "jul_machine", icon: "👽", title: "La machine Jul", desc: "Faire sortir 3 projets à Jul en 12 mois.", reward: 150000,
    when: { type: "projects", artist: "jul", kind: "project", count: 3 } },
  { id: "maxed", icon: "🧬", title: "Produit fini", desc: "Monter toutes les améliorations d'un artiste au niveau max.", reward: 120000,
    when: { type: "upgrades", count: 6 } },

  // ---------- Business ----------
  { id: "millionaire", icon: "💰", title: "Millionnaire", desc: "Avoir 1 M€ en trésorerie.", reward: 0,
    when: { type: "cash", amount: 1000000 } },
  { id: "rep80", icon: "🏛️", title: "Label légendaire", desc: "Atteindre 80 de réputation.", reward: 250000,
    when: { type: "rep", value: 80 } },
];
