# KAIRO — Auditoria do player e das fontes

## Resultado
O player nativo oferece MP4/HLS, legendas WebVTT, retomada de reprodução, qualidade HLS e cinco posições para seleção de fontes. As fontes locais e o manifesto público Mux são demonstrações técnicas, não episódios de animes comerciais.

## Fontes investigadas
- AniList: catálogo, metadados e trailers oficiais; não fornece episódios completos.
- OmegaTech: busca, temporadas e episódios (metadados); a rota `play_tv` devolve agregadores de terceiros sem evidência de autorização de incorporação.
- ObitoTech: endpoints encontrados são de metadados/recursos auxiliares; não foi comprovado endpoint licenciado de streaming.
- Meus Animes / Animes Online: nenhuma API licenciada de reprodução ou permissão de incorporação foi comprovada durante a auditoria.

## Segurança
O KAIRO só ativa mídia fornecida por adaptadores registrados, validando URL HTTPS, host, tipo, IDs de anime/episódio, expiração e autorização emitida pelo adaptador. Não realiza scraping de páginas, extração de streams privados, proxy de vídeos não autorizados, nem contorna DRM, paywall, CAPTCHA ou bloqueio de embed.

## Limite atual
A interface suporta cinco posições, mas apenas as fontes de demonstração foram validadas. Fontes comerciais permanecem desativadas até existir documentação e autorização verificáveis.
