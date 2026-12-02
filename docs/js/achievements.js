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
     requires id d'un autre succès (ou liste d'ids) : celui-ci reste verrouillé
              et caché jusqu'à ce que tous soient débloqués (facultatif)
     dream   true = affiché comme « succès rêve » (facultatif)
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
     viral        nombre de singles viraux      { type:"viral", count:3, artist?:"id" }
     together     plusieurs artistes signés en même temps
                  { type:"together", artists:["tkkf","d4lynn","gu1th4r"] }
     feat         une sortie A feat. B (ou B feat. A)
                  { type:"feat", artists:["luther","laylow"], kind:"single"|"project"|"any" }
     ovr          note globale d'un artiste     { type:"ovr", value:90, artist?:"id" }
     upgrades     améliorations au max (niv. 5) { type:"upgrades", count:6, artist?:"id" }
     year         atteindre une année de jeu    { type:"year", year:2030 }
     victories    Victoires du rap remportées   { type:"victories", count:1 }
     venue        concert dans une salle        { type:"venue", venue:"zenith"|"bercy"|"sdf"|..., full?:true }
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

  // ---------- La nouvelle vague : TKKF, Gu1th4r, D4lynn ----------
  { id: "tkkf_sign", icon: "⚡", title: "Rage contrôlée", desc: "Signer TKKF.", reward: 15000,
    when: { type: "sign", artist: "tkkf" } },
  { id: "tkkf_viral", icon: "🌀", title: "Pogo général", desc: "Faire un single viral avec TKKF.", reward: 60000,
    when: { type: "viral", artist: "tkkf", count: 1 } },
  { id: "tkkf_top50", icon: "📈", title: "TKKF dans le game", desc: "Emmener TKKF dans le top 50 live.", reward: 120000,
    when: { type: "rank", artist: "tkkf", rank: 50 } },
  { id: "guitar_sign", icon: "🎸", title: "Corde sensible", desc: "Signer Gu1th4r.", reward: 15000,
    when: { type: "sign", artist: "gu1th4r" } },
  { id: "guitar_hero", icon: "🤘", title: "Guitar hero", desc: "Monter la note globale de Gu1th4r à 75.", reward: 100000,
    when: { type: "ovr", artist: "gu1th4r", value: 75 } },
  { id: "guitar_etb", icon: "🗑️", title: "Gu1th4r vide son disque dur", desc: "Sortir un Empty the bin de Gu1th4r.", reward: 25000,
    when: { type: "projects", artist: "gu1th4r", kind: "etb", count: 1 } },
  { id: "dalynn_sign", icon: "💗", title: "Signal D4lynn", desc: "Signer D4lynn.", reward: 15000,
    when: { type: "sign", artist: "d4lynn" } },
  { id: "dalynn_gold", icon: "📀", title: "D4lynn certifiée", desc: "Un single de D4lynn certifié Or.", reward: 120000,
    when: { type: "cert", level: "or", kind: "single", artist: "d4lynn" } },
  { id: "dalynn_album", icon: "💿", title: "Premier album de D4lynn", desc: "Sortir un album de D4lynn.", reward: 50000,
    when: { type: "projects", artist: "d4lynn", kind: "album", count: 1 } },
  { id: "new_wave", icon: "🌊", title: "La nouvelle vague", desc: "Avoir TKKF, Gu1th4r et D4lynn signés en même temps.", reward: 200000,
    when: { type: "together", artists: ["tkkf", "gu1th4r", "d4lynn"] } },
  // Succès rêve : révélé quand la nouvelle vague est réunie
  // ---------- Succès rêves : cachés tant que le label n'a pas de disque d'or ----------
  { id: "dream_luther_laylow", icon: "🌙", title: "Le rêve", desc: "Sortir un single Luther feat. Laylow (ou Laylow feat. Luther).", reward: 1500000,
    requires: ["gold", "new_wave"], dream: true,
    when: { type: "feat", artists: ["luther", "laylow"], kind: "single" } },
  { id: "dream_ziak_laylow", icon: "🎭", title: "Masques et lunettes", desc: "Sortir un single Ziak feat. Laylow (ou l'inverse).", reward: 1200000,
    requires: "gold", dream: true,
    when: { type: "feat", artists: ["ziak", "laylow"], kind: "single" } },
  { id: "dream_jul_freeze", icon: "👽", title: "L'ovni et le Chen", desc: "Sortir un single Jul feat. Freeze Corleone (ou l'inverse).", reward: 1200000,
    requires: "gold", dream: true,
    when: { type: "feat", artists: ["jul", "freeze-corleone"], kind: "single" } },
  { id: "dream_kekra_lomepal", icon: "🌗", title: "Cagoule et piano", desc: "Sortir un single Kekra feat. Lomepal (ou l'inverse).", reward: 1000000,
    requires: "gold", dream: true,
    when: { type: "feat", artists: ["kekra", "lomepal"], kind: "single" } },

  // ---------- Tournées ----------
  { id: "venue_zenith", icon: "🏛️", title: "Premier Zénith", desc: "Jouer au Zénith de Paris.", reward: 40000,
    when: { type: "venue", venue: "zenith" } },
  { id: "venue_bercy", icon: "🏟️", title: "Bercy complet", desc: "Remplir l'Accor Arena.", reward: 250000,
    when: { type: "venue", venue: "bercy", full: true } },
  { id: "venue_sdf", icon: "🏆", title: "Stade de France complet", desc: "Remplir le Stade de France.", reward: 1000000,
    when: { type: "venue", venue: "sdf", full: true } },

  // ---------- Victoires ----------
  { id: "victoire1", icon: "🏆", title: "Première Victoire", desc: "Remporter une Victoire du rap.", reward: 100000,
    when: { type: "victories", count: 1 } },
  { id: "victoire5", icon: "👑", title: "Collectionneur", desc: "Remporter 5 Victoires du rap.", reward: 500000,
    when: { type: "victories", count: 5 } },

  // ---------- Business ----------
  { id: "millionaire", icon: "💰", title: "Millionnaire", desc: "Avoir 1 M€ en trésorerie.", reward: 0,
    when: { type: "cash", amount: 1000000 } },
  { id: "rep80", icon: "🏛️", title: "Label légendaire", desc: "Atteindre 80 de réputation.", reward: 250000,
    when: { type: "rep", value: 80 } },
];
