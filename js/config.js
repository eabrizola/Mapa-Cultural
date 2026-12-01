/*
 * CONFIGURAÇÃO DO MAPA CULTURAL
 * ------------------------------
 * planilhaCsv  link da aba "Publicado" da planilha, publicada na web como CSV
 *              (Arquivo > Compartilhar > Publicar na web > aba Publicado > CSV).
 *              Enquanto estiver vazio, o site mostra artistas de EXEMPLO.
 * formulario   link do Google Forms de cadastro (botão "Cadastre-se").
 */
window.CONFIG = {
  planilhaCsv: "",
  formulario: ""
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
