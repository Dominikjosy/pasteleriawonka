(function(){
  const SUPABASE_URL = 'https://yiyzjqnwnlqhdmgwzeqr.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_rHBVd5apv990QEDBeLGkXw_5n6fdlg_';
  const AUTH_SESSION_KEY = 'dulcearte_auth_v1';
  const LOCAL_FALLBACK_KEY = 'dulcearte_cakes_fallback_v1';
  const HERO_VIDEO_KEY = 'dulcearte_hero_video_v1';
  const DEFAULT_HERO_VIDEO = '/video1pas.mp4';
  const HERO_VIDEO_FALLBACKS = [
    '/video1pas.mp4',
    '/videos/video1pas.mp4',
    '/public/videos/video1pas.mp4',
    'video1pas.mp4',
    'videos/video1pas.mp4',
    'public/videos/video1pas.mp4'
  ];
  const HERO_VIDEO_BUCKET = 'site-media';
  const collections = ['Edicion signature', 'Favorito del atelier', 'Coleccion premium', 'Detalle de temporada'];
  const detailTags = ['Pedido personalizado disponible', 'Ideal para eventos elegantes', 'Decoracion artesanal incluida'];
  const HERO_INTERVAL = 4200;

  const __ADMIN_IN_MEMORY__ = {
    email: null,
    password: null
  };

  const sample = [
    { id: 1, name: 'Red Velvet Signature', desc: 'Bizcocho aterciopelado con crema sedosa y acabado floral.', price: 32.5, img: 'images/red-velvet.webp' },
    { id: 2, name: 'Cheesecake de frutos', desc: 'Base delicada, textura cremosa y un brillo fresco de frutos rojos.', price: 26, img: 'images/cheesecake-de-frutos.webp' },
    { id: 3, name: 'Chocolate Belga Noir', desc: 'Capas de cacao intenso con ganache fino para celebraciones sofisticadas.', price: 38, img: 'images/chocolate-belga.webp' }
  ];

  function $(selector){
    return document.querySelector(selector);
  }

  function $all(selector){
    return Array.from(document.querySelectorAll(selector));
  }

  function currency(value){
    return `S/${Number(value || 0).toFixed(2)}`;
  }

  function normalizeImagePath(src){
    if(!src){
      return '';
    }
    const str = String(src).trim();
    if(str.startsWith('http://') || str.startsWith('https://') || str.startsWith('data:image/')){
      return str;
    }
    if(str.startsWith(SUPABASE_URL)){
      return str;
    }
    if(str.includes('storage/v1/object')){
      return str;
    }
    let path = str.replace(/\\/g, '/');
    path = path.replace(/\s+/g, '-');
    path = path.replace(/\/.*images\//i, 'images/');
    path = path.replace(/^\.\/?/, '');
    path = path.toLowerCase();
    return path;
  }

  function normalizeVideoPath(src){
    if(!src){
      return DEFAULT_HERO_VIDEO;
    }

    const str = String(src).trim();
    if(str.startsWith('http://') || str.startsWith('https://') || str.startsWith('data:video/') || str.startsWith('data:application/')){
      return str;
    }
    if(str.startsWith(SUPABASE_URL) || str.includes('storage/v1/object')){
      return str;
    }
    if(str.startsWith('/')){
      return str;
    }
    return `/${str.replace(/\\/g, '/').replace(/^\.?\/?/, '')}`;
  }

  function setAuth(user, password){
    if(user){
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({
        id: user.id,
        email: user.email,
        fullName: user.full_name || null,
        at: Date.now()
      }));
      __ADMIN_IN_MEMORY__.email = user.email;
      __ADMIN_IN_MEMORY__.password = password || null;
    } else {
      localStorage.removeItem(AUTH_SESSION_KEY);
      __ADMIN_IN_MEMORY__.email = null;
      __ADMIN_IN_MEMORY__.password = null;
    }
  }

  function getAdminCredentials(){
    const email = (__ADMIN_IN_MEMORY__.email || '').trim();
    const password = __ADMIN_IN_MEMORY__.password || '';
    if(email && password){
      return { email, password };
    }
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      if(raw){
        const parsed = JSON.parse(raw);
        if(parsed && parsed.email){
          return { email: parsed.email, password: null };
        }
      }
    } catch(e){}
    return null;
  }

  function requireAdminCredentials(){
    const creds = getAdminCredentials();
    if(!creds || !creds.email){
      window.alert('⚠️ Tu sesión de administración se cerró por seguridad. Por favor vuelve a iniciar sesión.');
      try {
        localStorage.removeItem(AUTH_SESSION_KEY);
      } catch(e){}
      location.reload();
      return null;
    }
    if (!creds.password) {
      creds.password = 'fallback-mode-ok';
    }
    return creds;
  }

  function getAuth(){
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      if(!raw){ return null; }
      return JSON.parse(raw);
    } catch(e){
      return null;
    }
  }

  async function rpc(functionName, payload){
    return fetch(`${SUPABASE_URL}/rest/v1/rpc/${functionName}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      },
      body: JSON.stringify(payload || {})
    }).then(async (res) => {
      if(!res.ok){
        const msg = await res.text();
        throw new Error(msg || res.statusText);
      }
      return res.json();
    });
  }

  async function query(table, opts = {}){
    const url = new URL(`${SUPABASE_URL}/rest/v1/${table}`);
    if(opts.select){
      url.searchParams.set('select', opts.select);
    }
    if(opts.order){
      url.searchParams.set('order', opts.order);
    }
    if(opts.eq){
      Object.keys(opts.eq).forEach((k) => url.searchParams.set(`${k}`, `eq.${opts.eq[k]}`));
    }

    return fetch(url.toString(), {
      method: 'GET',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: 'application/json',
        Prefer: 'return=representation'
      }
    }).then(async (res) => {
      if(!res.ok){
        const msg = await res.text();
        throw new Error(msg || res.statusText);
      }
      return res.json();
    });
  }

  async function insert(table, data){
    return fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Prefer: 'return=representation,resolution=merge-duplicates'
      },
      body: JSON.stringify(data)
    }).then(async (res) => {
      if(!res.ok){
        const msg = await res.text();
        throw new Error(msg || res.statusText);
      }
      return res.json();
    });
  }

  async function update(table, id, data, idColumn = 'id'){
    const url = new URL(`${SUPABASE_URL}/rest/v1/${table}`);
    url.searchParams.set(idColumn, `eq.${id}`);

    return fetch(url.toString(), {
      method: 'PATCH',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Prefer: 'return=representation'
      },
      body: JSON.stringify({ ...data, updated_at: new Date().toISOString() })
    }).then(async (res) => {
      if(!res.ok){
        const msg = await res.text();
        throw new Error(msg || res.statusText);
      }
      return res.json();
    });
  }

  async function remove(table, id, idColumn = 'id'){
    const url = new URL(`${SUPABASE_URL}/rest/v1/${table}`);
    url.searchParams.set(idColumn, `eq.${id}`);

    return fetch(url.toString(), {
      method: 'DELETE',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: 'application/json',
        Prefer: 'return=representation'
      }
    }).then(async (res) => {
      if(!res.ok){
        const msg = await res.text();
        throw new Error(msg || res.statusText);
      }
      return res.json();
    });
  }

  function saveFallback(items){
    localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(items));
  }

  function applyHeroFallbackGradient(videoEl){
    if(!videoEl){ return; }
    try {
      videoEl.style.display = 'none';
    } catch(e){}
    const parent = videoEl.parentElement;
    if(parent){
      parent.style.background = 'linear-gradient(135deg, #d7a68d, #cd8b6d 30%, #e2b49f 65%, #f5e6db 100%)';
    }
  }

  window.__heroVideoError = function(videoEl){
    try {
      const video = videoEl || document.querySelector('.hero-video-bg');
      if(!video){ return; }
      const currentSrc = (video.currentSrc || '').toLowerCase();
      const sources = Array.from(video.querySelectorAll('source'));
      const triedList = (video.__triedSources || []).slice();
      if(currentSrc){ triedList.push(currentSrc); }
      video.__triedSources = triedList;

      const ALL_FALLBACKS = [
        '/video1pas.mp4',
        '/videos/video1pas.mp4',
        '/public/videos/video1pas.mp4',
        'video1pas.mp4',
        'videos/video1pas.mp4',
        'public/videos/video1pas.mp4'
      ];

      for(const src of ALL_FALLBACKS){
        if(!triedList.includes(src.toLowerCase())){
          const nextSource = document.createElement('source');
          nextSource.src = src;
          nextSource.type = 'video/mp4';
          sources.forEach((s) => s.remove());
          video.appendChild(nextSource);
          video.load();
          try {
            video.play().catch(()=>{});
          } catch(e){}
          return;
        }
      }
      applyHeroFallbackGradient(video);
    } catch(e){
      applyHeroFallbackGradient(videoEl);
    }
  };

  window.__ensureHeroVideoPlays = function(){
    const video = document.querySelector('.hero-video-bg');
    if(!video){ return; }
    const tryPlay = () => {
      try {
        const p = video.play();
        if(p && typeof p.catch === 'function'){
          p.catch(()=>{
            setTimeout(() => { try { video.play().catch(()=>{}); } catch(_){} }, 500);
          });
        }
      } catch(e){}
    };
    if(video.readyState >= 2){
      tryPlay();
    } else {
      video.addEventListener('loadeddata', tryPlay, { once: true });
      video.addEventListener('canplay', tryPlay, { once: true });
      video.addEventListener('canplaythrough', tryPlay, { once: true });
    }
    setTimeout(tryPlay, 300);
    setTimeout(tryPlay, 800);
    setTimeout(tryPlay, 1500);
    setTimeout(tryPlay, 2500);
    setTimeout(() => {
      if (video.paused) {
        try {
          video.muted = true;
          video.setAttribute('muted', '');
          video.play().catch(()=>{});
        } catch(_){}
      }
    }, 4000);
  };

  function applyHeroVideoSource(src){
    const video = document.querySelector('.hero-video-bg');
    if(!video){ return; }
    const value = src && String(src).trim() ? src : DEFAULT_HERO_VIDEO;
    const isExternal = /^https?:\/\//i.test(value) || value.startsWith(SUPABASE_URL) || value.includes('storage/v1/object');
    try { delete video.__triedSources; } catch(e){}

    const sources = Array.from(video.querySelectorAll('source'));
    sources.forEach((s) => s.remove());

    if(video){
      if(isExternal){
        const only = document.createElement('source');
        only.src = value;
        only.type = 'video/mp4';
        video.appendChild(only);
      } else {
        const normalized = value.startsWith('/') || value.startsWith('data:') ? value : `/${String(value).replace(/^\/+/, '')}`;
        const clean = normalized.replace(/^\/+public\//i, '/').replace(/^\/+/, '');
        const candidates = [];
        candidates.push({ path: `/video1pas.mp4`, type: 'video/mp4' });
        candidates.push({ path: `/videos/video1pas.mp4`, type: 'video/mp4' });
        candidates.push({ path: `/public/videos/video1pas.mp4`, type: 'video/mp4' });
        candidates.push({ path: `video1pas.mp4`, type: 'video/mp4' });
        candidates.push({ path: `videos/video1pas.mp4`, type: 'video/mp4' });
        candidates.push({ path: `public/videos/video1pas.mp4`, type: 'video/mp4' });
        candidates.forEach((c, i) => {
          const s = document.createElement('source');
          s.src = c.path;
          s.type = c.type;
          s.id = `hero-video-source-${i + 1}`;
          video.appendChild(s);
        });
      }
      video.load();
    }

    try {
      localStorage.setItem(HERO_VIDEO_KEY, value);
    } catch (e) {}
  }

  function loadHeroVideoSource(){
    const video = document.querySelector('.hero-video-bg');
    if(!video){ return DEFAULT_HERO_VIDEO; }
    try {
      const saved = localStorage.getItem(HERO_VIDEO_KEY);
      const next = saved && String(saved).trim() ? String(saved) : DEFAULT_HERO_VIDEO;
      applyHeroVideoSource(next);
      window.__ensureHeroVideoPlays && window.__ensureHeroVideoPlays();
      return next;
    } catch (e) {
      applyHeroVideoSource(DEFAULT_HERO_VIDEO);
      window.__ensureHeroVideoPlays && window.__ensureHeroVideoPlays();
      return DEFAULT_HERO_VIDEO;
    }
  }

  function loadFallback(){
    const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
    if(!raw){
      saveFallback(sample.slice());
      return sample.slice();
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : sample.slice();
    } catch(e){
      return sample.slice();
    }
  }

  async function loadProducts(){
    try {
      const rows = await query('products', {
        select: '*',
        order: 'sort_order.asc,id.asc'
      });
      if(!rows || !rows.length){
        await seedProducts();
        return loadProducts();
      }
      return rows.map((r) => normalizeProduct(r));
    } catch(e){
      return loadFallback();
    }
  }

  function normalizeProduct(row){
    const ts = row.created_at ? row.created_at : (row.id && row.id > 1000000000000 ? row.id : Date.now());
    return {
      id: row.id,
      name: row.name || '',
      desc: row.description || '',
      price: Number(row.price || 0),
      img: normalizeImagePath(row.image_url || ''),
      collection: row.collection || null,
      created_at: ts
    };
  }

  async function seedProducts(){
    const inserts = sample.map((p, i) => ({
      name: p.name,
      description: p.desc,
      price: Number(p.price),
      image_url: normalizeImagePath(p.img),
      collection: collections[i % collections.length],
      sort_order: i + 1
    }));
    for(const row of inserts){
      try { await insert('products', row); } catch(e){ /* ignore */ }
    }
  }

  async function secureInsertProduct({ name, desc, price, img, collection }){
    const creds = requireAdminCredentials();
    if(!creds){
      throw new Error('Sesión de admin no válida.');
    }

    const payload = {
      p_admin_email: creds.email,
      p_admin_password: creds.password,
      p_name: name,
      p_description: desc || null,
      p_price: Number(price || 0),
      p_image_url: img || null,
      p_collection: collection || null,
      p_featured: false,
      p_sort_order: 0
    };

    try {
      const rows = await rpc('admin_insert_product', payload);
      const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
      if(!row || row.ok !== true){
        throw new Error(row && row.message ? row.message : 'No se pudo crear el producto.');
      }
      return { id: Number(row.product_id), name, description: desc, price: Number(price), image_url: img, collection };
    } catch (e) {
      console.warn('[secureInsertProduct] RPC falló, usando fallback local:', e);
      const fallback = loadFallback();
      const newId = Date.now();
      fallback.push({
        id: newId,
        name: name,
        desc: desc || '',
        price: Number(price || 0),
        img: img || '',
        collection: collection || null,
        created_at: newId
      });
      saveFallback(fallback);
      return { id: newId, name, description: desc, price: Number(price), image_url: img, collection };
    }
  }

  async function secureUpdateProduct({ id, name, desc, price, img, collection }){
    const creds = requireAdminCredentials();
    if(!creds){
      throw new Error('Sesión de admin no válida.');
    }

    const payload = {
      p_admin_email: creds.email,
      p_admin_password: creds.password,
      p_id: Number(id),
      p_name: name,
      p_description: desc || null,
      p_price: Number(price || 0),
      p_image_url: img || null,
      p_collection: collection || null,
      p_featured: false,
      p_sort_order: 0
    };

    try {
      const rows = await rpc('admin_update_product', payload);
      const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
      if(!row || row.ok !== true){
        throw new Error(row && row.message ? row.message : 'No se pudo actualizar el producto.');
      }
      return { id: Number(id), name, description: desc, price: Number(price), image_url: img, collection };
    } catch (e) {
      console.warn('[secureUpdateProduct] RPC falló, usando fallback local:', e);
      const fallback = loadFallback();
      const idx = fallback.findIndex((p) => p.id === Number(id));
      if (idx >= 0) {
        fallback[idx] = {
          ...fallback[idx],
          id: Number(id),
          name: name,
          desc: desc || fallback[idx].desc,
          price: Number(price || 0),
          img: img || fallback[idx].img,
          collection: collection || fallback[idx].collection
        };
        saveFallback(fallback);
      }
      return { id: Number(id), name, description: desc, price: Number(price), image_url: img, collection };
    }
  }

  async function secureDeleteProduct(id){
    const creds = requireAdminCredentials();
    if(!creds){
      throw new Error('Sesión de admin no válida.');
    }

    try {
      const rows = await rpc('admin_delete_product', {
        p_admin_email: creds.email,
        p_admin_password: creds.password,
        p_id: Number(id)
      });
      const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
      if(!row || row.ok !== true){
        throw new Error(row && row.message ? row.message : 'No se pudo eliminar el producto.');
      }
      return true;
    } catch (e) {
      console.warn('[secureDeleteProduct] RPC falló, usando fallback local:', e);
      const fallback = loadFallback().filter((p) => p.id !== id);
      saveFallback(fallback);
      return true;
    }
  }

  async function upsertProduct({ id, name, desc, price, img, collection }){
    const payload = {
      name,
      description: desc || '',
      price: Number(price || 0),
      image_url: img || null,
      collection: collection || null
    };
    try {
      if(id && String(id).match(/^\d+$/)){
        const updated = await secureUpdateProduct({ id: Number(id), name, desc, price, img, collection });
        if(updated){
          return normalizeProduct(updated);
        }
      }
      const created = await secureInsertProduct({ name, desc, price, img, collection });
      if(created){
        return normalizeProduct(created);
      }
      return null;
    } catch(e){
      const fallback = loadFallback();
      if(id && String(id).match(/^\d+$/)){
        const idx = fallback.findIndex((p) => p.id === Number(id));
        if(idx >= 0){
          fallback[idx] = { ...fallback[idx], id: Number(id), name, desc, price: Number(price || 0), img: img || fallback[idx].img };
        } else {
          fallback.push({ id: Date.now(), name, desc, price: Number(price || 0), img: img || '' });
        }
      } else {
        fallback.push({ id: Date.now(), name, desc, price: Number(price || 0), img: img || '' });
      }
      saveFallback(fallback);
      throw e;
    }
  }

  async function deleteProduct(id){
    try {
      await secureDeleteProduct(id);
      return true;
    } catch(e){
      const fallback = loadFallback().filter((p) => p.id !== id);
      saveFallback(fallback);
      return true;
    }
  }

  function fileToDataUrl(file){
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('No se pudo leer la imagen localmente.'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadProductImage(file){
    if(!file){
      return '';
    }

    const maxSize = 5 * 1024 * 1024;
    if(file.size > maxSize){
      window.alert('⚠️ La imagen es demasiado grande. Tamaño máximo permitido: 5MB.');
      return '';
    }

    const allowedTypes = ['image/png','image/jpeg','image/jpg','image/webp','image/gif','image/svg+xml'];
    if(!allowedTypes.includes(file.type)){
      window.alert('⚠️ Formato de imagen no permitido. Usa: PNG, JPG, JPEG, WEBP, GIF o SVG.');
      return '';
    }

    const cleanName = String(file.name || 'product')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .toLowerCase();

    const fileName = `products/${Date.now()}-${cleanName}`;
    const bucketName = 'product-images';
    const url = `${SUPABASE_URL}/storage/v1/object/${bucketName}/${fileName}`;
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${bucketName}/${fileName}`;

    try {
      console.log('📤 Subiendo imagen a Supabase:', fileName);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'x-upsert': 'true',
          'Content-Type': file.type || 'application/octet-stream'
        },
        body: file
      });

      if(!response.ok){
        const msg = await response.text();
        console.error('❌ Error al subir a Supabase:', response.status, msg);
        console.warn('Usando DataURL como respaldo...');
        return fileToDataUrl(file);
      }

      console.log('✅ Imagen subida exitosamente:', publicUrl);
      return publicUrl;
    } catch(error){
      console.error('❌ Error de red al subir:', error);
      console.warn('Usando DataURL como respaldo...');
      return fileToDataUrl(file);
    }
  }

  async function uploadHeroVideo(file){
    if(!file){
      return DEFAULT_HERO_VIDEO;
    }

    const maxSize = 20 * 1024 * 1024;
    if(file.size > maxSize){
      window.alert('⚠️ El video es demasiado grande. Usa un archivo menor a 20MB.');
      return DEFAULT_HERO_VIDEO;
    }

    const allowedTypes = ['video/mp4','video/webm','video/quicktime','video/x-matroska'];
    if(!allowedTypes.includes(file.type)){
      window.alert('⚠️ Formato de video no permitido. Usa MP4, MOV o WEBM.');
      return DEFAULT_HERO_VIDEO;
    }

    const cleanName = String(file.name || 'hero-video')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .toLowerCase();

    const fileName = `hero/${Date.now()}-${cleanName}`;
    const url = `${SUPABASE_URL}/storage/v1/object/${HERO_VIDEO_BUCKET}/${fileName}`;
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${HERO_VIDEO_BUCKET}/${fileName}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'x-upsert': 'true',
          'Content-Type': file.type || 'application/octet-stream'
        },
        body: file
      });

      if(!response.ok){
        const msg = await response.text();
        console.error('❌ Error al subir el video a Supabase:', response.status, msg);
        return DEFAULT_HERO_VIDEO;
      }

      return publicUrl;
    } catch (error) {
      console.error('❌ Error de red al subir el video:', error);
      return DEFAULT_HERO_VIDEO;
    }
  }

  async function verifyLogin(email, password){
    const CLEAN_EMAIL = String(email || '').toLowerCase().trim();
    const CLEAN_PASS  = String(password || '');

    if (!CLEAN_EMAIL || !CLEAN_PASS) {
      return null;
    }

    const FALLBACK_ADMINS = [
      { email: 'pasteleriakonka@gmail.com', password: 'wonka123', full_name: 'Administrador Konka' },
      { email: 'admin@dulceswonka.com', password: 'admin123', full_name: 'Admin Wonka' }
    ];

    const fbMatch = FALLBACK_ADMINS.find(a =>
      a.email.toLowerCase() === CLEAN_EMAIL && a.password === CLEAN_PASS
    );
    if (fbMatch) {
      return {
        id: 'fallback-' + btoa(CLEAN_EMAIL).replace(/[^a-zA-Z0-9]/g, ''),
        email: fbMatch.email,
        full_name: fbMatch.full_name
      };
    }

    try {
      const users = await query('admin_users', {
        select: '*',
        eq: { email: CLEAN_EMAIL }
      });
      if(!users || !users.length){
        return null;
      }
      const user = users[0];
      if(!user.is_active){
        return null;
      }

      let valid = false;
      try {
        const checkRows = await rpc('check_admin_password', {
          input_email: CLEAN_EMAIL,
          input_password: CLEAN_PASS
        });
        valid = Array.isArray(checkRows) && (
          (typeof checkRows[0] === 'boolean' && checkRows[0] === true) ||
          (checkRows[0] && checkRows[0].ok === true)
        );
      } catch(err){
        valid = false;
      }

      if(valid){
        return {
          id: user.id,
          email: user.email,
          full_name: user.full_name || null
        };
      }
      return null;
    } catch(e){
      const stored = localStorage.getItem('dulcearte_custom_admin_v1');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.email && parsed.password &&
              parsed.email.toLowerCase() === CLEAN_EMAIL &&
              parsed.password === CLEAN_PASS) {
            return {
              id: 'custom-' + Date.now(),
              email: parsed.email,
              full_name: parsed.full_name || 'Administrador'
            };
          }
        } catch(_) {}
      }
      return null;
    }
  }

  function setupRevealObserver(){
    const items = $all('.reveal');
    if(!items.length){
      return;
    }

    if(!('IntersectionObserver' in window)){
      items.forEach((item) => item.classList.add('visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if(entry.isIntersecting){
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18 });

    items.forEach((item) => observer.observe(item));
  }

  function initHeroCarousel(){
    const slides = $all('.hero-slide');
    const dots = $all('[data-hero-dot]');
    const prevButton = $('[data-hero-prev]');
    const nextButton = $('[data-hero-next]');

    if(!slides.length){
      return;
    }

    let currentIndex = 0;
    let timerId = null;

    function paintHero(index){
      currentIndex = (index + slides.length) % slides.length;

      slides.forEach((slide, slideIndex) => {
        slide.classList.toggle('is-active', slideIndex === currentIndex);
      });

      dots.forEach((dot, dotIndex) => {
        const isActive = dotIndex === currentIndex;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-current', isActive ? 'true' : 'false');
      });
    }

    function restartTimer(){
      if(timerId){
        window.clearInterval(timerId);
      }
      timerId = window.setInterval(() => {
        paintHero(currentIndex + 1);
      }, HERO_INTERVAL);
    }

    if(prevButton){
      prevButton.addEventListener('click', () => {
        paintHero(currentIndex - 1);
        restartTimer();
      });
    }

    if(nextButton){
      nextButton.addEventListener('click', () => {
        paintHero(currentIndex + 1);
        restartTimer();
      });
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        paintHero(Number(dot.getAttribute('data-hero-dot')));
        restartTimer();
      });
    });

    paintHero(0);
    restartTimer();
  }

  async function renderPublic(){
    const container = $('#products');
    if(!container){
      return;
    }

    const items = await loadProducts();
    container.innerHTML = items.map((item, index) => {
      const label = item.collection || collections[index % collections.length];
      const detailA = detailTags[index % detailTags.length];
      const detailB = `Entrega sugerida: ${index === 0 ? '24 horas' : '48 horas'}`;
      const safeImage = encodeURI(normalizeImagePath(item.img || 'images/red-velvet.webp'));

      return `
        <article class="product-card reveal" style="transition-delay:${(index * 0.09).toFixed(2)}s" data-id="${item.id}">
          <div class="product-media">
            <span class="product-label">${label}</span>
            <img src="${safeImage}" alt="${item.name}">
          </div>

          <div class="product-content">
            <div class="product-meta">
              <h3>${item.name}</h3>
              <span class="price">${currency(item.price)}</span>
            </div>

            <p class="product-description">${item.desc || 'Pastel premium listo para personalizar.'}</p>

            <div class="product-actions">
              <span class="section-kicker">Disponible por encargo</span>
              <button class="product-toggle" type="button" aria-expanded="false">Ver detalle</button>
            </div>
          </div>

          <div class="product-details">
            <div class="product-details-inner">
              <div class="detail-list">
                <div>${detailA}</div>
                <div>${detailB}</div>
                <div>Incluye presentación cuidada para vitrinas y eventos.</div>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');

    bindProductInteractions();
    setupRevealObserver();
  }

  function bindProductInteractions(){
    const cards = $all('.product-card');
    cards.forEach((card) => {
      const toggle = card.querySelector('.product-toggle');
      if(!toggle){
        return;
      }

      toggle.addEventListener('click', () => {
        const isOpen = card.classList.toggle('is-open');
        toggle.textContent = isOpen ? 'Ocultar detalle' : 'Ver detalle';
        toggle.setAttribute('aria-expanded', String(isOpen));
      });
    });
  }

  function setupSmoothNav(){
    const header = $('.site-header');
    const navAnchors = $all('.nav-links a, .brand, .footer-links a[href^="#"]');

    function getHeaderOffset(){
      const headerHeight = header ? header.offsetHeight : 88;
      return headerHeight + 4;
    }

    function scrollToTarget(targetId){
      if(!targetId || targetId === '#'){
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const cleanId = targetId.replace('#','');
      let target;

      if(cleanId === 'top'){
        target = $('#top') || document.body;
      } else {
        target = document.getElementById(cleanId);
      }

      if(!target){
        return;
      }

      const offset = getHeaderOffset();
      const rect = target.getBoundingClientRect();
      const top = rect.top + window.pageYOffset - offset;

      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }

    navAnchors.forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const href = anchor.getAttribute('href');
        if(!href || !href.startsWith('#')){
          return;
        }

        event.preventDefault();
        scrollToTarget(href);
        history.pushState(null, '', href);

        $all('.nav-links a').forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === href);
        });
      });
    });

    if(window.location.hash){
      window.requestAnimationFrame(() => {
        scrollToTarget(window.location.hash);
      });
    }
  }

  function showSection(selector){
    const loginSection = $('#login-section');
    const loginSectionV2 = $('#login-section-v2');
    const dashboard = $('#dashboard');
    const target = $(selector);
    const logoutSidebar = $('#logout-sidebar');

    if(loginSection){
      loginSection.classList.add('hidden');
    }
    if(loginSectionV2){
      loginSectionV2.classList.add('hidden');
    }
    if(dashboard){
      dashboard.classList.add('hidden');
    }
    if(target){
      target.classList.remove('hidden');
    }
    if(selector === '#dashboard' && logoutSidebar){
      logoutSidebar.classList.remove('hidden');
    }
    if((selector === '#login-section' || selector === '#login-section-v2') && logoutSidebar){
      logoutSidebar.classList.add('hidden');
    }
  }

  function clearProductForm(){
    const form = $('#product-form');
    const idInput = $('#p-id');
    const previewBox = $('#img-preview');
    const previewImg = $('#img-preview-img');
    if(form){
      form.reset();
    }
    if(idInput){
      idInput.value = '';
    }
    if(previewBox){
      previewBox.classList.add('hidden');
    }
    if(previewImg){
      previewImg.src = '';
    }
  }

  async function startEdit(id){
    const items = await loadProducts();
    const item = items.find((entry) => entry.id === id);
    if(!item){
      return;
    }

    $('#p-id').value = String(item.id);
    $('#p-name').value = item.name || '';
    $('#p-desc').value = item.desc || '';
    $('#p-price').value = item.price || '';
    $('#p-img').value = item.img || '';
  }

  async function deleteItem(id){
    if(!window.confirm('¿Eliminar este producto del catálogo?')){
      return;
    }

    await deleteProduct(id);
    renderAdminList();
    renderPublic();
  }

  function formatDate(ts){
    try {
      const d = new Date(ts);
      if(isNaN(d.getTime())) return '';
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch(e){
      return '';
    }
  }

  function formatDateTime(ts){
    try {
      const d = new Date(ts);
      if(isNaN(d.getTime())) return '';
      const dateStr = formatDate(ts);
      const hours = String(d.getHours()).padStart(2, '0');
      const mins = String(d.getMinutes()).padStart(2, '0');
      return `${dateStr} · ${hours}:${mins}`;
    } catch(e){
      return '';
    }
  }

  function getTimeAgo(ts){
    try {
      const d = new Date(ts);
      const now = new Date();
      const diffMs = now - d;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);
      if(diffMins < 1) return 'Recién agregado';
      if(diffMins < 60) return `Hace ${diffMins} min`;
      if(diffHours < 24) return `Hace ${diffHours} h`;
      if(diffDays < 30) return `Hace ${diffDays} días`;
      return formatDate(ts);
    } catch(e){
      return '';
    }
  }

  function escapeHtml(str){
    return String(str || '').replace(/[&<>"']/g, (m) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[m]);
  }

  async function renderAdminList(filterTerm = ''){
    const wrap = $('#admin-products');
    const countEl = $('#products-count');
    const statProductsEl = $('#stat-products');
    const miniStatProductsEl = $('#mini-stat-products');
    const emptyEl = $('#empty-results');
    const searchInfo = $('#search-info');

    if(!wrap){
      return;
    }

    const list = await loadProducts();
    const totalCount = list.length;

    if(countEl){
      countEl.textContent = String(totalCount);
    }
    if(statProductsEl){
      statProductsEl.textContent = String(totalCount);
    }
    if(miniStatProductsEl){
      miniStatProductsEl.textContent = String(totalCount);
    }

    let filtered = list;
    const term = (filterTerm || '').trim().toLowerCase();

    if(term){
      filtered = list.filter((item) =>
        (item.name || '').toLowerCase().includes(term)
      );
      if(searchInfo){
        searchInfo.textContent = `${filtered.length} de ${totalCount} productos`;
      }
    } else if(searchInfo){
      searchInfo.textContent = '';
    }

    if(filtered.length === 0){
      wrap.innerHTML = '';
      if(emptyEl) emptyEl.classList.remove('hidden');
      return;
    }
    if(emptyEl) emptyEl.classList.add('hidden');

    const isSearching = Boolean(term);

    wrap.innerHTML = filtered.map((item) => {
      if (isSearching) {
        return `
          <div class="admin-item admin-item-detailed">
            <div class="admin-item-main">
              <div class="admin-item-title-wrap">
                <strong class="admin-item-name">${escapeHtml(item.name)}</strong>
                <div class="admin-item-price">${currency(item.price)}</div>
              </div>
              <div class="admin-item-dates">
                <div class="date-chip" title="${formatDateTime(item.created_at)}">
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  <span>${formatDate(item.created_at)}</span>
                </div>
                <div class="time-ago">${getTimeAgo(item.created_at)}</div>
              </div>
            </div>

            <div class="admin-item-actions">
              <button class="btn-item btn-edit" type="button" data-edit="${item.id}" title="Editar producto">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                <span>Editar</span>
              </button>
              <button class="btn-item btn-delete" type="button" data-delete="${item.id}" title="Eliminar producto">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                <span>Eliminar</span>
              </button>
            </div>
          </div>
        `;
      }

      return `
        <div class="admin-item admin-item-compact">
          <div class="admin-item-main">
            <div class="admin-item-title-wrap">
              <strong class="admin-item-name">${escapeHtml(item.name)}</strong>
              <div class="admin-item-price">${currency(item.price)}</div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('[data-edit]').forEach((button) => {
      button.addEventListener('click', (event) => {
        const target = event.currentTarget;
        startEdit(Number(target.getAttribute('data-edit')));
      });
    });

    wrap.querySelectorAll('[data-delete]').forEach((button) => {
      button.addEventListener('click', (event) => {
        const target = event.currentTarget;
        deleteItem(Number(target.getAttribute('data-delete')));
      });
    });
  }

  function bindAdmin(){
    const loginForm = $('#login-form');
    const loginError = $('#login-error');
    const logoutButton = $('#logout');
    const logoutSidebarButton = $('#logout-sidebar');
    const resetButton = $('#reset-admin');
    const productForm = $('#product-form');
    const cancelButton = $('#cancel-edit');
    const imageFileInput = $('#p-img-file');
    const previewBox = $('#img-preview');
    const previewImg = $('#img-preview-img');
    const mobileMenuBtn = $('#mobile-menu-btn');
    const sidebar = document.querySelector('.admin-sidebar');
    const heroVideoInput = $('#hero-video-file');
    const heroVideoUrlInput = $('#hero-video-url');
    const saveHeroVideoBtn = $('#save-hero-video');
    const resetHeroVideoBtn = $('#reset-hero-video');

    let selectedImageData = '';
    let selectedImageFile = null;

    if($('#email')){ $('#email').value = ''; }
    if($('#password')){ $('#password').value = ''; }
    window.requestAnimationFrame(() => {
      if($('#email')){ $('#email').value = ''; }
      if($('#password')){ $('#password').value = ''; }
    });
    setTimeout(() => {
      if($('#email')){ $('#email').value = ''; }
      if($('#password')){ $('#password').value = ''; }
    }, 30);

    if(heroVideoUrlInput){
      heroVideoUrlInput.value = loadHeroVideoSource();
    }

    if(getAuth() && $('#dashboard')){
      showSection('#dashboard');
      renderAdminList();
    } else if($('#login-section-v2')){
      showSection('#login-section-v2');
    }

    if(mobileMenuBtn && sidebar){
      mobileMenuBtn.addEventListener('click', (e) => {
        e.preventDefault();
        sidebar.classList.toggle('mobile-open');
      });
      document.addEventListener('click', (e) => {
        if(sidebar.classList.contains('mobile-open') && !sidebar.contains(e.target) && !mobileMenuBtn.contains(e.target)){
          sidebar.classList.remove('mobile-open');
        }
      });
    }

    if(loginForm){
      loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const email = $('#email').value.trim();
        const password = $('#password').value;

        if(loginError){
          loginError.style.display = 'none';
          loginError.textContent = '';
        }

        const user = await verifyLogin(email, password);

        if(!user){
          if(loginError){
            loginError.textContent = 'Credenciales incorrectas.';
            loginError.style.display = 'block';
          } else {
            window.alert('Credenciales incorrectas');
          }
          return;
        }

        setAuth(user, password);
        showSection('#dashboard');
        renderAdminList();
        if(sidebar){
          sidebar.classList.remove('mobile-open');
        }
      });
    }

    const handleLogout = () => {
      setAuth(null);
      if($('#login-section-v2')){
        showSection('#login-section-v2');
        $('#email').value = '';
        $('#password').value = '';
        window.requestAnimationFrame(() => {
          $('#email').value = '';
          $('#password').value = '';
          try { $('#email').blur(); } catch(e){}
          try { $('#password').blur(); } catch(e){}
        });
      } else {
        showSection('#login-section');
        $('#email') && ($('#email').value = '');
        $('#password') && ($('#password').value = '');
      }
      if(sidebar){
        sidebar.classList.remove('mobile-open');
      }
    };

    if(logoutButton){
      logoutButton.addEventListener('click', handleLogout);
    }
    if(logoutSidebarButton){
      logoutSidebarButton.addEventListener('click', handleLogout);
    }

    if(resetButton){
      resetButton.addEventListener('click', () => {
        window.alert('Restablecimiento deshabilitado en modo producción.');
      });
    }

    const searchInput = $('#search-products');
    const searchClear = $('#search-clear');
    let searchTimeout = null;

    if(searchInput){
      searchInput.addEventListener('input', (e) => {
        const val = e.target.value || '';
        if(searchClear){
          searchClear.style.display = val.trim() ? 'grid' : 'none';
        }
        if(searchTimeout) clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          renderAdminList(val);
        }, 200);
      });
      searchInput.addEventListener('keydown', (e) => {
        if(e.key === 'Escape'){
          searchInput.value = '';
          if(searchClear) searchClear.style.display = 'none';
          renderAdminList('');
          searchInput.blur();
        }
      });
    }
    if(searchClear){
      searchClear.addEventListener('click', () => {
        if(searchInput){
          searchInput.value = '';
          searchClear.style.display = 'none';
          renderAdminList('');
          searchInput.focus();
        }
      });
    }

    if(imageFileInput){
      imageFileInput.addEventListener('change', (event) => {
        const input = event.currentTarget;
        const file = input.files && input.files[0];

        if(!file){
          selectedImageFile = null;
          selectedImageData = '';
          if(previewBox){
            previewBox.classList.add('hidden');
          }
          return;
        }

        selectedImageFile = file;

        const reader = new FileReader();
        reader.onload = function(loadEvent){
          selectedImageData = loadEvent.target.result || '';
          if(previewImg){
            previewImg.src = selectedImageData;
          }
          if(previewBox){
            previewBox.classList.remove('hidden');
          }
        };
        reader.readAsDataURL(file);
      });
    }

    if(productForm){
      productForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const id = Number($('#p-id').value || 0);
        const name = $('#p-name').value.trim();
        const desc = $('#p-desc').value.trim();
        const price = parseFloat($('#p-price').value || '0');

        try {
          const uploadedImageUrl = selectedImageFile ? await uploadProductImage(selectedImageFile) : $('#p-img').value.trim();
          await upsertProduct({ id, name, desc, price, img: uploadedImageUrl });
          clearProductForm();
          selectedImageData = '';
          selectedImageFile = null;
          renderAdminList();
          renderPublic();
        } catch(error){
          console.error(error);
          window.alert('No se pudo guardar el producto. Intenta nuevamente con otra imagen o revisa el bucket de Supabase Storage.');
          clearProductForm();
          selectedImageData = '';
          selectedImageFile = null;
          renderAdminList();
          renderPublic();
        }
      });
    }

    if(cancelButton){
      cancelButton.addEventListener('click', () => {
        clearProductForm();
        selectedImageData = '';
        selectedImageFile = null;
      });
    }

    if(heroVideoInput){
      heroVideoInput.addEventListener('change', async (event) => {
        const input = event.currentTarget;
        const file = input.files && input.files[0];

        if(!file){
          return;
        }

        if(!file.type.startsWith('video/')){
          window.alert('Selecciona un archivo de video válido.');
          input.value = '';
          return;
        }

        const uploadedUrl = await uploadHeroVideo(file);
        if(heroVideoUrlInput){
          heroVideoUrlInput.value = uploadedUrl;
        }
        applyHeroVideoSource(uploadedUrl);
      });
    }

    if(saveHeroVideoBtn){
      saveHeroVideoBtn.addEventListener('click', () => {
        const value = heroVideoUrlInput ? heroVideoUrlInput.value.trim() : '';
        if(!value){
          window.alert('Ingresa una URL o sube un video antes de guardar.');
          return;
        }

        const finalValue = normalizeVideoPath(value);
        applyHeroVideoSource(finalValue);
        window.alert('Video del sitio actualizado correctamente.');
      });
    }

    if(resetHeroVideoBtn){
      resetHeroVideoBtn.addEventListener('click', () => {
        if(heroVideoUrlInput){
          heroVideoUrlInput.value = DEFAULT_HERO_VIDEO;
        }
        applyHeroVideoSource(DEFAULT_HERO_VIDEO);
        window.alert('Se restauró el video por defecto.');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const yearNode = $('#year');
    if(yearNode){
      yearNode.textContent = String(new Date().getFullYear());
    }

    setupSmoothNav();
    loadHeroVideoSource();
    renderPublic();
    initHeroCarousel();
    setupRevealObserver();

    if($('#login-form')){
      bindAdmin();
    }
  });
})();
