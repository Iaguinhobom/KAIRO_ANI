# Auditoria de Variáveis de Ambiente — KAIRO V2

**Data:** 29/12/2026  
**Resultado:** **0 variáveis obrigatórias** para subir e usar o KAIRO.

## Variáveis restantes
- `GEMINI_API_KEY=` *(opcional; o KAIRO não chama IA no fluxo principal).*

## Runtime
- `PORT` (padrão `3000` em `server.ts`)
- `NODE_ENV` (modo dev/prod em `server.ts`)
- `DISABLE_HMR` (gerenciado pelo ambiente em `vite.config.ts`)

## Firebase
Identificadores web públicos ficam em `firebase-applet-config.json`. Nenhuma service account ou chave privada é usada. A segurança de leitura/escrita é aplicada por `firestore.rules`.
