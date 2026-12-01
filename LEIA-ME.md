# Mapa Cultural de Castro

Site com o mapa dos artistas e grupos culturais de Castro – PR.

## Como atualizar (jeito principal)
1. Preencha `..\Atualizar Mapa\artistas.xlsx` (fotos na pasta `..\Atualizar Mapa\Fotos`).
2. Salve e dê dois cliques em `..\Atualizar Mapa\ATUALIZAR SITE.bat`.
   Ele gera `data/artistas.js` e envia para o GitHub (repositório Mapa-Cultural, publicado pelo GitHub Pages).

De onde o site tira os artistas (as duas fontes aparecem juntas):
- Planilha do Excel, gerada pelo .bat em `data/artistas.js`.
- Cadastros aprovados do Google Forms (botão "Cadastrar"), se houver link em `js/config.js`
  (veja `..\guia-mapa-cultural.html`). Mesmo nome nas duas: vale o do Excel.
- Exemplos fictícios, com aviso de "Demonstração", só se não houver nenhuma das duas.

## Arquivos
- `index.html` – a página
- `js/config.js` – **links da planilha e do formulário** + áreas e cores
- `js/app.js` – mapa, busca, filtros e perfis
- `data/localidades.js` – bairros, distritos e localidades rurais de Castro com coordenadas (OpenStreetMap).
  Abapã não está no OpenStreetMap: posição conferida pela Esri e pela Wikipédia.
- `data/exemplos.js` – artistas fictícios, usados só enquanto `config.js` não tem o link da planilha
- `css/style.css` – visual

## Como o ponto é colocado no mapa
1. Se a planilha tiver Latitude/Longitude preenchidas, usa a posição exata.
2. Senão, usa a localidade rural informada ou o bairro, com um pequeno deslocamento
   para os artistas do mesmo bairro não ficarem empilhados. Assim, nunca aparece o endereço da casa de ninguém.
3. Bairro desconhecido: centro da cidade. Para corrigir, acrescente o bairro em `data/localidades.js`.

## Link direto para um artista
`endereço-do-site#nome-do-artista` (ex.: `#joao-da-viola`) abre o perfil.
