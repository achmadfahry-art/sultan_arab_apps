const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const ALLOWED_MAPS_HOSTS = [
  'maps.app.goo.gl',
  'goo.gl',
  'maps.google.com',
  'www.google.com',
  'google.com',
  'www.google.co.id',
  'google.co.id'
];
const MAX_MAPS_REDIRECTS = 5;
const MAX_MAPS_BODY_BYTES = 512 * 1024;
const MAPS_FETCH_TIMEOUT_MS = 8000;

function isAllowedMapsHost(hostname) {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host) return false;
  return ALLOWED_MAPS_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

function validateMapsUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    const err = new Error('Tautan Google Maps wajib diisi.');
    err.status = 400;
    throw err;
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    const err = new Error('Format tautan Google Maps tidak valid.');
    err.status = 400;
    throw err;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    const err = new Error('Tautan harus menggunakan protokol http atau https.');
    err.status = 400;
    throw err;
  }
  if (parsed.username || parsed.password) {
    const err = new Error('Tautan Google Maps tidak boleh mengandung kredensial.');
    err.status = 400;
    throw err;
  }
  if (!isAllowedMapsHost(parsed.hostname)) {
    const err = new Error('Host tautan tidak diizinkan. Gunakan tautan resmi Google Maps.');
    err.status = 400;
    throw err;
  }
  return parsed;
}

function isValidLatLon(lat, lon) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

function extractCoordsFromUrl(urlStr) {
  if (!urlStr) return null;
  const candidates = [String(urlStr)];
  try {
    const decoded = decodeURIComponent(String(urlStr));
    if (decoded !== urlStr) candidates.push(decoded);
  } catch {
    // Abaikan jika gagal decodeURIComponent
  }

  for (const text of candidates) {
    // 1. Exact pin coordinate in Google Maps URL (!3dlat!4dlon)
    let m = text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/i);
    if (m) {
      const lat = Number(m[1]);
      const lon = Number(m[2]);
      if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
    }

    // 2. Viewport/place coordinate (/@lat,lon)
    m = text.match(/\/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
    if (m) {
      const lat = Number(m[1]);
      const lon = Number(m[2]);
      if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
    }

    // 3. Query parameters (?q=lat,lon, ?query=lat,lon, ?ll=lat,lon)
    m = text.match(/[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i);
    if (m) {
      const lat = Number(m[1]);
      const lon = Number(m[2]);
      if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
    }
  }
  return null;
}

function extractCoordsFromBody(body) {
  if (!body) return null;

  // 1. staticmap center=lat%2Clon or center=lat,lon
  let m = body.match(/center=(-?\d+(?:\.\d+)?)(?:%2C|,)(-?\d+(?:\.\d+)?)/i);
  if (m) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }

  // 2. APP_INITIALIZATION_STATE coordinates ([null,null,lat,lon])
  const appStateIdx = body.indexOf('APP_INITIALIZATION_STATE');
  if (appStateIdx !== -1) {
    const slice = body.slice(appStateIdx, appStateIdx + 8192);
    m = slice.match(/\[null,null,(-?\d+\.\d+),(-?\d+\.\d+)\]/);
    if (m) {
      const lat = Number(m[1]);
      const lon = Number(m[2]);
      if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
    }
  }

  // 3. !3dlat!4dlon embedded in body
  m = body.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/i);
  if (m) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }

  // 4. @lat,lon embedded in body
  m = body.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (m) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }

  // 5. JSON {"lat":..., "lng":...}
  m = body.match(/"lat"\s*:\s*(-?\d+\.\d+)\s*,\s*"lng"\s*:\s*(-?\d+\.\d+)/);
  if (m) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }

  return null;
}

