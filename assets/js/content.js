// Carrega textos, projetos e tecnologias do Supabase e aplica na página.
// Se der erro ou demorar, o HTML estático continua valendo (o site nunca quebra).
// Tudo é inserido com textContent/atributos (nunca innerHTML), para evitar XSS.
(function () {
  // Cloudflare e Umami (contagem de visitas). Ficam aqui, e não no HTML, para não contar
  // quando o site está dentro da moldura de prévia do painel.
  if (window.parent === window) {
    const umami = document.createElement('script');
    umami.defer = true;
    umami.src = 'https://cloud.umami.is/script.js';
    umami.setAttribute('data-website-id', 'c42e7a1d-dd2d-402f-b242-e48a7255a04f');
    document.head.appendChild(umami);

    const beacon = document.createElement('script');
    beacon.type = 'module';
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    beacon.setAttribute('data-cf-beacon', '{"token": "7608e650b709424786162cbe5b64b6dc"}');
    document.head.appendChild(beacon);
  }

  const TIMEOUT_MS = 2500;
  const isHttps = (u) => typeof u === 'string' && /^https:\/\//i.test(u);
  const isImg = (u) => isHttps(u) || /^imagens\//.test(u || '');

  // Imagens locais otimizadas: versões WebP em vários tamanhos, geradas dos
  // originais. Quando o Supabase aponta para um original conhecido (local ou
  // o pôster do Convite Digital no Storage), o navegador baixa só o tamanho
  // que a tela precisa; URL externa desconhecida continua como está.
  // Nos pôsteres, sizes=1px no celular porque lá o pôster fica oculto
  // (display:none) — assim baixa só a menor variante.
  const POSTER_SIZES = '(max-width: 768px) 1px, (max-width: 1288px) 57vw, 745px';
  const OPTIMIZED_IMAGES = {
    'imagens/fotos_pessoais/matheus_bigode.jpeg': {
      src: 'imagens/fotos_pessoais/matheus_bigode-640.webp',
      srcset:
        'imagens/fotos_pessoais/matheus_bigode-420.webp 420w, ' +
        'imagens/fotos_pessoais/matheus_bigode-640.webp 640w, ' +
        'imagens/fotos_pessoais/matheus_bigode-800.webp 800w',
      sizes: '(max-width: 768px) 210px, (max-width: 992px) 320px, 400px',
    },
    'imagens/projetos/foto-sennatech.png': {
      src: 'imagens/projetos/foto-sennatech-640.webp',
      srcset:
        'imagens/projetos/foto-sennatech-320.webp 320w, ' +
        'imagens/projetos/foto-sennatech-640.webp 640w, ' +
        'imagens/projetos/foto-sennatech-828.webp 828w',
      sizes: POSTER_SIZES,
    },
    'imagens/projetos/foto-site-seguro.png': {
      src: 'imagens/projetos/foto-site-seguro-423.webp',
      srcset:
        'imagens/projetos/foto-site-seguro-320.webp 320w, ' +
        'imagens/projetos/foto-site-seguro-423.webp 423w',
      sizes: POSTER_SIZES,
    },
    'imagens/projetos/foto-ore-comigo.png': {
      src: 'imagens/projetos/foto-ore-comigo-405.webp',
      srcset:
        'imagens/projetos/foto-ore-comigo-320.webp 320w, ' +
        'imagens/projetos/foto-ore-comigo-405.webp 405w',
      sizes: POSTER_SIZES,
    },
    // Pôster do Convite Digital: o original é um PNG de ~734 KiB no Storage
    // do Supabase; a chave é o nome do arquivo lá.
    '0ca823a2-f6ee-4caf-9730-ac711555adfc.png': {
      src: 'imagens/projetos/foto-convite-digital-640.webp',
      srcset:
        'imagens/projetos/foto-convite-digital-320.webp 320w, ' +
        'imagens/projetos/foto-convite-digital-640.webp 640w, ' +
        'imagens/projetos/foto-convite-digital-828.webp 828w',
      sizes: POSTER_SIZES,
    },
  };

  function localImagePath(u) {
    if (typeof u !== 'string') return '';
    const path = u.split(/[?#]/)[0];
    const i = path.indexOf('imagens/');
    // Sem "imagens/" no caminho, usa o nome do arquivo (pôster no Storage).
    return i === -1 ? path.split('/').pop() : path.slice(i);
  }

  // Aplica src/srcset/sizes otimizados se a URL for um original conhecido.
  // Retorna false para URL externa/desconhecida.
  function applyOptimizedImage(img, url) {
    const opt = OPTIMIZED_IMAGES[localImagePath(url)];
    if (!opt) return false;
    img.srcset = opt.srcset;
    img.sizes = opt.sizes;
    img.src = opt.src;
    return true;
  }

  // O vendor do Supabase (~220 KB) só é baixado aqui, sob demanda,
  // em vez de entrar no carregamento inicial da página.
  function loadSupabaseVendor() {
    if (window.supabase) return Promise.resolve(true);
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'assets/vendor/supabase.js';
      script.onload = () => resolve(!!window.supabase);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }

  async function load() {
    if (!window.SUPABASE_URL) return;
    if (!(await loadSupabaseVendor())) return;
    const db = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const [content, projects, skills, sections] = await Promise.all([
      db.from('site_content').select('key,value'),
      db.from('projects').select('title,description,url,image_url').eq('visible', true).order('position'),
      db.from('skills').select('name').eq('visible', true).order('position'),
      db.from('secoes').select('chave,visivel'),
    ]);

    if (!content.error && content.data) applyContent(Object.fromEntries(content.data.map((r) => [r.key, r.value])));
    if (!projects.error && projects.data && projects.data.length) renderProjects(projects.data);
    if (!skills.error && skills.data && skills.data.length) renderSkills(skills.data);
    // Nada visível (e a consulta deu certo): o bloco some, em vez de voltar o conteúdo
    // antigo escrito no HTML. Com erro na consulta, o HTML continua valendo.
    const empty = (r) => !r.error && Array.isArray(r.data) && r.data.length === 0;
    const extra = [].concat(empty(projects) ? ['projects'] : [], empty(skills) ? ['about_skills', 'marquee'] : []);
    // Se a tabela ainda não existir (ou der erro), nenhuma seção é ocultada.
    if (!sections.error && sections.data) applySections(sections.data, extra);
    else if (extra.length) applySections([], extra);
  }

  // ── Seções ocultas pelo painel ───────────────────
  // Cada trecho do HTML marcado com data-section="chave" some quando a seção está inativa.
  // A lista fica guardada no navegador (localStorage) para theme-init.js já esconder antes de pintar a página.
  function applySections(list, extraHidden) {
    const hidden = list.filter((s) => s.visivel === false).map((s) => s.chave);
    (extraHidden || []).forEach((k) => { if (hidden.indexOf(k) === -1) hidden.push(k); });
    document.querySelectorAll('[data-section]').forEach((n) => {
      n.hidden = hidden.indexOf(n.dataset.section) !== -1;
    });
    const cl = document.documentElement.classList;
    [...cl].filter((k) => k.indexOf('hide-') === 0).forEach((k) => cl.remove(k));
    hidden.forEach((k) => { if (/^[a-z_]+$/.test(k)) cl.add('hide-' + k); });
    try { localStorage.setItem('hidden-sections', JSON.stringify(hidden)); } catch (e) { /* sem storage: tudo bem */ }
  }

  // Texto com formatação simples: "\n" vira quebra de linha e |palavra| vira destaque.
  // spec = "tag.classe" do destaque (ex.: "b.hl", "span", "strong"). Tudo via textContent (sem innerHTML).
  function rich(node, text, spec) {
    const parts = String(spec || 'span').split('.');
    const frag = document.createDocumentFragment();
    text.split('\n').forEach((line, i) => {
      if (i) frag.appendChild(document.createElement('br'));
      const seg = line.split('|');
      seg.forEach((s, j) => {
        if (!s) return;
        if (j % 2 === 1 && j < seg.length - 1) frag.appendChild(el(parts[0], parts[1] || '', s));
        else frag.appendChild(document.createTextNode(s));
      });
    });
    node.replaceChildren(frag);
  }

  // Nome: capa (letra por letra), logos e texto alternativo da foto.
  // Só refaz a capa quando o nome é outro: com o mesmo nome o HTML fica como está.
  function applyName(full) {
    const words = full.split(/\s+/);
    const first = words[0];
    // A capa tem duas linhas: primeiro e último nome. O nome completo fica no aria-label.
    const parts = words.length > 1 ? [first, words[words.length - 1]] : [first];

    const h1 = document.querySelector('.hero-name');
    const line = h1 && h1.querySelector('.hn-line');
    if (h1 && line) {
      h1.setAttribute('aria-label', full);
      const wanted = parts.join(' ').toLocaleUpperCase('pt-BR');
      const current = Array.from(h1.querySelectorAll('.hn-word')).map((w) => w.textContent).join(' ');
      if (current !== wanted) {
        const frag = document.createDocumentFragment();
        parts.forEach((word, w) => {
          if (w) frag.appendChild(document.createTextNode(' '));
          const box = el('span', 'hn-word');
          Array.from(word.toLocaleUpperCase('pt-BR')).forEach((ch, i) => {
            const s = el('span', 'hn-ch', ch);
            // a segunda palavra começa um pouco depois, como no HTML original
            s.style.setProperty('--i', String((w ? 4 : 0) + i));
            box.appendChild(s);
          });
          frag.appendChild(box);
        });
        line.replaceChildren(frag);
        // O tamanho do nome foi pensado para palavras de até 7 letras
        const longest = Math.max(...parts.map((p) => Array.from(p).length));
        h1.style.fontSize = longest > 7 ? 7 / longest + 'em' : '';
      }
    }

    document.querySelectorAll('a.logo').forEach((a) => {
      const text = Array.from(a.childNodes).find((n) => n.nodeType === 3);
      if (text) text.nodeValue = first;
    });

    const photo = document.querySelector('img.about-photo');
    if (photo) photo.alt = 'Foto de ' + full + ', desenvolvedor web';
  }

  function applyContent(c) {
    if (typeof c.nome === 'string' && c.nome.trim()) applyName(c.nome.trim().slice(0, 60));

    document.querySelectorAll('[data-content]').forEach((n) => {
      const v = c[n.dataset.content];
      if (typeof v !== 'string') return;
      // Texto apagado no painel some do site (antes aparecia o texto antigo do HTML).
      n.classList.toggle('content-empty', v === '');
      if (v === '') return;
      if (n.dataset.rich) rich(n, v, n.dataset.rich);
      else n.textContent = v;
    });

    // Frase em destaque: o rótulo de acessibilidade acompanha o texto
    const manifesto = document.getElementById('manifesto');
    if (manifesto && c.manifesto_text) manifesto.setAttribute('aria-label', c.manifesto_text.replace(/\|/g, ''));

    // Terminal do início: skills separadas por vírgula
    const termSkills = document.getElementById('terminalSkills');
    const skillsList = (c.terminal_skills || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (termSkills && skillsList.length) {
      termSkills.replaceChildren();
      skillsList.forEach((s, i) => {
        if (i) termSkills.appendChild(document.createTextNode(', '));
        termSkills.appendChild(el('span', 'code-val', '"' + s + '"'));
      });
    }

    // Foto removida no painel: a coluna dela some e o texto ocupa o lugar.
    const photoBox = document.querySelector('.about-photo-container');
    if (photoBox && typeof c.about_photo_url === 'string') {
      photoBox.parentElement.classList.toggle('no-photo', c.about_photo_url === '');
    }

    // Foto do Sobre (se vier uma URL externa, tira o srcset otimizado do
    // HTML para o navegador não continuar usando a foto antiga)
    const photo = document.querySelector('img.about-photo');
    if (photo && c.about_photo_url && isImg(c.about_photo_url)) {
      if (!applyOptimizedImage(photo, c.about_photo_url)) {
        photo.removeAttribute('srcset');
        photo.removeAttribute('sizes');
        photo.src = c.about_photo_url;
      }
    }

    // Textos do botão "Ler mais / Ler menos" (script.js alterna entre os dois)
    const more = document.getElementById('aboutMore');
    if (more) {
      // Sem o segundo parágrafo, não há o que "ler mais"
      if (typeof c.about_p2 === 'string') more.classList.toggle('content-empty', c.about_p2 === '');
      if (c.about_more) more.dataset.more = c.about_more;
      if (c.about_less) more.dataset.less = c.about_less;
      if (more.getAttribute('aria-expanded') === 'true' && c.about_less) {
        const lbl = more.querySelector('span');
        if (lbl) lbl.textContent = c.about_less;
      }
    }

    // Frases animadas do hero: "texto |destaque|fim"
    if (c.hero_phrases) {
      const list = c.hero_phrases.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const m = l.match(/^(.*?)\|(.+?)\|(.*)$/);
        return m ? { text: m[1], highlight: m[2], end: m[3] } : { text: l, highlight: '', end: '' };
      });
      if (list.length) window.__heroPhrases = list;
    }

    // WhatsApp (número e mensagem)
    // O botão flutuante tem uma mensagem própria
    if (typeof c.whatsapp_float_message === 'string') {
      document.querySelectorAll('.whatsapp-float').forEach((a) => (a.dataset.waMsg = c.whatsapp_float_message));
    }
    const num = (c.whatsapp_number || '').replace(/\D/g, '');
    if (num) {
      document.querySelectorAll('a[data-wa]').forEach((a) => {
        const msg = a.dataset.waMsg || c.whatsapp_message || '';
        a.href = 'https://wa.me/' + num + (msg ? '?text=' + encodeURIComponent(msg) : '');
      });
    }
    if (isHttps(c.linkedin_url)) document.querySelectorAll('a[data-link="linkedin"]').forEach((a) => (a.href = c.linkedin_url));
    if (isHttps(c.github_url)) document.querySelectorAll('a[data-link="github"]').forEach((a) => (a.href = c.github_url));

    // E-mail (montado no navegador, não fica em texto puro no HTML)
    const emailLink = document.getElementById('emailLink');
    if (emailLink && /^[^@\s]+@[^@\s]+$/.test(c.contact_email || '')) {
      const [u, d] = c.contact_email.split('@');
      emailLink.dataset.u = u;
      emailLink.dataset.d = d;
    }
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function renderProjects(list) {
    // Vitrine: cada projeto vira uma "tela" (site real dentro do dispositivo) + um bloco de texto.
    // O script.js liga a rolagem, as bolinhas e o carregamento dos sites depois que isto roda.
    const screen = document.getElementById('scScreen');
    const copy = document.getElementById('scCopy');
    if (!screen || !copy) return;
    const valid = list.filter((p) => isHttps(p.url));
    if (!valid.length) return; // nada válido: mantém o HTML estático
    screen.querySelectorAll('.sc-shot').forEach((n) => n.remove());
    copy.replaceChildren();

    valid.forEach((p) => {
      const shot = el('div', 'sc-shot');
      shot.dataset.url = p.url;
      if (isImg(p.image_url) && p.image_url) {
        const img = el('img', 'sc-poster');
        if (!applyOptimizedImage(img, p.image_url)) img.src = p.image_url;
        img.alt = 'Preview ' + p.title;
        img.loading = 'lazy';
        img.decoding = 'async';
        shot.appendChild(img);
      }
      const frame = el('iframe', 'sc-frame');
      frame.title = 'Prévia do site ' + p.title;
      frame.tabIndex = -1;
      frame.loading = 'lazy';
      frame.dataset.src = p.url;
      shot.appendChild(frame);
      screen.appendChild(shot);

      const text = el('article', 'sc-text');
      text.appendChild(el('h3', 'project-title', p.title));
      text.appendChild(el('p', 'project-desc', p.description));
      const a = el('a', 'project-link', 'Acessar projeto ');
      a.href = p.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', 'Acessar projeto ' + p.title);
      a.appendChild(el('i', 'fas fa-arrow-right'));
      text.appendChild(a);
      copy.appendChild(text);
    });

    // o link que cobre a tela precisa ficar por cima dos sites
    const open = document.getElementById('scOpen');
    if (open) screen.appendChild(open);
  }

  // A faixa que rola usa as mesmas tecnologias do Sobre. O conteúdo vai duplicado para o
  // loop ficar contínuo, e uma lista curta é repetida para não sobrar buraco na tela.
  function renderMarquee(names) {
    const track = document.querySelector('.marquee-track');
    if (!track || !names.length) return;
    let half = names;
    while (half.length < 8) half = half.concat(names);
    track.replaceChildren();
    [0, 1].forEach(() => half.forEach((t) => track.appendChild(el('span', 'marquee-item', t))));
  }

  function renderSkills(list) {
    renderMarquee(list.map((s) => s.name));
    const box = document.getElementById('skillsContainer');
    if (!box) return;
    box.replaceChildren();
    list.forEach((s) => box.appendChild(el('span', 'skill-badge stagger-item', s.name)));
  }

  // script.js espera esta promessa antes de ligar animações/eventos
  window.contentReady = Promise.race([
    load().catch(() => {}),
    new Promise((r) => setTimeout(r, TIMEOUT_MS)),
  ]);

  // ── Modo prévia ───────────────────────────────────
  // Só ativo quando o site roda dentro de um iframe do painel.
  // Aceita apenas mensagens do painel e só aplica texto (textContent), sem salvar nada.
  if (window.parent !== window) {
    document.documentElement.classList.add('in-preview'); // prévia do painel: mostra todos os textos
    const PAINEL = [window.location.origin, 'https://painel.matheuscode.dev.br'];
    const FOCUS_FALLBACK = {
      hero_phrases: '#home',
      marquee_items: '.marquee',
      terminal_skills: '#terminalSkills',
      whatsapp_float_message: '.whatsapp-float',
      about_more: '#aboutMore',
      nav_home: '#header',
      about_less: '#aboutMore',
      about_photo_url: '#photoReveal',
      whatsapp_number: '#contact',
      whatsapp_message: '#contact',
      linkedin_url: '#contact',
      github_url: '#contact',
      contact_email: '#contact',
    };

    const style = document.createElement('style');
    style.textContent = '.preview-flash{outline:2px solid #4f7cff!important;outline-offset:6px;border-radius:6px;transition:outline-color .4s}';
    document.head.appendChild(style);

    window.addEventListener('message', (e) => {
      if (!PAINEL.includes(e.origin) || e.source !== window.parent || !e.data) return;

      if (e.data.type === 'preview-content' && e.data.content && typeof e.data.content === 'object') {
        const c = {};
        Object.entries(e.data.content).forEach(([k, v]) => { if (typeof v === 'string') c[k] = v; });
        applyContent(c);
      }

      if (e.data.type === 'preview-focus' && typeof e.data.key === 'string') {
        const key = e.data.key;
        const target =
          document.querySelector('[data-content="' + key.replace(/["\\]/g, '') + '"]') ||
          (FOCUS_FALLBACK[key] && document.querySelector(FOCUS_FALLBACK[key]));
        if (!target) return;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        document.querySelectorAll('.preview-flash').forEach((n) => n.classList.remove('preview-flash'));
        target.classList.add('preview-flash');
        setTimeout(() => target.classList.remove('preview-flash'), 1600);
      }
    });

    window.contentReady.then(() => {
      // Só chega no endereço que for mesmo o de quem abriu a moldura.
      PAINEL.forEach((origem) => window.parent.postMessage({ type: 'preview-ready' }, origem));
    });
  }
})();
