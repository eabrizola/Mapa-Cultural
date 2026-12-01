/*
 * CONFIGURAÇÃO DO MAPA CULTURAL
 * ------------------------------
 * planilhaCsv  link da aba "Publicado" da planilha, publicada na web como CSV
 *              (Arquivo > Compartilhar > Publicar na web > aba Publicado > CSV).
 *              Enquanto estiver vazio, o site mostra artistas de EXEMPLO.
 * formulario   link do Google Forms de cadastro (botão "Cadastre-se").
 */
window.CONFIG = {
  planilhaCsv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSS2HfhhUr88X8Spp0htIQqY866w4fknqfp2rTLdOvLilip5ft47RGJNoGCFLwHSAPIPIlRrYHTPKfl/pub?gid=652289738&single=true&output=csv",
  formulario: "https://forms.gle/GtvuW6AFLd1bRiGq6",
  // contato do projeto para pedidos de alteração/remoção de dados (LGPD).
  // Ex.: "mapaculturalcg@gmail.com" ou "@mapaculturalcg". Vazio = pedir pelo formulário.
  contato: "mapaculturalcamposgerais@gmail.com"
};

/* Áreas de atuação. O "nome" deve ser IGUAL à opção do Google Forms. */
window.AREAS = {
  "musica":          { nome: "Música",          cor: "#d1495b" },
  "artes-visuais":   { nome: "Artes Visuais",   cor: "#2e86ab" },
  "teatro":          { nome: "Teatro",          cor: "#8e3b8a" },
  "danca":           { nome: "Dança",           cor: "#e07a1f" },
  "literatura":      { nome: "Literatura",      cor: "#2f8a57" },
  "artesanato":      { nome: "Artesanato",      cor: "#8c6a4f" },
  "audiovisual":     { nome: "Audiovisual",     cor: "#4b4f9e" },
  "cultura-popular": { nome: "Cultura Popular", cor: "#b8930a" },
  "outras":          { nome: "Outras",          cor: "#6b7280" }
};
