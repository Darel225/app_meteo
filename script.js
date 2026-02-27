var cle_api = "090eb39eb098b7afdf78949bf51ff853";

// afficher la date du jour
var aujourd_hui = new Date();
document.getElementById("la-date").textContent = aujourd_hui.toLocaleDateString("fr-FR", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

// charger les pays au demarrage
chargerPays();

async function chargerPays() {
  var reponse = await fetch("https://restcountries.com/v3.1/all?fields=name,cca2,flags,capital,region,languages,timezones,capitalInfo");
  var pays = await reponse.json();

  pays.sort(function(a, b) {
    return a.name.common.localeCompare(b.name.common, "fr");
  });

  var select = document.getElementById("liste-pays");
  for (var i = 0; i < pays.length; i++) {
    var p = pays[i];
    var option = document.createElement("option");
    option.value = JSON.stringify({
      nom: p.name.common,
      code: p.cca2,
      drapeau: p.flags?.emoji || "",
      capitale: p.capital ? p.capital[0] : "",
      region: p.region || "",
      langue: p.languages ? Object.values(p.languages)[0] : "",
      fuseau: p.timezones ? p.timezones[0] : "",
      lat: p.capitalInfo?.latlng ? p.capitalInfo.latlng[0] : null,
      lng: p.capitalInfo?.latlng ? p.capitalInfo.latlng[1] : null
    });
    option.textContent = (p.flags?.emoji || "") + " " + p.name.common;
    select.appendChild(option);
  }
}

// quand on choisit un pays, on affiche les villes
document.getElementById("liste-pays").addEventListener("change", function() {
  var selectVilles = document.getElementById("liste-villes");
  selectVilles.innerHTML = '<option value="">Selectionner une ville</option>';
  selectVilles.disabled = true;

  if (!this.value) return;

  var pays = JSON.parse(this.value);

  if (pays.capitale) {
    var opt = document.createElement("option");
    opt.value = JSON.stringify({ ville: pays.capitale, lat: pays.lat, lng: pays.lng });
    opt.textContent = pays.capitale + " (Capitale)";
    selectVilles.appendChild(opt);
  }

  var autresVilles = getVilles(pays.code);
  for (var i = 0; i < autresVilles.length; i++) {
    var v = autresVilles[i];
    var opt2 = document.createElement("option");
    opt2.value = JSON.stringify({ ville: v.nom, lat: v.lat, lng: v.lng });
    opt2.textContent = v.nom;
    selectVilles.appendChild(opt2);
  }

  selectVilles.disabled = false;
});

function getVilles(code) {
  var liste = {
    "FR": [{ nom: "Paris", lat: 48.8566, lng: 2.3522 }, { nom: "Lyon", lat: 45.7640, lng: 4.8357 }, { nom: "Marseille", lat: 43.2965, lng: 5.3698 }],
    "CI": [{ nom: "Abidjan", lat: 5.3600, lng: -4.0083 }, { nom: "Bouake", lat: 7.6897, lng: -5.0307 }, { nom: "Daloa", lat: 6.8770, lng: -6.4502 }],
    "SN": [{ nom: "Dakar", lat: 14.7167, lng: -17.4677 }, { nom: "Thies", lat: 14.7833, lng: -16.9333 }],
    "ML": [{ nom: "Bamako", lat: 12.6392, lng: -8.0029 }, { nom: "Sikasso", lat: 11.3167, lng: -5.6667 }],
    "CM": [{ nom: "Douala", lat: 4.0511, lng: 9.7679 }, { nom: "Yaounde", lat: 3.8480, lng: 11.5021 }],
    "MA": [{ nom: "Casablanca", lat: 33.5731, lng: -7.5898 }, { nom: "Marrakech", lat: 31.6295, lng: -7.9811 }],
    "DZ": [{ nom: "Alger", lat: 36.7372, lng: 3.0865 }, { nom: "Oran", lat: 35.6971, lng: -0.6308 }],
    "TN": [{ nom: "Tunis", lat: 36.8065, lng: 10.1815 }, { nom: "Sfax", lat: 34.7406, lng: 10.7603 }],
    "GH": [{ nom: "Accra", lat: 5.5600, lng: -0.2057 }, { nom: "Kumasi", lat: 6.6885, lng: -1.6244 }],
    "NG": [{ nom: "Lagos", lat: 6.5244, lng: 3.3792 }, { nom: "Abuja", lat: 9.0765, lng: 7.3986 }],
    "US": [{ nom: "New York", lat: 40.7128, lng: -74.0060 }, { nom: "Los Angeles", lat: 34.0522, lng: -118.2437 }],
    "GB": [{ nom: "London", lat: 51.5074, lng: -0.1278 }, { nom: "Manchester", lat: 53.4808, lng: -2.2426 }],
    "DE": [{ nom: "Berlin", lat: 52.5200, lng: 13.4050 }, { nom: "Munich", lat: 48.1351, lng: 11.5820 }],
    "JP": [{ nom: "Tokyo", lat: 35.6762, lng: 139.6503 }, { nom: "Osaka", lat: 34.6937, lng: 135.5023 }],
    "BR": [{ nom: "Sao Paulo", lat: -23.5505, lng: -46.6333 }, { nom: "Rio de Janeiro", lat: -22.9068, lng: -43.1729 }],
    "IN": [{ nom: "Mumbai", lat: 19.0760, lng: 72.8777 }, { nom: "Delhi", lat: 28.6139, lng: 77.2090 }],
    "CN": [{ nom: "Shanghai", lat: 31.2304, lng: 121.4737 }, { nom: "Beijing", lat: 39.9042, lng: 116.4074 }]
  };
  return liste[code] || [];
}

async function chercherMeteo() {
  var valPays = document.getElementById("liste-pays").value;
  var valVille = document.getElementById("liste-villes").value;

  document.getElementById("message-erreur").textContent = "";

  if (!valPays) {
    document.getElementById("message-erreur").textContent = "Veuillez choisir un pays.";
    return;
  }
  if (!valVille) {
    document.getElementById("message-erreur").textContent = "Veuillez choisir une ville.";
    return;
  }

  var pays = JSON.parse(valPays);
  var ville = JSON.parse(valVille);

  document.getElementById("chargement").style.display = "block";
  document.getElementById("zone-resultats").style.display = "none";

  try {
    // appel 1 : meteo actuelle
    var rep1 = await fetch("https://api.openweathermap.org/data/2.5/weather?lat=" + ville.lat + "&lon=" + ville.lng + "&appid=" + cle_api + "&units=metric&lang=fr");
    if (!rep1.ok) {
      if (rep1.status === 401) throw new Error("Cle API invalide.");
      if (rep1.status === 429) throw new Error("Trop de requetes, attendez.");
      throw new Error("Erreur lors de la recuperation de la meteo.");
    }
    var meteo = await rep1.json();

    // appel 2 : previsions 5 jours
    var rep2 = await fetch("https://api.openweathermap.org/data/2.5/forecast?lat=" + ville.lat + "&lon=" + ville.lng + "&appid=" + cle_api + "&units=metric&lang=fr");
    var previsions = await rep2.json();

    // appel 3 : meteo d'hier (open-meteo, gratuit)
    var hier = new Date();
    hier.setDate(hier.getDate() - 1);
    var dateHier = hier.toISOString().split("T")[0];
    var meteoHier = null;

    try {
      var rep3 = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + ville.lat + "&longitude=" + ville.lng + "&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_sum,windspeed_10m_max&start_date=" + dateHier + "&end_date=" + dateHier + "&timezone=auto");
      if (rep3.ok) meteoHier = await rep3.json();
    } catch (e) {}

    document.getElementById("chargement").style.display = "none";
    afficher(pays, ville, meteo, previsions, meteoHier);

  } catch (erreur) {
    document.getElementById("chargement").style.display = "none";
    document.getElementById("message-erreur").textContent = erreur.message;
  }
}

