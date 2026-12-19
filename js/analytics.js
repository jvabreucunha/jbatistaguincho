/* Google Analytics 4 e Google Ads.
   Os cliques em ligar/WhatsApp e o envio do formulário chamam window.jbAdsConversion
   a partir de js/script.js, junto com o evento generate_lead do GA4. */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag("js", new Date());
gtag("config", "G-R05H2DJ7PQ");
gtag("config", "AW-18637644385");

/* Rótulos das ações de conversão do Google Ads (Ferramentas > Conversões).
   phone: crie a ação "Clique para ligar" e cole aqui o send_to dela
   (formato "AW-18637644385/XXXXXXXX"). Enquanto estiver vazio, a ligação
   é medida só no GA4 (generate_lead), sem conversão no Ads. */
var JB_ADS_CONVERSIONS = {
  whatsapp: "AW-18637644385/PUdLCIHLts0dEOHEj7dF",
  phone: "COLE_AQUI" /* ex.: "AW-18637644385/XXXXXXXX" */
};

window.jbAdsConversion = function (method) {
  var sendTo = JB_ADS_CONVERSIONS[method];
  if (!sendTo || sendTo.indexOf("AW-") !== 0) return;
  gtag("event", "conversion", { send_to: sendTo, value: 1.0, currency: "BRL" });
};

/* Quem chega pelo anúncio traz gclid/gbraid/wbraid na URL. Guardamos isso na
   sessão e trocamos "Vim pelo site" por "Vim pelo anúncio" na mensagem do WhatsApp. */
window.jbFromAd = /[?&](gclid|gbraid|wbraid)=/.test(location.search);
try {
  if (window.jbFromAd) sessionStorage.setItem("jbFromAd", "1");
  else window.jbFromAd = sessionStorage.getItem("jbFromAd") === "1";
} catch (e) {}

document.addEventListener("click", function (e) {
  if (!window.jbFromAd || !e.target.closest) return;
  var link = e.target.closest('a[href*="wa.me/"]');
  if (!link) return;
  link.href = link.getAttribute("href").replace("Vim%20pelo%20site", "Vim%20pelo%20an%C3%BAncio");
}, true);
