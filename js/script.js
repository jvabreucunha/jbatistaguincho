/* J.Batista Guincho: menu, rastreio de contatos, janela de ligar,
   WhatsApp com localização e formulário de contato. */
(function () {
  var WA_NUMBER = "5547999832710";
  var PHONE_LABEL = "(47) 99983-2710";
  var PHONE_TEL = "+5547999832710";
  var WA_DEFAULT_TEXT = "Olá! Vim pelo site e preciso de um guincho.";
  var IS_DESKTOP = window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

  function waLink(text) {
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text);
  }

  function gaEvent(name, params) {
    if (typeof window.gtag !== "function") return;
    params = params || {};
    params.page_path = location.pathname;
    window.gtag("event", name, params);
  }

  // Menu
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });
  }

  var year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = year; });

  function adsConversion(method) {
    if (typeof window.jbAdsConversion === "function") window.jbAdsConversion(method);
  }

  // Rastreio de todos os links de telefone e WhatsApp.
  // generate_lead é o evento principal no GA4 (o único a marcar como evento-chave);
  // cta_click e click_to_call/click_whatsapp ficam para relatórios detalhados.
  function trackContact(link, isLead) {
    var method = (link.getAttribute("href") || "").indexOf("tel:") === 0 ? "phone" : "whatsapp";
    var area = link.closest("header, footer, main, .mobile-cta");
    var params = {
      method: method,
      contact_method: method,
      cta_name: link.getAttribute("data-cta") || method + "-" + (area ? area.tagName : "page")
    };
    gaEvent("cta_click", Object.assign({}, params));
    if (!isLead) return;
    gaEvent("generate_lead", Object.assign({}, params));
    gaEvent(method === "phone" ? "click_to_call" : "click_whatsapp", params);
    adsConversion(method);
  }

  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[href^="tel:"], a[href*="wa.me/"], [data-wa-location]');
    if (!link) return;

    var isTel = (link.getAttribute("href") || "").indexOf("tel:") === 0;
    // Telefone de terceiros (ex.: concessionária da BR-101) não é contato da empresa.
    if (isTel && link.getAttribute("href") !== "tel:" + PHONE_TEL) return;
    // No computador o tel: quase nunca completa a ligação: abre a janela com QR code
    // e não conta como lead (o lead conta no WhatsApp ou em "ligar pelo app" da janela).
    var desktopSheet = isTel && IS_DESKTOP && !link.hasAttribute("data-no-sheet");
    trackContact(link, !desktopSheet);

    if (!isTel || link.hasAttribute("data-no-sheet")) return;
    if (desktopSheet) {
      e.preventDefault();
      openSheet("desktop");
    } else {
      watchCallFallback();
    }
  });

  // Janela de ligar.
  // Computador: número, QR code, copiar e WhatsApp.
  // Celular: abre só se, 3 s depois do toque, a página ainda estiver na tela
  // (o discador não abriu, por exemplo dentro do navegador de um app).
  var sheet = null;

  function buildSheet() {
    sheet = document.createElement("dialog");
    sheet.className = "call-sheet";
    sheet.setAttribute("aria-labelledby", "call-sheet-title");
    sheet.innerHTML =
      '<div class="call-sheet-inner">' +
        '<button type="button" class="sheet-close" aria-label="Fechar">×</button>' +
        '<h2 id="call-sheet-title"></h2>' +
        '<p class="sheet-text"></p>' +
        '<div class="sheet-row">' +
          '<span class="sheet-number">' + PHONE_LABEL + '</span>' +
          '<figure class="sheet-qr" hidden>' +
            '<img alt="QR code para ligar para ' + PHONE_LABEL + '" width="112" height="112">' +
            '<figcaption>Aponte a câmera do celular para ligar</figcaption>' +
          '</figure>' +
        '</div>' +
        '<button type="button" class="btn btn-call btn-lg sheet-copy" autofocus>' +
          '<svg class="icon" aria-hidden="true"><use href="#i-copy"></use></svg><span>Copiar número</span>' +
        '</button>' +
        '<a class="btn btn-wa btn-lg" data-cta="sheet-whatsapp" target="_blank" rel="noopener" href="' + waLink(WA_DEFAULT_TEXT) + '">' +
          '<svg class="icon" aria-hidden="true"><use href="#i-wa"></use></svg>Chamar no WhatsApp' +
        '</a>' +
        '<a class="sheet-retry" data-no-sheet data-cta="sheet-retry-call" href="tel:' + PHONE_TEL + '"></a>' +
      '</div>';
    document.body.appendChild(sheet);

    sheet.querySelector(".sheet-close").addEventListener("click", function () { sheet.close(); });
    sheet.querySelector(".sheet-copy").addEventListener("click", function () { copyNumber(this); });
    sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.close(); });
  }

  function openSheet(mode) {
    if (!sheet) buildSheet();
    if (sheet.open) return;
    var desktop = mode === "desktop";
    sheet.querySelector("h2").textContent = desktop ? "Ligue do seu celular" : "A ligação não abriu?";
    sheet.querySelector(".sheet-text").textContent = desktop
      ? "Aponte a câmera do celular para o QR code, disque o número ou chame no WhatsApp."
      : "Copie o número e ligue pelo app de telefone, ou chame no WhatsApp.";
    sheet.querySelector(".sheet-retry").textContent = desktop ? "Ligar pelo app do computador" : "Tentar ligar de novo";

    // O QR só é baixado quando a janela abre no computador.
    var qr = sheet.querySelector(".sheet-qr");
    var qrImg = qr.querySelector("img");
    qr.hidden = !desktop;
    if (desktop && !qrImg.getAttribute("src")) qrImg.setAttribute("src", "/images/qr-ligar.svg");

    if (typeof sheet.showModal === "function") sheet.showModal();
    else sheet.setAttribute("open", "");
    gaEvent("call_sheet_open", { sheet_mode: mode });
  }

  function copyNumber(btn) {
    var label = btn.querySelector("span");

    function copied() {
      label.textContent = "Número copiado";
      btn.classList.add("is-done");
      gaEvent("copy_phone", { method: "phone" });
      setTimeout(function () {
        label.textContent = "Copiar número";
        btn.classList.remove("is-done");
      }, 2500);
    }

    function copyWithTextarea() {
      var field = document.createElement("textarea");
      field.value = PHONE_TEL;
      field.setAttribute("readonly", "");
      field.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(field);
      field.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      document.body.removeChild(field);
      if (ok) copied();
      else label.textContent = "Segure no número para copiar";
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(PHONE_TEL).then(copied, copyWithTextarea);
    } else {
      copyWithTextarea();
    }
  }

  function watchCallFallback() {
    var left = false;
    function markLeft() { left = true; }
    function onVisibility() { if (document.hidden) markLeft(); }
    window.addEventListener("blur", markLeft);
    window.addEventListener("pagehide", markLeft);
    document.addEventListener("visibilitychange", onVisibility);
    setTimeout(function () {
      window.removeEventListener("blur", markLeft);
      window.removeEventListener("pagehide", markLeft);
      document.removeEventListener("visibilitychange", onVisibility);
      if (!left && !document.hidden) openSheet("fallback");
    }, 3000);
  }

  // Barra fixa do celular: só aparece quando os botões do topo saem da tela.
  var bar = document.querySelector(".mobile-cta");
  var topButtons = document.querySelector("[data-hero-ctas], .page-hero .cta-row");
  if (bar && topButtons && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      var visible = entries[0].isIntersecting;
      bar.classList.toggle("is-hidden", visible);
      bar.inert = visible;
    }).observe(topButtons);
  }

  // WhatsApp com localização: pede a posição do aparelho e manda o link do mapa.
  // Sem permissão ou sem resposta em 9 s, abre a mensagem padrão.
  document.querySelectorAll("[data-wa-location]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      if (!("geolocation" in navigator)) return;
      e.preventDefault();
      var original = btn.innerHTML;
      var done = false;
      var intro = "Olá! Vim pelo " + (window.jbFromAd ? "anúncio" : "site") + " e preciso de um guincho.";
      var withoutLocation = intro + " Vou mandar minha localização aqui.";

      btn.setAttribute("aria-busy", "true");
      btn.textContent = "Pegando sua localização…";

      function send(text) {
        if (done) return;
        done = true;
        btn.innerHTML = original;
        btn.removeAttribute("aria-busy");
        window.location.href = waLink(text);
      }

      setTimeout(function () { send(withoutLocation); }, 9000);
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          var where = pos.coords.latitude.toFixed(6) + "," + pos.coords.longitude.toFixed(6);
          send(intro + " Estou aqui: https://maps.google.com/?q=" + where + "\nVeículo: ");
        },
        function () { send(withoutLocation); },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });
  });

  // Formulário de contato: monta a mensagem e abre no WhatsApp (o site não tem backend).
  var form = document.querySelector("#contact-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      function value(name) { return form[name] ? String(form[name].value).trim() : ""; }
      var lines = [window.jbFromAd ? WA_DEFAULT_TEXT.replace("site", "anúncio") : WA_DEFAULT_TEXT];
      [["nome", "Nome"], ["local", "Onde estou"], ["cidade", "Cidade"], ["veiculo", "Veículo"], ["mensagem", "O que aconteceu"]]
        .forEach(function (field) {
          if (value(field[0])) lines.push(field[1] + ": " + value(field[0]));
        });
      gaEvent("generate_lead", { method: "whatsapp", contact_method: "whatsapp", cta_name: "contato-form-submit" });
      adsConversion("whatsapp");
      window.open(waLink(lines.join("\n")), "_blank");
    });
  }

  // Chamado da página inicial: junta as respostas numa mensagem pronta.
  // O veículo fica no localStorage do aparelho; a localização nunca é guardada.
  var ticket = document.querySelector("#chamado");
  if (ticket) {
    var STORE = "jbChamado";
    var SAVED = ["tipo", "modelo"];
    var locBtn = ticket.querySelector(".ticket-loc");
    var locLabel = locBtn.querySelector("span");
    var status = ticket.querySelector(".ticket-status");
    var mapLink = "";

    var field = function (name) {
      var el = ticket.elements[name];
      return el ? String(el.value || "").trim() : "";
    };

    try {
      var saved = JSON.parse(localStorage.getItem(STORE) || "{}");
      SAVED.forEach(function (name) { if (saved[name]) ticket.elements[name].value = saved[name]; });
    } catch (err) {}

    var setStatus = function (text, isError) {
      status.textContent = text;
      status.classList.toggle("is-error", !!isError);
    };

    var locate = function () {
      if (!("geolocation" in navigator)) {
        setStatus("Este aparelho não informa a localização. Escreva um ponto de referência.", true);
        return;
      }
      locBtn.disabled = true;
      setStatus("");
      locLabel.textContent = "Pegando sua localização…";
      navigator.geolocation.getCurrentPosition(function (pos) {
        mapLink = "https://maps.google.com/?q=" + pos.coords.latitude.toFixed(6) + "," + pos.coords.longitude.toFixed(6);
        locBtn.disabled = false;
        locLabel.textContent = "Atualizar localização";
        setStatus("Localização pronta. Ela vai junto na mensagem.");
      }, function () {
        locBtn.disabled = false;
        locLabel.textContent = "Tentar de novo";
        setStatus("Não deu para pegar a localização. Escreva a rua, o km ou um ponto de referência.", true);
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    };
    locBtn.addEventListener("click", locate);

    // Se a pessoa já liberou a localização antes, preenche no primeiro toque no formulário.
    ticket.addEventListener("click", function (e) {
      if (mapLink || locBtn.disabled || e.target.closest(".ticket-loc, [type=submit]")) return;
      if (!navigator.permissions || !navigator.permissions.query) return;
      navigator.permissions.query({ name: "geolocation" }).then(function (p) {
        if (p.state === "granted" && !mapLink && !locBtn.disabled) locate();
      }, function () {});
    }, { once: true });

    ticket.addEventListener("submit", function (e) {
      e.preventDefault();
      var vehicle = [field("tipo"), field("modelo")].filter(Boolean).join(", ");
      var lines = ["Olá! Vim pelo " + (window.jbFromAd ? "anúncio" : "site") + " e preciso de um guincho."];
      [["Veículo", vehicle],
        ["Localização", mapLink], [mapLink ? "Referência" : "Onde estou", field("local")],
        ["Levar para", field("destino")]]
        .forEach(function (item) { if (item[1]) lines.push(item[0] + ": " + item[1]); });
      if (!mapLink && !field("local")) lines.push("Vou mandar minha localização aqui.");

      try {
        var keep = {};
        SAVED.forEach(function (name) { keep[name] = field(name); });
        localStorage.setItem(STORE, JSON.stringify(keep));
      } catch (err) {}

      gaEvent("generate_lead", { method: "whatsapp", contact_method: "whatsapp", cta_name: "chamado-form-submit" });
      adsConversion("whatsapp");
      var url = waLink(lines.join("\n"));
      if (!window.open(url, "_blank")) window.location.href = url;
    });
  }
})();
