# Client IA multi-fournisseur — DeepSeek non-thinking en priorité, Z.ai en repli

## Ordre de décision (ta préférence)
1. **Chercher un modèle DeepSeek sans raisonnement** (`GET /models`, puis test réel du `tool_choice` dessus).
2. **Si ça marche** : DeepSeek non-thinking devient le fournisseur actif, avec `method: "functionCalling"` (structured output garanti par l'API — le vrai upgrade).
3. **Sinon** : bascule sur ta clé Z.ai (GLM), méthode `jsonMode` (ou functionCalling si le modèle GLM l'accepte — testé à l'étape 1).

## Étapes

### 1. Découverte + tests ciblés (lecture seule, 2-3 appels API)
- `GET https://api.deepseek.com/models` → identifier les candidats non-thinking (ex. `deepseek-chat`).
- Test direct : POST chat completions avec `tools` + `tool_choice` forcé sur le candidat → vérifier l'absence du 400 « Thinking mode does not support this tool_choice ».
- Si repli nécessaire : `GET https://api.z.ai/api/paas/v4/models` avec ta clé → choisir le modèle GLM adapté.

### 2. Refactor `src/lib/ia/chain.ts` — fournisseur agnostique (dans les deux cas)
- `LLM_BASE_URL` (défaut DeepSeek), `LLM_API_KEY` (fallback `DEEPSEEK_API_KEY`), `LLM_MODEL` (fallback `DEEPSEEK_MODEL`/`deepseek-v4-flash`), `LLM_METHOD` (défaut selon fournisseur).
- Architecture 2 passes, prompts et garde-fous inchangés.

### 3. `.env.local` + `.env.example`
- Variables du fournisseur retenu ; retour DeepSeek thinking = commenter 3 lignes. `.env.example` documente les 2 présets.

### 4. Badges UI neutres
- « Assistant IA · DeepSeek » → « Assistant IA » ; stat carte accueil « DeepSeek » → « Conversationnel ».

### 5. Vérifications
- `tsc` + `npm run build` + test end-to-end (data / concept / 2 blocs) sur le serveur dev, latences comparées.

## Rappel sécurité
Ta clé Z.ai a été collée en clair dans le chat → stockée uniquement dans `.env.local` (gitigné), et à **régénérer** sur le dashboard Z.ai après le hackathon.