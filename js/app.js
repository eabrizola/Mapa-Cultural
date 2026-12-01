(function () {
  "use strict";

  const CONFIG = window.CONFIG || {};
  const AREAS = window.AREAS || {};
  const CIDADES = window.CIDADES || {};
  const CENTRO_REGIAO = [-24.75, -50.0];

  let ARTISTAS = [];
  const estado = { busca: "", areas: new Set(), cidade: "", ativo: null };
  const marcadores = new Map();
  const $ = sel => document.querySelector(sel);

  // ---------- utilidades ----------
  const semAcento = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const corArea = id => (AREAS[id] || AREAS.outras || {}).cor || "#777";
  const corDe = a => corArea(a.areas[0]);
  const nomeExibido = a => a.nomeArtistico || a.nome;
  const nomeArea = id => (AREAS[id] || {}).nome || id;
  const iniciais = a => nomeExibido(a).replace(/^(Cia\.?|Grupo|Banda|Coletivo)\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();
  const slug = s => semAcento(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "artista";
  const lugarDe = a => [a.localidade || a.bairro, a.cidade].filter(Boolean).join(", ");

  // cidades e seus bairros/localidades, com nomes normalizados para comparar sem acento
  const cidadePorNome = {};
  Object.entries(CIDADES).forEach(([nome, c]) => {
    c.nome = nome;
    c.locaisN = {};
    Object.entries(c.locais || {}).forEach(([l, coord]) => { c.locaisN[semAcento(l)] = coord; });
    cidadePorNome[semAcento(nome)] = c;
  });

  // descobre a cidade: a informada; senão, a primeira que tiver aquele bairro
  function acharCidade(cidade, ...lugares) {
    if (cidade) return cidadePorNome[semAcento(cidade)] ? cidadePorNome[semAcento(cidade)].nome : cidade;
    for (const l of lugares) {
      const c = Object.values(CIDADES).find(c => l && c.locaisN[semAcento(l)]);
      if (c) return c.nome;
    }
    return "";
  }

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967295;
  }

  // ---------- leitura da planilha (CSV) ----------
  function lerCsv(texto) {
    const linhas = []; let linha = [], campo = "", aspas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (aspas) {
        if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
        else if (c === '"') aspas = false;
        else campo += c;
      } else if (c === '"') aspas = true;
      else if (c === ",") { linha.push(campo); campo = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && texto[i + 1] === "\n") i++;
        linha.push(campo); linhas.push(linha); linha = []; campo = "";
      } else campo += c;
    }
    if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
    const cab = (linhas.shift() || []).map(h => semAcento(h).replace(/\s+/g, "_"));
    return linhas
      .filter(l => l.some(v => v.trim()))
      .map(l => Object.fromEntries(cab.map((h, i) => [h, (l[i] || "").trim()])));
  }

  const areaPorNome = {};
  Object.entries(AREAS).forEach(([id, a]) => { areaPorNome[semAcento(a.nome)] = id; });

  function linhaParaArtista(r) {
    if (!r.nome || r.nome.startsWith("#")) return null;
    const areas = [...new Set(String(r.areas || "").split(/,\s*/).filter(Boolean).map(n => areaPorNome[semAcento(n)] || "outras"))];
    const num = v => { const n = parseFloat(String(v || "").replace(",", ".")); return isFinite(n) ? n : undefined; };
    let insta = String(r.instagram || "").trim().replace(/^@/, "");
    const m = insta.match(/instagram\.com\/([^/?#]+)/i);
    if (m) insta = m[1];
    let site = String(r.site || "").trim();
    if (site && !/^https?:\/\//i.test(site)) site = "https://" + site;
    const rural = /rural|outra/i.test(r.bairro || "");
    return {
      nome: r.nome,
      nomeArtistico: r.nome_artistico,
      areas: areas.length ? areas : ["outras"],
      linguagens: String(r.linguagens || "").split(/[,;]\s*/).map(s => s.trim()).filter(Boolean),
      bairro: rural && r.localidade ? "" : r.bairro,
      localidade: r.localidade,
      cidade: acharCidade(r.cidade, r.localidade, r.bairro),
      desde: r.desde,
      bio: r.bio,
      foto: r.foto,
      lat: num(r.lat), lng: num(r.lng),
      contato: { whatsapp: r.whatsapp, instagram: insta, email: r.email, site }
    };
  }

  // Junta as duas fontes de artistas:
  //  1. planilha do Excel (gerada pelo "ATUALIZAR SITE.bat" em data/artistas.js)
  //  2. cadastros aprovados do Google Forms (aba "Publicado", link em js/config.js)
  // Os exemplos fictícios só aparecem se não houver nenhuma das duas.
  async function carregar() {
    // ?v=hora: o navegador não usa cópia antiga (o GitHub Pages manda guardar por 10 min)
    await new Promise(ok => {
      const s = document.createElement("script");
      s.src = "data/artistas.js?v=" + Date.now();
      s.onload = s.onerror = ok;
      document.head.appendChild(s);
    });
    const locais = (window.ARTISTAS_LOCAL || []).map(linhaParaArtista).filter(Boolean);

    const temFormulario = !!String(CONFIG.planilhaCsv || "").trim();
    let doFormulario = [], erroFormulario = false;
    if (temFormulario) {
      try {
        const url = CONFIG.planilhaCsv + (CONFIG.planilhaCsv.includes("?") ? "&" : "?") + "t=" + Date.now();
        const resp = await fetch(url);
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        doFormulario = lerCsv(await resp.text()).map(linhaParaArtista).filter(Boolean);
      } catch (e) {
        console.error("Planilha do formulário:", e);
        erroFormulario = true;
      }
    }

    // mesma pessoa nas duas planilhas: vale a do Excel
    const jaTem = new Set(locais.map(a => semAcento(a.nome)));
    const lista = locais.concat(doFormulario.filter(a => !jaTem.has(semAcento(a.nome))));

    if (!lista.length && !temFormulario && !erroFormulario) {
      return { fonte: "exemplos", lista: (window.EXEMPLOS || []).map(a => ({ areas: [], linguagens: [], contato: {}, ...a })) };
    }
    return { fonte: "real", lista, erroFormulario };
  }

  // Aviso do topo: só aparece em modo demonstração (sem planilha) ou se a planilha falhar.
  function mostrarAviso(tipo) {
    const el = $("#aviso");
    el.className = "aviso" + (tipo === "erro" ? " aviso--erro" : "");
    el.innerHTML = tipo === "erro"
      ? "<strong>Alguns cadastros não puderam ser carregados agora.</strong> Verifique sua conexão e recarregue a página em alguns minutos."
      : "<strong>Demonstração:</strong> os artistas mostrados são fictícios, apenas para exemplificar o mapa. " +
        "<span class=\"aviso__admin\">Responsável pelo site: informe o link da planilha em <code>js/config.js</code>.</span>";
    el.hidden = false;
  }

  // ---------- posição no mapa ----------
  // Posição: coordenada exata > bairro/localidade da cidade > centro da cidade > centro da região.
  // Sempre com um pequeno deslocamento, para pontos do mesmo lugar não ficarem empilhados
  // e para nunca marcar o endereço exato de ninguém.
  function posicionar(a) {
    if (typeof a.lat === "number" && typeof a.lng === "number") return [a.lat, a.lng];
    const cid = cidadePorNome[semAcento(a.cidade)];
    let base = cid && (cid.locaisN[semAcento(a.localidade)] || cid.locaisN[semAcento(a.bairro)]);
    let raio = [150, 400];
    if (!base && cid) { base = cid.centro; raio = [200, 800]; }
    if (!base) { base = CENTRO_REGIAO; raio = [500, 3000]; }
    const ang = hash(a.id) * 2 * Math.PI, dist = raio[0] + hash(a.id + "r") * (raio[1] - raio[0]);
    return [base[0] + (dist * Math.cos(ang)) / 111000, base[1] + (dist * Math.sin(ang)) / (111000 * Math.cos(base[0] * Math.PI / 180))];
  }

  // ---------- mapa ----------
  // começa mostrando a região inteira (todas as cidades)
  const mapa = L.map("mapa").setView(CENTRO_REGIAO, 9);
  const centrosCidades = Object.values(CIDADES).map(c => c.centro).filter(Boolean);
  if (centrosCidades.length > 1) mapa.fitBounds(L.latLngBounds(centrosCidades).pad(0.1));

  // Mapas de fundo gratuitos, sem chave de API, em ordem de preferência.
  // NÃO usar: CARTO (basemaps.cartocdn.com, inclusive light_all e voyager) — passou a exigir chave
  // e devolve a imagem "API KEY REQUIRED"; tile.openstreetmap.org — bloqueia (403) navegadores sem
  // Referer, o que acontece ao abrir o index.html direto do computador.
  const OSM = '<a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>';
  const CAMADAS = [
    { nome: "Esri World Street Map",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      opcoes: { maxZoom: 19, attribution: 'Mapa &copy; <a href="https://www.esri.com/">Esri</a> — fontes: Esri, HERE, Garmin, USGS, ' + OSM } },
    { nome: "OSM Humanitário",
      url: "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
      opcoes: { maxZoom: 19, subdomains: "abc", attribution: "&copy; " + OSM + ', estilo <a href="https://www.hotosm.org/">HOT</a>, servidor <a href="https://openstreetmap.fr/">OSM França</a>' } },
    { nome: "OpenTopoMap",
      url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
      opcoes: { maxZoom: 17, subdomains: "abc", attribution: "&copy; " + OSM + ', <a href="http://viewfinderpanoramas.org">SRTM</a> | estilo <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)' } }
  ];

  // Imagens de bloqueio ("API KEY REQUIRED", "Access blocked") costumam chegar como imagem
  // válida, às vezes com status 200, então o evento de erro não dispara. Por isso o conteúdo é
  // conferido: mapa de verdade é colorido; imagem de aviso é quase toda cinza/branca.
  const telaTeste = document.createElement("canvas");
  telaTeste.width = telaTeste.height = 32;
  function pareceMapa(img) {
    try {
      const ctx = telaTeste.getContext("2d", { willReadFrequently: true });
      ctx.clearRect(0, 0, 32, 32);
      ctx.drawImage(img, 0, 0, 32, 32);
      const d = ctx.getImageData(0, 0, 32, 32).data;
      let coloridos = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 20) coloridos++;
      }
      return coloridos / 1024 > 0.05;
    } catch (e) {
      return true; // não deu para ler os pixels: não descarta a camada por isso
    }
  }

  // Testa um ladrilho da região (zoom 13) do mesmo jeito que o mapa vai carregar (<img> com CORS).
  const TESTE = { z: 13, x: 2958, y: 4613 };
  function camadaFunciona(c) {
    const url = c.url.replace("{s}", "a").replace("{z}", TESTE.z).replace("{x}", TESTE.x).replace("{y}", TESTE.y);
    return new Promise(ok => {
      const img = new Image();
      const t = setTimeout(() => ok(false), 6000);
      img.crossOrigin = "anonymous";
      img.onload = () => { clearTimeout(t); ok(img.naturalWidth >= 64 && pareceMapa(img)); };
      img.onerror = () => { clearTimeout(t); ok(false); };
      img.src = url;
    });
  }

  let camadaAtual = null, indiceCamada = -1, trocando = false;

  function aplicarCamada(c) {
    if (camadaAtual) mapa.removeLayer(camadaAtual);
    let erros = 0, conferidos = 0, bloqueados = 0;
    const camada = L.tileLayer(c.url, { ...c.opcoes, crossOrigin: "anonymous" });
    camada
      // ladrilho que falhou (403, rede etc.): após 3 falhas, troca para o próximo servidor
      .on("tileerror", () => { if (camada === camadaAtual && ++erros >= 3) usarProximaCamada(); })
      // confere os primeiros ladrilhos: se todos parecerem imagem de bloqueio, troca de servidor
      .on("tileload", e => {
        if (camada !== camadaAtual || conferidos >= 4) return;
        conferidos++;
        if (!pareceMapa(e.tile)) bloqueados++;
        if (conferidos === 4 && bloqueados === 4) usarProximaCamada();
      });
    camadaAtual = camada.addTo(mapa);
  }

  async function usarProximaCamada() {
    if (trocando) return;
    trocando = true;
    while (++indiceCamada < CAMADAS.length) {
      const c = CAMADAS[indiceCamada];
      if (await camadaFunciona(c)) {
        aplicarCamada(c);
        $("#mapa-aviso").hidden = true;
        trocando = false;
        return;
      }
      console.warn("Mapa de fundo indisponível:", c.nome);
    }
    // nenhum servidor respondeu (ex.: sem internet): remove o fundo quebrado e avisa;
    // os marcadores dos artistas continuam no mapa
    if (camadaAtual) { mapa.removeLayer(camadaAtual); camadaAtual = null; }
    $("#mapa-aviso").hidden = false;
    trocando = false;
  }
  usarProximaCamada();

  mapa.on("popupopen", e => {
    const btn = e.popup.getElement().querySelector("[data-perfil]");
    if (btn) btn.addEventListener("click", () => abrirPerfil(btn.dataset.perfil));
  });

  function criarMarcadores() {
    ARTISTAS.forEach(a => {
      const m = L.circleMarker(posicionar(a), { radius: 9, color: "#fff", weight: 2, fillColor: corDe(a), fillOpacity: .95 });
      m.bindPopup(`<div class="pino-popup"><strong>${esc(nomeExibido(a))}</strong>${esc(a.areas.map(nomeArea).join(" · "))}<br><button data-perfil="${esc(a.id)}">Ver perfil</button></div>`);
      m.on("click", () => marcarAtivo(a.id));
      marcadores.set(a.id, m);
    });
  }

  // ---------- filtros ----------
  function montarFiltros() {
    const chips = $("#chips-areas");
    Object.entries(AREAS).forEach(([id, area]) => {
      if (!ARTISTAS.some(a => a.areas.includes(id))) return;
      const b = document.createElement("button");
      b.className = "chip"; b.type = "button";
      b.style.setProperty("--cor", area.cor);
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = `<i></i>${esc(area.nome)}`;
      b.addEventListener("click", () => {
        estado.areas.has(id) ? estado.areas.delete(id) : estado.areas.add(id);
        b.setAttribute("aria-pressed", estado.areas.has(id));
        atualizar();
      });
      chips.appendChild(b);
    });

    const porCidade = {};
    ARTISTAS.forEach(a => { if (a.cidade) porCidade[a.cidade] = (porCidade[a.cidade] || 0) + 1; });
    const sel = $("#filtro-cidade");
    Object.keys(porCidade).sort((x, y) => x.localeCompare(y, "pt-BR"))
      .forEach(c => sel.add(new Option(`${c} (${porCidade[c]})`, c)));
    sel.addEventListener("change", () => {
      estado.cidade = sel.value;
      atualizar();
      const vis = [...marcadores.values()].filter(m => mapa.hasLayer(m));
      if (vis.length > 1) mapa.fitBounds(L.featureGroup(vis).getBounds().pad(0.2), { maxZoom: 14 });
      else if (vis.length === 1) mapa.setView(vis[0].getLatLng(), 13);
    });

    let t;
    $("#busca").addEventListener("input", e => {
      clearTimeout(t);
      t = setTimeout(() => { estado.busca = semAcento(e.target.value); atualizar(); }, 120);
    });

    $("#legenda").innerHTML = Object.values(AREAS).map(a => `<span><i style="--cor:${a.cor}"></i>${esc(a.nome)}</span>`).join("");
  }

  function passaNoFiltro(a) {
    if (estado.areas.size && !a.areas.some(id => estado.areas.has(id))) return false;
    if (estado.cidade && a.cidade !== estado.cidade) return false;
    if (estado.busca) {
      const texto = semAcento([a.nome, a.nomeArtistico, a.bairro, a.localidade, a.cidade, a.bio, ...a.linguagens, ...a.areas.map(nomeArea)].join(" "));
      if (!estado.busca.split(/\s+/).every(p => texto.includes(p))) return false;
    }
    return true;
  }

  // ---------- lista ----------
  function avatar(a) {
    if (a.foto) return `<img class="avatar" src="${esc(a.foto)}" alt="" style="--cor:${corDe(a)}">`;
    return `<span class="avatar" style="--cor:${corDe(a)}" aria-hidden="true">${esc(iniciais(a))}</span>`;
  }
  const tagsAreas = a => a.areas.map(id => `<span class="tag" style="--cor:${corArea(id)}">${esc(nomeArea(id))}</span>`).join("");

  function atualizar() {
    const visiveis = ARTISTAS.filter(passaNoFiltro);
    const ids = new Set(visiveis.map(a => a.id));
    marcadores.forEach((m, id) => {
      if (ids.has(id)) { if (!mapa.hasLayer(m)) m.addTo(mapa); }
      else if (mapa.hasLayer(m)) mapa.removeLayer(m);
    });

    $("#resultado").textContent = visiveis.length === ARTISTAS.length
      ? `${ARTISTAS.length} ${ARTISTAS.length === 1 ? "artista ou grupo cadastrado" : "artistas e grupos cadastrados"}`
      : `${visiveis.length} de ${ARTISTAS.length} encontrados`;

    const lista = $("#lista");
    if (!ARTISTAS.length) {
      lista.innerHTML = `<li class="vazio">Ainda não há artistas no mapa.<br>${CONFIG.formulario ? `<a class="botao" href="${esc(CONFIG.formulario)}" target="_blank" rel="noopener">Seja o primeiro a se cadastrar</a>` : ""}</li>`;
      return;
    }
    if (!visiveis.length) {
      lista.innerHTML = `<li class="vazio">Nenhum artista encontrado com esses filtros.</li>`;
      return;
    }
    lista.innerHTML = visiveis.map(a => `
      <li class="card${estado.ativo === a.id ? " ativo" : ""}" tabindex="0" data-id="${esc(a.id)}">
        ${avatar(a)}
        <div>
          <h3>${esc(nomeExibido(a))}</h3>
          <p>${esc(a.linguagens.slice(0, 3).join(", "))}</p>
          <p>${esc(lugarDe(a))}</p>
          <div class="tags">${tagsAreas(a)}</div>
        </div>
      </li>`).join("");
  }

  $("#lista").addEventListener("click", e => {
    const card = e.target.closest(".card");
    if (card) selecionar(card.dataset.id);
  });
  $("#lista").addEventListener("keydown", e => {
    const card = e.target.closest(".card");
    if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); selecionar(card.dataset.id); }
  });

  function marcarAtivo(id) {
    estado.ativo = id;
    document.querySelectorAll(".card").forEach(c => c.classList.toggle("ativo", c.dataset.id === id));
  }

  function selecionar(id) {
    marcarAtivo(id);
    const m = marcadores.get(id);
    if (m) mapa.flyTo(m.getLatLng(), Math.max(mapa.getZoom(), 15), { duration: .6 });
    abrirPerfil(id);
  }

  // ---------- perfil ----------
  function abrirPerfil(id) {
    const a = ARTISTAS.find(x => x.id === id);
    if (!a) return;
    mapa.closePopup();
    const c = a.contato || {};
    const contatos = [];
    const num = String(c.whatsapp || "").replace(/\D/g, "");
    if (num.length >= 10) {
      const tel = num.startsWith("55") && num.length > 11 ? num : "55" + num;
      contatos.push(`<a class="contato contato--whats" href="https://wa.me/${tel}" target="_blank" rel="noopener">WhatsApp</a>`);
    }
    if (c.instagram) contatos.push(`<a class="contato" href="https://instagram.com/${encodeURIComponent(c.instagram)}" target="_blank" rel="noopener">@${esc(c.instagram)}</a>`);
    if (c.email) contatos.push(`<a class="contato" href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
    if (c.site) contatos.push(`<a class="contato" href="${esc(c.site)}" target="_blank" rel="noopener">Site / portfólio</a>`);

    $("#perfil-conteudo").innerHTML = `
      <div class="perfil__capa" style="--cor:${corDe(a)}"></div>
      <div class="perfil__corpo">
        ${avatar(a)}
        <h2 id="perfil-nome">${esc(nomeExibido(a))}</h2>
        ${a.nomeArtistico ? `<p class="perfil__sub">${esc(a.nome)}</p>` : ""}
        <div class="tags">${tagsAreas(a)}</div>
        ${a.bio ? `<p class="perfil__bio">${esc(a.bio)}</p>` : ""}
        <dl class="perfil__info">
          ${a.linguagens.length ? `<dt>Atuação</dt><dd>${esc(a.linguagens.join(", "))}</dd>` : ""}
          ${lugarDe(a) ? `<dt>Local</dt><dd>${esc(lugarDe(a))}</dd>` : ""}
          ${a.desde ? `<dt>Atua desde</dt><dd>${esc(a.desde)}</dd>` : ""}
        </dl>
        <h4>Contato</h4>
        <div class="contatos">${contatos.join("") || `<span class="perfil__sub">Contato não informado</span>`}</div>
      </div>`;
    $("#perfil").hidden = false;
    $("#perfil-fundo").hidden = false;
    $("#perfil-fechar").focus();
    history.replaceState(null, "", "#" + encodeURIComponent(a.id));
  }

  function fecharPerfil() {
    $("#perfil").hidden = true;
    $("#perfil-fundo").hidden = true;
    history.replaceState(null, "", location.pathname + location.search);
  }
  $("#perfil-fechar").addEventListener("click", fecharPerfil);
  $("#perfil-fundo").addEventListener("click", fecharPerfil);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#perfil").hidden) fecharPerfil(); });

  // ---------- números do topo ----------
  function numeros() {
    const areas = new Set(ARTISTAS.flatMap(a => a.areas));
    const cidades = new Set(ARTISTAS.map(a => a.cidade).filter(Boolean));
    $("#numeros").innerHTML = [
      [ARTISTAS.length, "artistas e grupos"],
      [areas.size, "áreas"],
      [cidades.size, cidades.size === 1 ? "cidade" : "cidades"]
    ].map(([n, t]) => `<div class="numero"><strong>${n}</strong><span>${t}</span></div>`).join("");
  }

  // ---------- início ----------
  if (CONFIG.formulario) {
    document.querySelectorAll("[data-cadastro]").forEach(el => { if (el.tagName === "A") el.href = CONFIG.formulario; el.hidden = false; });
    document.querySelectorAll("[data-cadastro-link]").forEach(el => { el.href = CONFIG.formulario; });
  }

  const contato = String(CONFIG.contato || "").trim();
  if (contato) {
    let link = contato;
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contato)) link = "mailto:" + contato;              // e-mail
    else if (/^@[\w.]+$/.test(contato)) link = "https://instagram.com/" + contato.slice(1);  // @instagram
    else if (!/^https?:\/\//i.test(contato)) link = "";
    $("#contato-remocao").innerHTML = "Para alterar ou remover seus dados, fale com o projeto: " +
      (link ? `<a href="${esc(link)}">${esc(contato)}</a>` : esc(contato));
  }

  $("#resultado").textContent = "Carregando artistas…";
  carregar()
    .then(({ fonte, lista, erroFormulario }) => {
      $("#aviso").hidden = true;
      if (fonte === "exemplos" && lista.length) mostrarAviso("demo");
      if (erroFormulario) mostrarAviso("erro");
      const usados = new Set();
      ARTISTAS = lista.map(a => {
        let id = slug(nomeExibido(a)), n = 2;
        while (usados.has(id)) id = slug(nomeExibido(a)) + "-" + n++;
        usados.add(id);
        return { ...a, id };
      }).sort((x, y) => nomeExibido(x).localeCompare(nomeExibido(y), "pt-BR"));

      criarMarcadores();
      montarFiltros();
      numeros();
      atualizar();

      const todos = [...marcadores.values()];
      if (todos.length > 1) mapa.fitBounds(L.featureGroup(todos).getBounds().pad(0.15), { maxZoom: 14 });

      // link direto para um perfil: endereço-do-site#id-do-artista
      const alvo = decodeURIComponent(location.hash.slice(1));
      if (alvo && ARTISTAS.some(a => a.id === alvo)) selecionar(alvo);
    })
    .catch(err => {
      console.error(err);
      mostrarAviso("erro");
      $("#resultado").textContent = "";
      $("#lista").innerHTML = `<li class="vazio">Não foi possível carregar os artistas agora. Tente novamente mais tarde.</li>`;
    });
})();
