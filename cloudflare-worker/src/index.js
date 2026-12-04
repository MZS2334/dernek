const ADMIN_PANEL_HTML = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sempozyum Admin Paneli</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, -apple-system, sans-serif; background: #f4f6f3; color: #2d3a2e; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1rem; }
  .card { background: #fff; border-radius: 16px; box-shadow: 0 2px 12px rgba(0,0,0,.08); padding: 2rem; width: 100%; max-width: 480px; }
  h1 { font-size: 1.25rem; margin-bottom: 1.5rem; }
  label { display: block; font-size: .85rem; font-weight: 600; margin-bottom: .4rem; color: #55675a; }
  input { width: 100%; padding: .7rem .9rem; border: 1px solid #cfd8cf; border-radius: 10px; font-size: 1rem; margin-bottom: 1rem; }
  input:focus { outline: 2px solid #7a9b76; border-color: transparent; }
  button { width: 100%; padding: .75rem; border: none; border-radius: 10px; font-size: .95rem; font-weight: 600; cursor: pointer; background: #56735a; color: #fff; transition: background .15s; margin-bottom: .6rem; }
  button:hover { background: #45604a; }
  button.secondary { background: #eef2ee; color: #45604a; }
  button.secondary:hover { background: #dfe8df; }
  button.danger { background: #b0563f; }
  button.danger:hover { background: #96452f; }
  .stats { display: flex; gap: .75rem; margin-bottom: 1.25rem; }
  .stat { flex: 1; background: #f4f6f3; border-radius: 12px; padding: .9rem; text-align: center; }
  .stat .value { font-size: 1.5rem; font-weight: 700; }
  .stat .label { font-size: .75rem; color: #6d7f70; margin-top: .2rem; }
  .full { color: #b0563f; }
  .msg { font-size: .85rem; padding: .7rem .9rem; border-radius: 10px; margin-bottom: 1rem; display: none; }
  .msg.ok { display: block; background: #e5f0e3; color: #3c6340; }
  .msg.err { display: block; background: #f7e4de; color: #96452f; }
  hr { border: none; border-top: 1px solid #e4eae4; margin: 1.25rem 0; }
  .row { display: flex; gap: .6rem; }
  .row input { margin-bottom: 0; }
  .row button { margin-bottom: 0; }
</style>
</head>
<body>
<div class="card">
  <h1>Sempozyum Kayıt Paneli</h1>

  <label for="secret">Admin Secret</label>
  <input type="password" id="secret" placeholder="ADMIN_SECRET değerini girin" autocomplete="off">

  <div class="stats">
    <div class="stat"><div class="value" id="count">-</div><div class="label">Kayıtlı</div></div>
    <div class="stat"><div class="value" id="cap">-</div><div class="label">Kapasite</div></div>
    <div class="stat"><div class="value" id="full">-</div><div class="label">Durum</div></div>
  </div>

  <div class="msg" id="msg"></div>

  <button class="secondary" onclick="refresh()">Durumu Yenile</button>

  <hr>

  <label for="newCap">Yeni Kapasite</label>
  <div class="row">
    <input type="number" id="newCap" min="0" placeholder="örn. 99999">
    <button style="flex:0 0 auto;padding-left:1.2rem;padding-right:1.2rem" onclick="setCapacity()">Kaydet</button>
  </div>

  <hr>

  <label for="newCount">Sayaç Değeri (manuel düzeltme)</label>
  <div class="row">
    <input type="number" id="newCount" min="0" placeholder="örn. 0">
    <button class="danger" style="flex:0 0 auto;padding-left:1.2rem;padding-right:1.2rem" onclick="setCount()">Ayarla</button>
  </div>
</div>

<script>
const secretInput = document.getElementById('secret');
secretInput.value = localStorage.getItem('adminSecret') || '';
secretInput.addEventListener('input', () => localStorage.setItem('adminSecret', secretInput.value));

function showMsg(text, ok) {
  const el = document.getElementById('msg');
  el.textContent = text;
  el.className = 'msg ' + (ok ? 'ok' : 'err');
}

async function refresh() {
  try {
    const res = await fetch('/capacity');
    const j = await res.json();
    document.getElementById('count').textContent = j.inPersonCount;
    document.getElementById('cap').textContent = j.capacity;
    const fullEl = document.getElementById('full');
    fullEl.textContent = j.isFull ? 'DOLU' : 'Açık';
    fullEl.className = 'value' + (j.isFull ? ' full' : '');
    showMsg('Durum güncellendi.', true);
  } catch (e) {
    showMsg('Durum alınamadı: ' + e.message, false);
  }
}

function headers() {
  return {
    'Authorization': 'Bearer ' + secretInput.value,
    'Content-Type': 'application/json'
  };
}

async function setCapacity() {
  const val = parseInt(document.getElementById('newCap').value, 10);
  if (!Number.isFinite(val) || val < 0) return showMsg('Geçerli bir kapasite girin.', false);
  try {
    const res = await fetch('/capacity', { method: 'POST', headers: headers(), body: JSON.stringify({ capacity: val }) });
    const j = await res.json();
    if (!res.ok) return showMsg(j.error || 'Hata (' + res.status + ')', false);
    showMsg('Kapasite ' + j.capacity + ' olarak ayarlandı.', true);
    refresh();
  } catch (e) {
    showMsg('İstek başarısız: ' + e.message, false);
  }
}

async function setCount() {
  const val = parseInt(document.getElementById('newCount').value, 10);
  if (!Number.isFinite(val) || val < 0) return showMsg('Geçerli bir sayı girin.', false);
  if (!confirm('Sayaç ' + val + ' olarak ayarlansın mı?')) return;
  try {
    const res = await fetch('/reset', { method: 'POST', headers: headers(), body: JSON.stringify({ count: val }) });
    const j = await res.json();
    if (!res.ok) return showMsg(j.error || 'Hata (' + res.status + ')', false);
    showMsg('Sayaç ' + j.count + ' olarak ayarlandı.', true);
    refresh();
  } catch (e) {
    showMsg('İstek başarısız: ' + e.message, false);
  }
}

refresh();
</script>
</body>
</html>`;

// State is stored in R2 as _in_person_count.json: { count: number, capacity?: number }
// capacity is optional for backward compatibility — falls back to IN_PERSON_CAPACITY env var.
async function readState(env) {
  try {
    const obj = await env.DEKONT_BUCKET.get("_in_person_count.json");
    if (!obj) return { count: 0, capacity: null };
    const data = JSON.parse(await obj.text());
    return {
      count: typeof data.count === "number" ? data.count : 0,
      capacity: typeof data.capacity === "number" ? data.capacity : null,
    };
  } catch {
    return { count: 0, capacity: null };
  }
}

function resolveCapacity(env, state) {
  return state.capacity ?? parseInt(env.IN_PERSON_CAPACITY || "200", 10);
}

async function writeState(env, state) {
  const payload = { count: state.count };
  if (state.capacity !== null && state.capacity !== undefined) payload.capacity = state.capacity;
  await env.DEKONT_BUCKET.put("_in_person_count.json", JSON.stringify(payload));
}

function isAuthorized(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const expected = env.ADMIN_SECRET || "";
  return expected && authHeader === `Bearer ${expected}`;
}

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // GET /capacity — returns current in-person registration count
    if (request.method === "GET" && new URL(request.url).pathname === "/capacity") {
      try {
        const state = await readState(env);
        const maxCapacity = resolveCapacity(env, state);
        return new Response(
          JSON.stringify({ inPersonCount: state.count, capacity: maxCapacity, isFull: state.count >= maxCapacity }),
          { headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      } catch {
        return new Response(
          JSON.stringify({ inPersonCount: 0, capacity: parseInt(env.IN_PERSON_CAPACITY || "200", 10), isFull: false }),
          { headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // POST /capacity — updates the capacity limit (admin only, protected by secret)
    if (request.method === "POST" && new URL(request.url).pathname === "/capacity") {
      if (!isAuthorized(request, env)) {
        return new Response(
          JSON.stringify({ error: "Unauthorized" }),
          { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      try {
        const body = await request.json().catch(() => ({}));
        const newCapacity = parseInt(body.capacity, 10);
        if (!Number.isFinite(newCapacity) || newCapacity < 0) {
          return new Response(
            JSON.stringify({ error: "Invalid capacity. Must be a non-negative integer." }),
            { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
        const state = await readState(env);
        state.capacity = newCapacity;
        await writeState(env, state);
        return new Response(
          JSON.stringify({ success: true, capacity: newCapacity, count: state.count, isFull: state.count >= newCapacity }),
          { headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "Failed to set capacity: " + err.message }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // POST /register — increments in-person counter (called when user submits with in-person)
    if (request.method === "POST" && new URL(request.url).pathname === "/register") {
      try {
        const state = await readState(env);
        const maxCapacity = resolveCapacity(env, state);
        if (state.count >= maxCapacity) {
          return new Response(
            JSON.stringify({ error: "Capacity full", isFull: true, count: state.count, capacity: maxCapacity }),
            { status: 409, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
        state.count += 1;
        const newCount = state.count;
        await writeState(env, state);
        return new Response(
          JSON.stringify({ success: true, count: newCount, capacity: maxCapacity, isFull: newCount >= maxCapacity }),
          { headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "Failed to register: " + err.message }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // POST /reset — resets the in-person counter (admin only, protected by secret)
    if (request.method === "POST" && new URL(request.url).pathname === "/reset") {
      if (!isAuthorized(request, env)) {
        return new Response(
          JSON.stringify({ error: "Unauthorized" }),
          { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      try {
        const body = await request.json().catch(() => ({}));
        const state = await readState(env);
        state.count = body.count !== undefined ? parseInt(body.count, 10) : 0;
        await writeState(env, state);
        const newCount = state.count;
        return new Response(
          JSON.stringify({ success: true, count: newCount }),
          { headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "Failed to reset: " + err.message }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // GET /admin — browser-based admin panel (secret is only stored in the browser's localStorage)
    if (request.method === "GET" && new URL(request.url).pathname === "/admin") {
      return new Response(ADMIN_PANEL_HTML, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    try {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!file || typeof file === "string") {
        return new Response(
          JSON.stringify({ error: "No file provided" }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Validate file type
      const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/jpg",
      ];
      if (!allowedTypes.includes(file.type)) {
        return new Response(
          JSON.stringify({ error: "Invalid file type. Only PDF, JPG, PNG allowed." }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        return new Response(
          JSON.stringify({ error: "File too large. Max 5MB." }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // Generate unique filename
      const ext = file.name.split(".").pop() || "bin";
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 8);
      const filename = `dekont_${timestamp}_${random}.${ext}`;

      // Upload to R2
      await env.DEKONT_BUCKET.put(filename, file.stream(), {
        httpMetadata: { contentType: file.type },
      });

      // Build public URL
      const publicUrl = `${env.R2_PUBLIC_URL}/${filename}`;

      return new Response(
        JSON.stringify({ success: true, url: publicUrl, filename }),
        { headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Upload failed: " + err.message }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
  },
};
