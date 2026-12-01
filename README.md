# Natal na Papanduva

Os jogos de Natal da família, em um aplicativo web (PWA) que roda em qualquer celular. A identidade lembra a origem alemã da família (casa enxaimel, corações de pão de mel, duendes de Natal), mas todos os textos são em português.

**Aplicativo:** https://natal-na-papanduva.vercel.app

## Jogos

- **Amigo Secreto**: o admin cria o grupo, cadastra cada pessoa e envia um link pessoal para cada uma. Só o admin vê a lista de nomes: pelo link pessoal a pessoa encontra apenas o próprio cadastro e escreve as sugestões de presente que gostaria de ganhar. Quando o admin liga o sorteio, cada um vê só o próprio amigo secreto. As crianças viram detetives: cumprem 5 missões na Casa do Advento para juntar pistas e dar o palpite.
- **Caça ao Tesouro**: charadas, fotos-pista e bilhetes com palavras secretas escondidos pela casa.
- **Labirinto do Duende**: jogo solo com 20 fases e um perfil para cada jogador.
- **Jogo dos Erros**: dois desenhos quase iguais em 6 quadros; os erros são sorteados a cada partida.
- **Jogo da Velha**: coração contra estrela, contra o duende (três dificuldades) ou em dupla no mesmo celular.
- **Jogo da Forca**: palavras para crianças de 6 a 13 anos em três dificuldades, ou uma palavra escrita por alguém da família. A cada letra errada o duende come um pedaço do biscoito.

Caça ao Tesouro, Labirinto, Jogo dos Erros, Jogo da Velha e Jogo da Forca começam fechados na tela principal da família. O admin libera cada um no painel do Amigo Secreto, na hora que quiser.

## Como é feito

- HTML, CSS e JavaScript puros, sem etapa de build.
- Funciona offline depois da primeira visita (service worker). Só o cadastro e o sorteio do amigo secreto precisam de internet.
- O amigo secreto usa uma Vercel Function (`api/grupo.js`) e um banco Upstash Redis. O sorteio acontece no servidor e cada pessoa só lê o próprio resultado com a chave dela.

```
index.html            página única
css/styles.css        identidade visual
js/core.js            utilidades, armazenamento local, som
js/arte.js            desenhos em SVG
js/games.js           as 5 missões da Casa do Advento
js/amigo.js           amigo secreto: admin, link pessoal, revelação
js/tesouro.js         caça ao tesouro
js/labirinto.js       labirinto do duende
js/erros.js           jogo dos erros
js/velha.js           jogo da velha
js/forca.js           jogo da forca
js/app.js             central de jogos e navegação
api/grupo.js          servidor do amigo secreto
sw.js                 funcionamento offline
```

## Rodar no computador

Os jogos abrem com qualquer servidor de arquivos estáticos. Para o amigo secreto é preciso o servidor da Vercel e as variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN` de um banco Upstash Redis (pelo Marketplace da Vercel elas são criadas sozinhas):

```bash
npx vercel link
npx vercel dev
```

## Créditos

Desenvolvido por [ScantelburyDevs](https://www.scantelburydevs.com.br).
