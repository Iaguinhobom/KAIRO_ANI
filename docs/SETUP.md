# Setup e Execução — KAIRO V2 (`Iaguinhobom/KAIRO_ANI`)

## 1. Requisitos e variáveis de ambiente
- **Variáveis obrigatórias:** **0**.
- `.env.example` mantém apenas `GEMINI_API_KEY=` *(opcional)*.
- Provedores de catálogo (AniList, OmegaTech, ObitoTech), TTLs e limites ficam centralizados em `server/config/providers.ts`.

## 2. Banco de dados e autenticação (Firebase)
- O app funciona localmente (via `localStorage`) quando desconectado.
- Quando o usuário clica em **Entrar com Google**, a sincronização opcional usa **Firebase Auth** + **Cloud Firestore** (banco nomeado configurado em `firebase-applet-config.json`, sem Admin SDK / service account).
- Regras de segurança: `firestore.rules`.
- Esquema de referência: `firebase-blueprint.json` e `security_spec.md`.
- Mesclagem segura: ao sincronizar, o KAIRO mostra uma prévia antes de aplicar conflitos.

## 3. Executar localmente
```bash
npm install
npm run dev
```
Servidor em `http://localhost:3000`.

## 4. Testes e build
```bash
npm test
npm run lint
npm run build
```
