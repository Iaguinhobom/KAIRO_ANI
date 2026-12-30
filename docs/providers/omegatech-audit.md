# Auditoria de Provedor — OmegaTech (`https://api.omegatech.app`)

**Data do teste:** 29/12/2026  
**Autenticação:** Pública (sem API key)

## Endpoints de metadados verificados
- `GET /api/Info/Anime-Search?q=...`
- `GET /api/Info/Anime-Top?type=trending&limit=...`
- `GET /api/Info/Anime-Detail?id=...`
- `GET /api/Info/Manga-Search?q=...`
- `GET /api/Anime/Manga?action=trending&limit=...`
- `GET /api/Anime/MangaUp?action=search&keyword=...&limit=...`
- `GET /api/Anime/Anitrenz?category=anime|characters|songs&limit=...`

## Fontes de reprodução
Endpoints de terceiros retornados por operações de playback não foram habilitados como fontes porque não havia comprovação de autorização para incorporação. O KAIRO não faz scraping nem contorna restrições de sites.