async function readBodyLimited(response, maxBytes = MAX_MAPS_BODY_BYTES) {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let received = 0;
  let text = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      received += value.byteLength;
      if (received > maxBytes) {
        const remaining = value.byteLength - (received - maxBytes);
        if (remaining > 0) {
          text += decoder.decode(value.subarray(0, remaining), { stream: false });
        }
        await reader.cancel().catch(() => {});
        break;
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  return text;
}

function extractCoordsFromPreviewPayload(body) {
  if (!body) return null;
  // Prefer the exact place pin tuple right before the CID ("0x...:0x...")
  let m = body.match(/\[null,null,(-?\d+\.\d+),(-?\d+\.\d+)\]\s*,\s*"0x[0-9a-f]+:0x[0-9a-f]+"/i);
  if (m) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }
  // Fallback: first [null,null,lat,lon] tuple in preview/place payload
  m = body.match(/\[null,null,(-?\d+\.\d+),(-?\d+\.\d+)\]/);
  if (m) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }
  return null;
}

async function tryExtractCoordsFromPreviewLink(bodyText, baseUrl) {
  if (!bodyText) return null;
  const m = bodyText.match(/href="(\/maps\/preview\/place\?[^"]+)"/i);
  if (!m) return null;
  const decodedPath = m[1].replace(/&amp;/g, '&');
  let previewUrl;
  try {
    previewUrl = validateMapsUrl(new URL(decodedPath, baseUrl).toString()).toString();
  } catch {
    return null;
  }
  try {
    const previewRes = await fetch(previewUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(MAPS_FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8'
      }
    });
    if (!previewRes.ok) {
      if (previewRes.body) await previewRes.body.cancel().catch(() => {});
      return null;
    }
    const previewBody = await readBodyLimited(previewRes, MAX_MAPS_BODY_BYTES);
    return extractCoordsFromPreviewPayload(previewBody);
  } catch {
    return null;
  }
}

async function resolveMapsUrl(rawUrl) {
  let currentUrl = validateMapsUrl(rawUrl).toString();
  const directCoords = extractCoordsFromUrl(currentUrl);
  if (directCoords) {
    return { ...directCoords, resolvedUrl: currentUrl };
  }

  for (let hop = 0; hop <= MAX_MAPS_REDIRECTS; hop++) {
    const response = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(MAPS_FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (response.body) {
        await response.body.cancel().catch(() => {});
      }
      if (!location) {
        const err = new Error('Tautan Google Maps mengembalikan redirect tanpa tujuan.');
        err.status = 422;
        throw err;
      }
      if (hop === MAX_MAPS_REDIRECTS) {
        const err = new Error('Terlalu banyak pengalihan (redirect) dari tautan Google Maps.');
        err.status = 422;
        throw err;
      }

      let nextUrlObj;
      try {
        nextUrlObj = new URL(location, currentUrl);
      } catch {
        const err = new Error('URL tujuan redirect Google Maps tidak valid.');
        err.status = 422;
        throw err;
      }
      const nextUrl = validateMapsUrl(nextUrlObj.toString()).toString();
      const locCoords = extractCoordsFromUrl(nextUrl);
      if (locCoords) {
        return { ...locCoords, resolvedUrl: nextUrl };
      }
      currentUrl = nextUrl;
      continue;
    }

    if (!response.ok) {
      if (response.body) {
        await response.body.cancel().catch(() => {});
      }
      const err = new Error(`Gagal membuka tautan Google Maps (HTTP ${response.status}).`);
      err.status = 422;
      throw err;
    }

    const bodyText = await readBodyLimited(response, MAX_MAPS_BODY_BYTES);
    const coords =
      extractCoordsFromUrl(currentUrl) ||
      (await tryExtractCoordsFromPreviewLink(bodyText, currentUrl)) ||
      extractCoordsFromBody(bodyText);
    if (!coords) {
      const err = new Error('Koordinat tidak ditemukan dari tautan Google Maps tersebut. Pastikan tautan mengarah ke lokasi/pin spesifik.');
      err.status = 422;
      throw err;
    }
    return { ...coords, resolvedUrl: currentUrl };
  }

  const err = new Error('Koordinat tidak ditemukan dari tautan Google Maps tersebut.');
  err.status = 422;
  throw err;
}

