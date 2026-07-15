// Versão corrigida do script.js com fallback seguro se localStorage falhar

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

document.addEventListener("DOMContentLoaded", () => {
  aplicarTemaDinamico();

  const STORAGE_KEY = "ultima-caixinha";
  const caixas = document.querySelectorAll(".box");
  const timers = document.querySelectorAll(".timer");
  const agora = new Date();

  // Fallback se localStorage falhar
  const salvo = safeGet(STORAGE_KEY) || {
    index: 0,
    timestamp: agora.toISOString(),
    aberta: false,
  };

  let ultimaIndex = salvo.index;
  let ultimaHora = salvo.timestamp ? new Date(salvo.timestamp) : agora;
  let jaAberta = salvo.aberta;
  let podeAbrir = true;

  // Proteção contra index inválido
  if (ultimaIndex < 0 || ultimaIndex >= caixas.length) {
    ultimaIndex = 0;
  }

  const fim = new Date(ultimaHora.getTime() + 24 * 60 * 60 * 1000);

  if (agora < fim) {
    // Dentro das 24h
    podeAbrir = !jaAberta;
    iniciarContador(fim, timers[ultimaIndex]);

    if (jaAberta) {
      abrirCaixinha(
        caixas[ultimaIndex],
        caixas[ultimaIndex].getAttribute("data-surpresa"),
        true
      );
    }
  } else {
    // Nova caixinha disponível
    ultimaIndex = (ultimaIndex + 1) % caixas.length;
    safeSet(STORAGE_KEY, {
      index: ultimaIndex,
      timestamp: agora.toISOString(),
      aberta: false,
    });
  }

  // Mostra apenas a caixa do dia, e nunca deixa tudo sumir
  caixas.forEach((caixa, i) => {
    caixa.style.display = i === ultimaIndex ? "flex" : "none";
  });

  caixas[ultimaIndex].addEventListener("click", () => {
    if (!podeAbrir) return;

    const mensagem = caixas[ultimaIndex].getAttribute("data-surpresa");
    abrirCaixinha(caixas[ultimaIndex], mensagem, false);
    animarCoracoes();

    const novaHora = new Date();
    const novoFim = new Date(novaHora.getTime() + 24 * 60 * 60 * 1000);

    safeSet(STORAGE_KEY, {
      index: ultimaIndex,
      timestamp: novaHora.toISOString(),
      aberta: true,
    });

    iniciarContador(novoFim, timers[ultimaIndex]);
    podeAbrir = false;
  });
});

function abrirCaixinha(caixa, mensagem, bloqueada) {
  caixa.innerHTML = `<div class="box-conteudo"><span class="mensagem"></span></div>`;
  caixa.classList.add("aberta");

  const container = caixa.closest(".container");
  const timerEl = container?.querySelector(".timer");
  if (timerEl) timerEl.style.display = "block";

  if (!bloqueada) {
    digitarTexto(caixa.querySelector(".mensagem"), mensagem, 0);
  } else {
    caixa.querySelector(".mensagem").innerText = mensagem;
  }
}

function iniciarContador(fim, timerEl) {
  if (!timerEl) return;

  timerEl.style.display = "block";

  function atualizar() {
    const agora = new Date();
    const diff = fim - agora;

    if (diff <= 0) {
      timerEl.textContent = "🎉 Uma nova caixinha está disponível!";
      return;
    }

    const h = Math.floor(diff / 1000 / 60 / 60);
    const m = Math.floor((diff / 1000 / 60) % 60);
    const s = Math.floor((diff / 1000) % 60);

    timerEl.textContent = `⏳ Nova caixinha em: ${h
      .toString()
      .padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s
      .toString()
      .padStart(2, "0")}`;
  }

  atualizar();
  setInterval(atualizar, 1000);
}

function digitarTexto(element, text, index) {
  if (index < text.length) {
    element.innerHTML += text.charAt(index);
    setTimeout(() => digitarTexto(element, text, index + 1), 40);
  }
}

function animarCoracoes() {
  const container = document.getElementById("coracoes");
  for (let i = 0; i < 10; i++) {
    const coracao = document.createElement("div");
    coracao.className = "coracao";
    coracao.innerText = "💖";
    coracao.style.left = Math.random() * 100 + "vw";
    container.appendChild(coracao);
    setTimeout(() => container.removeChild(coracao), 3000);
  }
}

function aplicarTemaDinamico() {
  const hora = new Date().getHours();
  const isNoite = hora >= 18 || hora <= 5;
  const root = document.documentElement;

  const ceu = document.createElement("div");
  if (isNoite) {
    ceu.id = "ceu-noite";
    root.style.setProperty("--box-day", "#2c2c54");
    root.style.setProperty("--text", "#f8c8dc");
  } else {
    ceu.id = "ceu-dia";
    root.style.setProperty("--box-day", "#ffe0d6");
    root.style.setProperty("--text", "#a34d6d");
  }

  document.body.appendChild(ceu);
}