function afficher(pays, ville, meteo, previsions, meteoHier) {

  document.getElementById("drapeau-pays").textContent = pays.drapeau;
  document.getElementById("nom-pays").textContent = pays.nom;
  document.getElementById("details-pays").textContent = pays.region + " - " + pays.langue + " - " + pays.fuseau;

  var icone = codeVersEmoji(meteo.weather[0].id, meteo.weather[0].icon);
  document.getElementById("icone-meteo").textContent = icone;
  document.getElementById("temperature").textContent = Math.round(meteo.main.temp) + " C";
  document.getElementById("description-meteo").textContent = meteo.weather[0].description;
  document.getElementById("nom-ville").textContent = ville.ville;

  document.getElementById("humidite").textContent = meteo.main.humidity;
  document.getElementById("vent").textContent = Math.round(meteo.wind.speed * 3.6);
  document.getElementById("ressenti").textContent = Math.round(meteo.main.feels_like);
  document.getElementById("visibilite").textContent = (meteo.visibility / 1000).toFixed(1);
  document.getElementById("nuages").textContent = meteo.clouds.all;
  document.getElementById("pression").textContent = meteo.main.pressure;

  // alerte si conditions extremes
  var alerte = "";
  if (meteo.main.temp > 38) alerte = "Chaleur extreme : " + Math.round(meteo.main.temp) + " C. Restez hydrate.";
  else if (meteo.main.temp < -10) alerte = "Froid extreme : " + Math.round(meteo.main.temp) + " C. Couvrez-vous.";
  else if (meteo.wind.speed * 3.6 > 60) alerte = "Vents forts : " + Math.round(meteo.wind.speed * 3.6) + " km/h.";
  else if (meteo.weather[0].id >= 200 && meteo.weather[0].id < 300) alerte = "Orages en cours. Evitez de sortir.";

  var divAlerte = document.getElementById("alerte-meteo");
  if (alerte) {
    divAlerte.textContent = alerte;
    divAlerte.style.display = "block";
  } else {
    divAlerte.style.display = "none";
  }

  afficherPrevisions(previsions, meteoHier);

  document.getElementById("zone-resultats").style.display = "block";
}

