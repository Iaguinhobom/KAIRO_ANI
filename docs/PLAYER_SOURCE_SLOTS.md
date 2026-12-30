# KAIRO — Cinco opções de player

## Objetivo

A tela de assistir oferece cinco posições consistentes para fontes independentes. O usuário pode alternar entre as fontes que estiverem disponíveis para o episódio atual sem sair da experiência de reprodução do KAIRO.

## Comportamento

- O backend pode devolver no máximo cinco fontes autorizadas por episódio.
- Cada fonte precisa corresponder ao `animeId` e ao `episodeId` solicitados.
- Fontes nativas aceitam somente URLs locais em `/media/` ou hosts HTTPS explicitamente listados em `AUTHORIZED_PLAYBACK_HOSTS`.
- Fontes incorporadas precisam ser HTTPS e corresponder exatamente aos hosts e caminhos da allowlist de embeds oficiais.
- Fontes expiradas, duplicadas, de tipo inconsistente ou sem a flag de autorização emitida pelo adaptador do servidor são descartadas.
- O frontend apresenta as fontes válidas nos primeiros espaços e mantém os espaços restantes desabilitados.

## Como adicionar um provedor

1. Verifique documentação, contrato/licença e permissão para reprodução incorporada ou hospedagem.
2. Implemente um `PlaybackProviderAdapter` independente em `server/providers/`.
3. Faça o adaptador retornar URLs HTTPS oficiais e metadados do episódio correto.
4. Adicione somente os hosts estritamente necessários à allowlist em `server/config/providers.ts`. Para embeds, também valide o caminho do player.
5. Registre o adaptador em `PLAYBACK_ADAPTERS` com auditoria e health check reais.
6. Acrescente testes de correspondência de IDs, expiração, domínio, formato e troca de fonte.

Não conecte páginas de terceiros por scraping, não extraia streams privados e não contorne paywalls, DRM, CAPTCHA ou bloqueios de incorporação. Um endpoint que retorna um link de agregador não comprova autorização para o KAIRO.

## Estado atual

A demonstração técnica tem duas fontes de teste autorizadas. Nenhum provedor de episódios comerciais foi validado pela auditoria de 29/12/2026; por isso os cinco espaços ficam indisponíveis para esses episódios até a integração de fontes legítimas.
