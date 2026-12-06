// ================== CONFIGURAÇÕES (edite aqui) ==================
const CONFIG = {
  // Data em que vocês começaram (AAAA-MM-DD). Deixe "" para esconder o contador.
  dataInicio: "",

  // Fotos da galeria: coloque os arquivos na pasta "fotos/".
  // Fotos que não existirem são ignoradas automaticamente.
  fotos: [
    { src: "fotos/foto1.jpg", legenda: "Nosso começo 💕" },
    { src: "fotos/foto2.jpg", legenda: "Um dia especial" },
    { src: "fotos/foto3.jpg", legenda: "Sorrindo juntos" },
    { src: "fotos/foto4.jpg", legenda: "Meu lugar favorito é ao seu lado" },
  ],

  volumeMusica: 0.4, // 0 a 1
  coracoesDeFundo: true,
};

// ================== STORAGE SEGURO ==================
function safeGet(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (e) {
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("localStorage bloqueado — modo fallback ativado");
  }
}

// ================== INÍCIO ==================
document.addEventListener("DOMContentLoaded", () => {
  aplicarTemaDinamico();
  iniciarMusica();
  iniciarGaleria();
  mostrarDiasJuntos();
  if (CONFIG.coracoesDeFundo) iniciarCoracoesDeFundo();

  const STORAGE_KEY = "ultima-caixinha";
  const HISTORICO_KEY = "historico-caixinhas";
  const caixas = document.querySelectorAll(".box");
  const timers = document.querySelectorAll(".timer");
  const agora = new Date();

  const salvo = safeGet(STORAGE_KEY) || {
    index: 0,
    timestamp: agora.toISOString(),
    aberta: false,
  };

  let ultimaIndex = Number.isInteger(salvo.index) ? salvo.index : 0;
  if (ultimaIndex < 0 || ultimaIndex >= caixas.length) ultimaIndex = 0;

  let ultimaHora = salvo.timestamp ? new Date(salvo.timestamp) : agora;
  let jaAberta = !!salvo.aberta;
  let podeAbrir = true;

  const fim = new Date(ultimaHora.getTime() + 24 * 60 * 60 * 1000);

  // Só avança para a próxima caixinha se a atual já foi aberta e passaram 24h.
  // Se ela ainda não foi aberta, continua esperando por você 💝
  if (jaAberta && agora >= fim) {
    ultimaIndex = (ultimaIndex + 1) % caixas.length;
    jaAberta = false;
    safeSet(STORAGE_KEY, {
      index: ultimaIndex,
      timestamp: agora.toISOString(),
      aberta: false,
    });
  }

  caixas.forEach((caixa, i) => {
    caixa.style.display = i === ultimaIndex ? "flex" : "none";
  });

  const caixaDoDia = caixas[ultimaIndex];

  if (jaAberta) {
    podeAbrir = false;
    abrirCaixinha(caixaDoDia, caixaDoDia.getAttribute("data-surpresa"), true);
    iniciarContador(fim, timers[ultimaIndex]);
  }

  // Histórico
  registrarNoHistorico(HISTORICO_KEY, ultimaIndex, jaAberta);
  renderHistorico(HISTORICO_KEY, caixas);

  caixaDoDia.addEventListener("click", () => {
    if (!podeAbrir) return;
    podeAbrir = false;

    const mensagem = caixaDoDia.getAttribute("data-surpresa");
    abrirCaixinha(caixaDoDia, mensagem, false);
    animarCoracoes();

    const novaHora = new Date();
    const novoFim = new Date(novaHora.getTime() + 24 * 60 * 60 * 1000);

    safeSet(STORAGE_KEY, {
      index: ultimaIndex,
      timestamp: novaHora.toISOString(),
      aberta: true,
    });

    registrarNoHistorico(HISTORICO_KEY, ultimaIndex, true);
    renderHistorico(HISTORICO_KEY, caixas);
    iniciarContador(novoFim, timers[ultimaIndex]);
  });
});

// ================== CAIXINHA ==================
function abrirCaixinha(caixa, mensagem, bloqueada) {
  caixa.innerHTML = `<div class="box-conteudo"><span class="mensagem"></span></div>`;
  caixa.classList.add("aberta");

  const container = caixa.closest(".container");
  const timerEl = container?.querySelector(".timer");
  if (timerEl) timerEl.style.display = "block";

  const alvo = caixa.querySelector(".mensagem");
  if (!bloqueada) {
    digitarTexto(alvo, mensagem, 0);
  } else {
    alvo.textContent = mensagem;
  }
}

