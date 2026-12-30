# Auditoria de Provedor — ObitoTech / Dave Tech Apis (`https://obitotechapis.devs.surf/`)

**Data do teste:** 29/12/2026  
**Autenticação:** Pública (sem API key)

## Endpoints integrados (metadados)
| Endpoint | Uso no KAIRO |
| --- | --- |
| `GET /anime/info/search?q=frieren` | Fallback na busca de animes |
| `GET /anime/info/random` | Fallback no modo surpresa |

## Limites
Não foi identificada API documentada para streaming de episódios comerciais com autorização de incorporação.

## Proteções
- Circuit breaker em memória.
- Timeout e sanitização de URLs/imagens.