// GET /api/v1/branches
router.get('/', requireAuth, async (req, res) => {
  try {
    let query = `SELECT id, code, name, timezone, latitude, longitude, radius_m, address, active, is_test_data FROM branches WHERE active = true`;
    const params = [];

    // Jika bukan owner, batasi ke cabang yang diizinkan jika terdaftar
    if (!req.user.isOwner && req.user.accessibleBranchIds && req.user.accessibleBranchIds.length > 0) {
      query += ` AND id = ANY($1)`;
      params.push(req.user.accessibleBranchIds);
    }

    query += ` ORDER BY name ASC;`;
    const result = await db.query(query, params);

    return res.json({
      success: true,
      branches: result.rows
    });
  } catch (err) {
    console.error('[Branches Error]', err);
    return res.status(500).json({ success: false, error: 'Gagal mengambil data cabang.' });
  }
});

// POST /api/v1/branches (Owner & Manager only)
router.post('/', requireAuth, requireRoles(['owner', 'manager']), async (req, res) => {
  const { code, name, timezone, latitude, longitude, radius_m, address } = req.body;
  if (!code || !String(code).trim() || !name || !String(name).trim()) {
    return res.status(400).json({ success: false, error: 'Kode dan nama cabang wajib diisi.' });
  }

  const lat = latitude === '' || latitude === null || latitude === undefined ? null : Number(latitude);
  const lon = longitude === '' || longitude === null || longitude === undefined ? null : Number(longitude);
  if ((lat === null) !== (lon === null)) {
    return res.status(400).json({ success: false, error: 'Latitude dan longitude harus diisi berpasangan.' });
  }
  if (lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180)) {
    return res.status(400).json({ success: false, error: 'Koordinat tidak valid. Latitude -90..90, longitude -180..180.' });
  }
  const radius = radius_m === '' || radius_m === undefined || radius_m === null ? 150 : parseInt(radius_m, 10);
  if (!Number.isInteger(radius) || radius < 10 || radius > 5000) {
    return res.status(400).json({ success: false, error: 'Radius harus antara 10 dan 5000 meter.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO branches (code, name, timezone, latitude, longitude, radius_m, address, is_test_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, false)
       RETURNING *;`,
      [
        String(code).trim().toUpperCase(),
        String(name).trim(),
        timezone || 'Asia/Jakarta',
        lat,
        lon,
        radius,
        address ? String(address).trim() : ''
      ]
    );
    const newBranch = result.rows[0];

    // Shift Crew Toko resmi otomatis tersedia di cabang baru.
    await client.query(
      `INSERT INTO shifts (branch_id, name, start_time, end_time, crosses_midnight, is_test_data) VALUES
       ($1, 'Shift Pagi (Crew Toko)', '08:00:00', '17:00:00', false, false),
       ($1, 'Shift Siang (Crew Toko)', '12:00:00', '21:00:00', false, false);`,
      [newBranch.id]
    );

    // Pengelola pembuat cabang langsung mendapat akses ke cabang tersebut.
    await client.query(
      `INSERT INTO user_branch_access (user_id, branch_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;`,
      [req.user.id, newBranch.id]
    );
    await client.query('COMMIT');

    await logAudit({
      actorId: req.user.id,
      action: 'CREATE_BRANCH',
      entityType: 'branches',
      entityId: newBranch.id,
      changes: newBranch,
      ipAddress: req.ip
    });

    return res.status(201).json({ success: true, branch: newBranch });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') {
      return res.status(409).json({ success: false, error: 'Kode cabang sudah digunakan. Gunakan kode lain.' });
    }
    console.error('[Create Branch Error]', err);
    return res.status(500).json({ success: false, error: 'Gagal membuat cabang baru.' });
  } finally {
    client.release();
  }
});

// POST /api/v1/branches/resolve-maps-url (Owner & Manager only)
router.post('/resolve-maps-url', requireAuth, requireRoles(['owner', 'manager']), async (req, res) => {
  try {
    const { url } = req.body || {};
    const result = await resolveMapsUrl(url);
    return res.json({
      success: true,
      latitude: result.latitude,
      longitude: result.longitude,
      resolvedUrl: result.resolvedUrl
    });
  } catch (err) {
    if (err && (err.status === 400 || err.status === 422)) {
      return res.status(err.status).json({ success: false, error: err.message });
    }
    if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return res.status(422).json({ success: false, error: 'Waktu tunggu habis saat membuka tautan Google Maps.' });
    }
    console.error('[Resolve Maps URL Error]', err);
    return res.status(422).json({ success: false, error: 'Gagal memproses tautan Google Maps.' });
  }
});

// PATCH /api/v1/branches/:id (Owner & Manager only)
router.patch('/:id', requireAuth, requireRoles(['owner', 'manager']), async (req, res) => {
  const { id } = req.params;
  const body = req.body || {};

  try {
    const existingRes = await db.query('SELECT * FROM branches WHERE id = $1;', [id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Cabang tidak ditemukan.' });
    }
    const existing = existingRes.rows[0];

    if (!req.user.isOwner) {
      const allowed = Array.isArray(req.user.accessibleBranchIds) && req.user.accessibleBranchIds.includes(existing.id);
      if (!allowed) {
        return res.status(403).json({ success: false, error: 'Anda tidak memiliki akses untuk mengubah cabang ini.' });
      }
    }

    let nextName = existing.name;
    if (Object.prototype.hasOwnProperty.call(body, 'name')) {
      if (!body.name || !String(body.name).trim()) {
        return res.status(400).json({ success: false, error: 'Nama cabang tidak boleh kosong.' });
      }
      nextName = String(body.name).trim();
    }

    let nextAddress = existing.address;
    if (Object.prototype.hasOwnProperty.call(body, 'address')) {
      nextAddress = body.address === null || body.address === undefined ? '' : String(body.address).trim();
    }

    let nextLat = existing.latitude === null ? null : Number(existing.latitude);
    let nextLon = existing.longitude === null ? null : Number(existing.longitude);
    const hasLat = Object.prototype.hasOwnProperty.call(body, 'latitude');
    const hasLon = Object.prototype.hasOwnProperty.call(body, 'longitude');
    if (hasLat || hasLon) {
      const rawLat = hasLat ? body.latitude : existing.latitude;
      const rawLon = hasLon ? body.longitude : existing.longitude;
      nextLat = rawLat === '' || rawLat === null || rawLat === undefined ? null : Number(rawLat);
      nextLon = rawLon === '' || rawLon === null || rawLon === undefined ? null : Number(rawLon);

      if ((nextLat === null) !== (nextLon === null)) {
        return res.status(400).json({ success: false, error: 'Latitude dan longitude harus diisi berpasangan.' });
      }
      if (nextLat !== null && !isValidLatLon(nextLat, nextLon)) {
        return res.status(400).json({ success: false, error: 'Koordinat tidak valid. Latitude -90..90, longitude -180..180.' });
      }
    }

    let nextRadius = existing.radius_m;
    if (Object.prototype.hasOwnProperty.call(body, 'radius_m')) {
      const parsedRadius = body.radius_m === '' || body.radius_m === undefined || body.radius_m === null
        ? NaN
        : parseInt(body.radius_m, 10);
      if (!Number.isInteger(parsedRadius) || parsedRadius < 10 || parsedRadius > 5000) {
        return res.status(400).json({ success: false, error: 'Radius harus antara 10 dan 5000 meter.' });
      }
      nextRadius = parsedRadius;
    }

    const updateRes = await db.query(
      `UPDATE branches
       SET name = $1,
           address = $2,
           latitude = $3,
           longitude = $4,
           radius_m = $5,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING *;`,
      [nextName, nextAddress, nextLat, nextLon, nextRadius, existing.id]
    );
    const updatedBranch = updateRes.rows[0];

    await logAudit({
      actorId: req.user.id,
      action: 'UPDATE_BRANCH',
      entityType: 'branches',
      entityId: updatedBranch.id,
      changes: { before: existing, after: updatedBranch },
      ipAddress: req.ip
    });

    return res.json({ success: true, branch: updatedBranch });
  } catch (err) {
    if (err && err.code === '22P02') {
      return res.status(400).json({ success: false, error: 'Format ID cabang tidak valid.' });
    }
    console.error('[Update Branch Error]', err);
    return res.status(500).json({ success: false, error: 'Gagal memperbarui data cabang.' });
  }
});

router.resolveMapsUrl = resolveMapsUrl;
module.exports = router;