function iniciarContador(fim, timerEl) {
  if (!timerEl) return;

  timerEl.style.display = "block";
  let intervalo;

  function atualizar() {
    const diff = fim - new Date();

    if (diff <= 0) {
      clearInterval(intervalo);
      timerEl.textContent = "🎉 Uma nova caixinha está disponível! Toque aqui";
      timerEl.classList.add("pronto");
      timerEl.onclick = () => location.reload();
      return;
    }

    const h = Math.floor(diff / 1000 / 60 / 60);
    const m = Math.floor((diff / 1000 / 60) % 60);
    const s = Math.floor((diff / 1000) % 60);
    const dois = (n) => n.toString().padStart(2, "0");

    timerEl.textContent = `⏳ Nova caixinha em: ${dois(h)}:${dois(m)}:${dois(s)}`;
  }

  atualizar();
  intervalo = setInterval(atualizar, 1000);
}

function digitarTexto(element, text, index) {
  if (index < text.length) {
    element.textContent += text.charAt(index);
    setTimeout(() => digitarTexto(element, text, index + 1), 40);
  }
}

function animarCoracoes() {
  const container = document.getElementById("coracoes");
  for (let i = 0; i < 10; i++) {
    const coracao = document.createElement("div");
    coracao.className = "coracao";
    coracao.textContent = "💖";
    coracao.style.left = Math.random() * 100 + "vw";
    coracao.style.top = 60 + Math.random() * 30 + "vh";
    container.appendChild(coracao);
    setTimeout(() => coracao.remove(), 3000);
  }
}

// ================== HISTÓRICO ==================
function registrarNoHistorico(key, index, aberta) {
  if (!aberta) return;
  const lista = safeGet(key) || [];
  if (!lista.includes(index)) {
    lista.push(index);
    safeSet(key, lista);
  }
}

function renderHistorico(key, caixas) {
  const secao = document.getElementById("historico");
  const lista = document.getElementById("historico-lista");
  const abertas = safeGet(key) || [];
  if (!secao || !lista || abertas.length === 0) return;

  lista.innerHTML = "";
  [...abertas].reverse().forEach((i) => {
    const caixa = caixas[i];
    if (!caixa) return;
    const item = document.createElement("div");
    item.className = "historico-item";

    const titulo = document.createElement("small");
    titulo.textContent = `Mensagem ${i + 1}`;
    const texto = document.createElement("span");
    texto.textContent = caixa.getAttribute("data-surpresa");

    item.append(titulo, texto);
    lista.appendChild(item);
  });
  secao.hidden = false;
}

// ================== DIAS JUNTOS ==================
function mostrarDiasJuntos() {
  const el = document.getElementById("dias-juntos");
  if (!el || !CONFIG.dataInicio) return;
  const inicio = new Date(CONFIG.dataInicio + "T00:00:00");
  if (isNaN(inicio)) return;
  const dias = Math.floor((new Date() - inicio) / 86400000);
  if (dias < 0) return;
  el.textContent = `💞 Juntos há ${dias} ${dias === 1 ? "dia" : "dias"}`;
  el.hidden = false;
}

// ================== MÚSICA ==================
function iniciarMusica() {
  const audio = document.getElementById("musica");
  const btn = document.getElementById("btn-musica");
  if (!audio || !btn) return;

  const slider = document.getElementById("volume");
  const volumeSalvo = safeGet("volume-musica");
  audio.volume = typeof volumeSalvo === "number" ? volumeSalvo : CONFIG.volumeMusica;
  if (slider) {
    slider.value = audio.volume;
    slider.addEventListener("input", () => {
      audio.volume = Number(slider.value);
      safeSet("volume-musica", audio.volume);
      atualizarBotao();
    });
  }
  let pausadoPeloUsuario = false;

  function atualizarBotao() {
    btn.classList.toggle("tocando", !audio.paused);
    btn.textContent = audio.paused || audio.volume === 0 ? "🔇" : "🔊";
    btn.setAttribute("aria-label", audio.paused ? "Tocar música" : "Pausar música");
  }

  // Controles visíveis por padrão; somem só se o musica.mp3 não existir
  const mostrarControles = (v) => {
    btn.hidden = !v;
    if (slider) slider.hidden = !v;
  };
  audio.querySelector("source").addEventListener("error", () => mostrarControles(false));
  audio.addEventListener("error", () => mostrarControles(false));
  audio.load();
  atualizarBotao();

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (audio.paused) {
      pausadoPeloUsuario = false;
      audio.play().catch(() => {});
    } else {
      pausadoPeloUsuario = true;
      audio.pause();
    }
    atualizarBotao();
  });

  // Navegadores bloqueiam autoplay: começa no primeiro toque na página
  const iniciarNoPrimeiroToque = () => {
    if (!pausadoPeloUsuario && audio.paused) {
      audio.play().then(atualizarBotao).catch(() => {});
    }
  };
  document.addEventListener("click", iniciarNoPrimeiroToque, { once: true });
  document.addEventListener("touchstart", iniciarNoPrimeiroToque, { once: true });
}

