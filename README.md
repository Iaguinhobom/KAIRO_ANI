# KAIRO ANI

Aplicação de catálogo de animes com player integrado, backend e sistema modular de fontes de reprodução.

## Requisitos
- Node.js 20+ ou Bun compatível.

## Desenvolvimento
```bash
npm install
npm run dev
```

## Verificações
```bash
npm test
npm run lint
npm run build
```

## Players
A tela de reprodução oferece cinco posições para fontes independentes. Uma posição só é ativada quando o backend fornece uma fonte validada, compatível com o episódio e autorizada para reprodução. As fontes de demonstração ficam em `public/media`. Não há integração com agregadores ou fontes comerciais sem autorização comprovada.

Consulte `docs/PLAYER_SOURCE_SLOTS.md` e `docs/PLAYER_AND_SOURCES_AUDIT.md`.