function afficherPrevisions(previsions, meteoHier) {
  var conteneur = document.getElementById("liste-jours");
  conteneur.innerHTML = "";

  // carte pour hier
  if (meteoHier && meteoHier.daily) {
    var d = meteoHier.daily;
    var dateHierAffiche = new Date(d.time[0] + "T12:00:00");
    var labelHier = dateHierAffiche.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });

    var carteHier = document.createElement("div");
    carteHier.className = "carte-jour carte-hier";
    carteHier.innerHTML =
      "<small style='color:#ff9800'>HIER</small><br>" +
      "<small>" + labelHier + "</small><br>" +
      "<big>" + wmoVersEmoji(d.weathercode[0]) + "</big><br>" +
      "<b>" + Math.round(d.temperature_2m_max[0]) + " C</b><br>" +
      "<small>" + Math.round(d.temperature_2m_min[0]) + " C</small><br>" +
      "<small>" + d.precipitation_sum[0].toFixed(1) + "mm</small>";

    carteHier.onclick = function() {
      ouvrirDetailHier(labelHier, d, carteHier);
    };
    conteneur.appendChild(carteHier);
  }

  // regrouper les previsions par jour
  var jours = {};
  for (var i = 0; i < previsions.list.length; i++) {
    var item = previsions.list[i];
    var date = new Date(item.dt * 1000);
    var cleJour = date.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
    if (!jours[cleJour]) jours[cleJour] = [];
    jours[cleJour].push(item);
  }

  var nomsJours = Object.keys(jours).slice(0, 5);
  window.donneesJours = jours;

  for (var j = 0; j < nomsJours.length; j++) {
    var nomJour = nomsJours[j];
    var items = jours[nomJour];

    var temps = items.map(function(x) { return x.main.temp; });
    var max = Math.max.apply(null, temps);
    var min = Math.min.apply(null, temps);
    var milieu = items[Math.floor(items.length / 2)];
    var icone = codeVersEmoji(milieu.weather[0].id, milieu.weather[0].icon);

    var carte = document.createElement("div");
    carte.className = "carte-jour";
    carte.innerHTML =
      "<small>" + nomJour + "</small><br>" +
      "<big>" + icone + "</big><br>" +
      "<b>" + Math.round(max) + " C</b><br>" +
      "<small>" + Math.round(min) + " C</small>";

    carte.onclick = (function(nj, its) {
      return function() { ouvrirDetailJour(nj, its, this); };
    })(nomJour, items);

    conteneur.appendChild(carte);
  }
}