// ================== GALERIA ==================
function iniciarGaleria() {
  const secao = document.getElementById("galeria");
  const grid = document.getElementById("galeria-grid");
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbLegenda = document.getElementById("lb-legenda");
  if (!secao || !grid || !lb) return;

  const carregadas = [];
  let atual = 0;

  CONFIG.fotos.forEach((foto) => {
    const img = new Image();
    img.alt = foto.legenda || "Foto";
    img.loading = "lazy";
    img.onload = () => {
      carregadas.push(foto);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "Ver foto: " + (foto.legenda || ""));
      const idx = carregadas.length - 1;
      btn.addEventListener("click", () => abrir(idx));
      btn.appendChild(img);
      grid.appendChild(btn);
      secao.hidden = false;
    };
    img.src = foto.src; // se não existir, simplesmente não aparece
  });

  function mostrar(i) {
    atual = (i + carregadas.length) % carregadas.length;
    lbImg.src = carregadas[atual].src;
    lbImg.alt = carregadas[atual].legenda || "";
    lbLegenda.textContent = carregadas[atual].legenda || "";
  }
  function abrir(i) {
    mostrar(i);
    lb.hidden = false;
  }
  function fechar() {
    lb.hidden = true;
  }

  lb.querySelector(".lb-fechar").addEventListener("click", fechar);
  lb.querySelector(".lb-ant").addEventListener("click", () => mostrar(atual - 1));
  lb.querySelector(".lb-prox").addEventListener("click", () => mostrar(atual + 1));
  lb.addEventListener("click", (e) => {
    if (e.target === lb) fechar();
  });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") fechar();
    if (e.key === "ArrowLeft") mostrar(atual - 1);
    if (e.key === "ArrowRight") mostrar(atual + 1);
  });
}

// ================== CORAÇÕES CAINDO AO FUNDO ==================
function iniciarCoracoesDeFundo() {
  const container = document.getElementById("coracoes-fundo");
  if (!container) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const emojis = ["💖", "💕", "💗", "🌸", "💝"];

  function criar() {
    if (document.hidden) return;
    const c = document.createElement("span");
    c.className = "coracao-fundo";
    c.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    const duracao = 7 + Math.random() * 7;
    c.style.left = Math.random() * 100 + "vw";
    c.style.fontSize = 14 + Math.random() * 20 + "px";
    c.style.animationDuration = duracao + "s";
    container.appendChild(c);
    setTimeout(() => c.remove(), duracao * 1000);
  }

  setInterval(criar, 700);
}

// ================== TEMA DIA / NOITE ==================
function aplicarTemaDinamico() {
  const hora = new Date().getHours();
  const isNoite = hora >= 18 || hora <= 5;
  const root = document.documentElement;
  const ceu = document.createElement("div");

  if (isNoite) {
    ceu.id = "ceu-noite";
    root.style.setProperty("--box-day", "#2c2c54");
    root.style.setProperty("--text", "#f8c8dc");

    const lua = document.createElement("div");
    lua.className = "lua";
    ceu.appendChild(lua);

    for (let i = 0; i < 70; i++) {
      const e = document.createElement("div");
      const tam = 1 + Math.random() * 2.5;
      e.className = "estrela";
      e.style.width = e.style.height = tam + "px";
      e.style.top = Math.random() * 100 + "%";
      e.style.left = Math.random() * 100 + "%";
      e.style.animationDelay = Math.random() * 3 + "s";
      ceu.appendChild(e);
    }
  } else {
    ceu.id = "ceu-dia";
    root.style.setProperty("--box-day", "#ffe0d6");
    root.style.setProperty("--text", "#a34d6d");

    const sol = document.createElement("div");
    sol.className = "sol";
    ceu.appendChild(sol);

    for (let i = 1; i <= 5; i++) {
      const n = document.createElement("div");
      n.className = `nuvem nuvem${i <= 2 ? i : i}`;
      ceu.appendChild(n);
    }
  }

  document.body.appendChild(ceu);
}