# Mapa Cultural dos Campos Gerais

Mapa dos artistas, grupos e mestres da cultura dos 19 municípios dos Campos Gerais do Paraná (AMCG).
Site: https://eabrizola.github.io/Mapa-Cultural/

## De onde vêm os artistas (as duas fontes aparecem juntas)
1. **Formulário (Google Forms):** o artista se cadastra pelo botão "Cadastrar" do site.
   A resposta cai na planilha "Cadastro – Mapa Cultural dos Campos Gerais (respostas)".
   Para publicar, marque ✔ na coluna **APROVADO**. Aparece no site em até ~5 minutos.
2. **Planilha do Excel:** `..\Atualizar Mapa\artistas.xlsx` (fotos em `..\Atualizar Mapa\Fotos`).
   Salve e dê dois cliques em `..\Atualizar Mapa\ATUALIZAR SITE.bat` — ele gera `data/artistas.js` e envia para o GitHub.

Mesmo nome nas duas: vale o do Excel. Sem nenhuma das duas, o site mostra exemplos fictícios com o aviso "Demonstração".

## Arquivos
- `index.html` – a página
- `js/config.js` – links da planilha publicada e do formulário, contato do projeto, áreas e cores
- `js/app.js` – mapa, busca, filtros e perfis
- `data/cidades.js` – as 19 cidades: centro urbano (Esri) e bairros/localidades (OpenStreetMap; Castro conferida à mão)
- `data/artistas.js` – gerado pelo .bat a partir do Excel (não editar à mão)
- `data/exemplos.js` – artistas fictícios do modo demonstração
- `css/style.css` – visual

## Como o ponto é colocado no mapa
1. Latitude/Longitude preenchidas: posição exata.
2. Senão, o bairro/localidade informado, se estiver em `data/cidades.js` para aquela cidade.
3. Senão, perto do centro da cidade.
Sempre com um pequeno deslocamento — nunca marca o endereço da casa de ninguém.
Para acrescentar um bairro: `"Nome": [latitude, longitude]` dentro de `locais` da cidade em `data/cidades.js`.

## Planilha do Google
A aba "Publicado" acha cada coluna pelo **título** (não pela posição), então perguntas novas
ou fora de ordem no formulário não quebram nada. Só a aba "Publicado" é publicada na web;
a aba de respostas (com o telefone privado) não.

## Link direto para um artista
`endereço-do-site#nome-do-artista` (ex.: `#elton-brizola`) abre o perfil.