function ouvrirDetailJour(nomJour, items, carte) {
  var divDetail = document.getElementById("detail-jour");

  if (divDetail.style.display === "block" && carte.style.borderColor === "rgb(126, 205, 245)") {
    divDetail.style.display = "none";
    carte.style.borderColor = "";
    return;
  }

  document.querySelectorAll(".carte-jour").forEach(function(c) { c.style.borderColor = ""; });
  carte.style.borderColor = "#7ecdf5";

  document.getElementById("titre-detail").textContent = "Heures du " + nomJour;
  var conteneur = document.getElementById("liste-heures");
  conteneur.innerHTML = "";

  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var date = new Date(item.dt * 1000);
    var heure = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    var icone = codeVersEmoji(item.weather[0].id, item.weather[0].icon);

    var div = document.createElement("div");
    div.className = "case-heure";
    div.innerHTML = "<small>" + heure + "</small><br>" + icone + "<br><b>" + Math.round(item.main.temp) + " C</b>";
    conteneur.appendChild(div);
  }

  divDetail.style.display = "block";
}

function ouvrirDetailHier(label, d, carte) {
  var divDetail = document.getElementById("detail-jour");

  if (divDetail.style.display === "block" && carte.style.borderColor === "rgb(255, 152, 0)") {
    divDetail.style.display = "none";
    carte.style.borderColor = "";
    return;
  }

  document.querySelectorAll(".carte-jour").forEach(function(c) { c.style.borderColor = ""; });
  carte.style.borderColor = "#ff9800";

  document.getElementById("titre-detail").textContent = "Resume d hier - " + label;
  var conteneur = document.getElementById("liste-heures");
  conteneur.innerHTML =
    "<div class='case-heure'>Max<br>" + wmoVersEmoji(d.weathercode[0]) + "<br><b>" + Math.round(d.temperature_2m_max[0]) + " C</b></div>" +
    "<div class='case-heure'>Min<br>nuit<br><b>" + Math.round(d.temperature_2m_min[0]) + " C</b></div>" +
    "<div class='case-heure'>Pluie<br>pluie<br><b>" + d.precipitation_sum[0].toFixed(1) + " mm</b></div>" +
    "<div class='case-heure'>Vent<br>vent<br><b>" + Math.round(d.windspeed_10m_max[0]) + " km/h</b></div>";

  divDetail.style.display = "block";
}

function codeVersEmoji(id, icon) {
  var nuit = icon && icon.includes("n");
  if (id >= 200 && id < 300) return "orage";
  if (id >= 300 && id < 400) return "bruine";
  if (id >= 500 && id < 600) return "pluie";
  if (id >= 600 && id < 700) return "neige";
  if (id >= 700 && id < 800) return "brouillard";
  if (id === 800) return nuit ? "nuit claire" : "soleil";
  if (id === 801 || id === 802) return "nuageux";
  if (id >= 803) return "tres nuageux";
  return "---";
}

function wmoVersEmoji(code) {
  if (code === 0) return "soleil";
  if (code <= 2) return "nuageux";
  if (code === 3) return "couvert";
  if (code <= 49) return "brouillard";
  if (code <= 69) return "pluie";
  if (code <= 79) return "neige";
  if (code <= 99) return "orage";
  return "---";
}