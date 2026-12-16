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
  phone: ""
};

window.jbAdsConversion = function (method) {
  var sendTo = JB_ADS_CONVERSIONS[method];
  if (!sendTo) return;
  gtag("event", "conversion", { send_to: sendTo, value: 1.0, currency: "BRL" });
};
