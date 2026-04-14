// ── Klok ──────────────────────────────────────────────────────────────────
function updateKlok() {
  const nu = new Date();

  document.getElementById('tijd').textContent = nu.toLocaleTimeString('nl-NL', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  document.getElementById('datum').textContent = nu.toLocaleDateString('nl-NL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

updateKlok();
setInterval(updateKlok, 1000);

// ── WMO-weercodes → omschrijving + emoji ──────────────────────────────────
const WEER_CODES = {
  0:  { omschrijving: 'Heldere lucht',         emoji: '☀️' },
  1:  { omschrijving: 'Overwegend helder',      emoji: '🌤️' },
  2:  { omschrijving: 'Gedeeltelijk bewolkt',   emoji: '⛅' },
  3:  { omschrijving: 'Bewolkt',                emoji: '☁️' },
  45: { omschrijving: 'Mist',                   emoji: '🌫️' },
  48: { omschrijving: 'Aanvriezende mist',      emoji: '🌫️' },
  51: { omschrijving: 'Lichte motregen',        emoji: '🌦️' },
  53: { omschrijving: 'Motregen',               emoji: '🌦️' },
  55: { omschrijving: 'Zware motregen',         emoji: '🌧️' },
  61: { omschrijving: 'Lichte regen',           emoji: '🌧️' },
  63: { omschrijving: 'Regen',                  emoji: '🌧️' },
  65: { omschrijving: 'Zware regen',            emoji: '🌧️' },
  71: { omschrijving: 'Lichte sneeuw',          emoji: '🌨️' },
  73: { omschrijving: 'Sneeuw',                 emoji: '❄️' },
  75: { omschrijving: 'Zware sneeuw',           emoji: '❄️' },
  77: { omschrijving: 'Sneeuwkorrels',          emoji: '🌨️' },
  80: { omschrijving: 'Lichte buien',           emoji: '🌦️' },
  81: { omschrijving: 'Buien',                  emoji: '🌧️' },
  82: { omschrijving: 'Zware buien',            emoji: '⛈️' },
  85: { omschrijving: 'Sneeuwbuien',            emoji: '🌨️' },
  86: { omschrijving: 'Zware sneeuwbuien',      emoji: '❄️' },
  95: { omschrijving: 'Onweer',                 emoji: '⛈️' },
  96: { omschrijving: 'Onweer met hagel',       emoji: '⛈️' },
  99: { omschrijving: 'Zwaar onweer met hagel', emoji: '⛈️' },
};

// ── Weersdata ophalen ─────────────────────────────────────────────────────
async function haalWeer(lat, lon) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', lat);
  url.searchParams.set('longitude', lon);
  url.searchParams.set('current', [
    'temperature_2m',
    'apparent_temperature',
    'weathercode',
    'precipitation',
    'windspeed_10m',
    'relativehumidity_2m',
  ].join(','));
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('wind_speed_unit', 'kmh');

  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`API-fout: ${resp.status}`);
  return resp.json();
}

async function haalLocatienaam(lat, lon) {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;
  try {
    const resp = await fetch(url, { headers: { 'Accept-Language': 'nl' } });
    const data = await resp.json();
    return data.address?.city
      || data.address?.town
      || data.address?.village
      || data.address?.county
      || 'Onbekende locatie';
  } catch {
    return `${lat.toFixed(2)}° N, ${lon.toFixed(2)}° O`;
  }
}

function toonFout(bericht) {
  document.getElementById('fout').textContent = bericht;
  document.getElementById('fout').classList.remove('verborgen');
  document.getElementById('locatie').textContent = 'Locatie niet beschikbaar';
}

async function initialiseerWeer(lat, lon) {
  try {
    const [data, plaatsnaam] = await Promise.all([
      haalWeer(lat, lon),
      haalLocatienaam(lat, lon),
    ]);

    const c = data.current;
    const code = c.weathercode;
    const info = WEER_CODES[code] ?? { omschrijving: 'Onbekend', emoji: '🌡️' };

    document.getElementById('locatie').textContent = plaatsnaam;
    document.getElementById('weer-emoji').textContent = info.emoji;
    document.getElementById('weer-omschrijving').textContent = info.omschrijving;
    document.getElementById('temp').textContent = `${Math.round(c.temperature_2m)} °C`;
    document.getElementById('gevoels-temp').textContent = `${Math.round(c.apparent_temperature)} °C`;
    document.getElementById('neerslag').textContent = `${c.precipitation} mm`;
    document.getElementById('wind').textContent = `${Math.round(c.windspeed_10m)} km/u`;
    document.getElementById('vochtigheid').textContent = `${c.relativehumidity_2m} %`;

    document.getElementById('weer-kaart').classList.remove('verborgen');
  } catch (err) {
    toonFout('Kon het weerbericht niet laden. Controleer je internetverbinding.');
    console.error(err);
  }
}

// ── Geolocatie ────────────────────────────────────────────────────────────
if ('geolocation' in navigator) {
  document.getElementById('locatie').textContent = 'Locatie bepalen...';
  navigator.geolocation.getCurrentPosition(
    (pos) => initialiseerWeer(pos.coords.latitude, pos.coords.longitude),
    () => {
      // Fallback: Amsterdam
      document.getElementById('locatie').textContent = 'Locatie geweigerd — Amsterdam';
      initialiseerWeer(52.3676, 4.9041);
    },
    { timeout: 10000 }
  );
} else {
  // Fallback: Amsterdam
  initialiseerWeer(52.3676, 4.9041);
}
