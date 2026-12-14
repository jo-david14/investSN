// ============================================================
// InvestSN — Agent IA LangChain (fournisseur-agnostique)
// ------------------------------------------------------------
// VRAI agent à tools (et non un simple plan forcé) :
//   1. Le LLM reçoit les 17 fonctions de données comme TOOLS
//      LangChain (bindTools) et décide LUI-MÊME lesquelles
//      appeler, avec quels paramètres.
//   2. Nos tools exécutent les requêtes Supabase et renvoient
//      les RÉSULTATS au modèle (ToolMessage) : il voit les
//      données réelles avant de rédiger.
//   3. Un appel final force le tool investsn_answer : sortie
//      structurée { intro, blocks[{title, dataFunction,
//      chartType, template, interpretation}] }.
//   4. La route assemble ces blocs avec les payloads complets
//      collectés pendant la boucle → affichage client IDENTIQUE
//      (graphique + KPI + interprétation).
// Config par variables LLM_* (DeepSeek par défaut) — la clé API
// reste côté serveur.
// ============================================================

import { ChatOpenAI } from "@langchain/openai";
import {
  SystemMessage,
  HumanMessage,
  AIMessage,
  ToolMessage,
  type BaseMessage,
} from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { CHART_TYPES, FUNCTION_CATALOG, TEMPLATE_TYPES } from "./catalog";
import { runDataFunction } from "./dataFunctions";
import { computeMetrics } from "./templates";
import type {
  ChartType,
  DataPoint,
  DataResult,
  IaResponse,
  Metrics,
  ResponseBlock,
  TemplateType,
} from "./types";

export interface HistoryMsg {
  role: "user" | "model"; // "model" = assistant
  text: string;
}

// ============================================================
// Configuration fournisseur (variables d'environnement)
//   LLM_BASE_URL / LLM_API_KEY / LLM_MODEL / LLM_THINKING
// NB : les modèles DeepSeek actuels tournent en mode thinking par
// défaut, qui REFUSE le tool calling → LLM_THINKING=disabled
// requis (l'agent, lui, décide librement de ses appels :
// tool_choice "auto" — incompatible thinking également).
// ============================================================

function baseUrl(): string {
  return process.env.LLM_BASE_URL || "https://api.deepseek.com/v1";
}

function apiKey(): string {
  const k = process.env.LLM_API_KEY || process.env.DEEPSEEK_API_KEY;
  if (!k) {
    throw new Error(
      "LLM_API_KEY (ou DEEPSEEK_API_KEY) manquante. Créez une clé chez votre fournisseur (DeepSeek, Z.ai...) puis ajoutez-la dans .env.local (et dans les variables d'environnement Vercel)."
    );
  }
  return k;
}

function modelName(): string {
  return process.env.LLM_MODEL || process.env.DEEPSEEK_MODEL || "deepseek-flash";
}

function thinkingKwargs(): Record<string, unknown> {
  const t = process.env.LLM_THINKING;
  return t === "enabled" || t === "disabled" ? { thinking: { type: t } } : {};
}

function makeLlm(opts: { temperature?: number; maxTokens?: number }) {
  return new ChatOpenAI({
    model: modelName(),
    apiKey: apiKey(),
    temperature: opts.temperature ?? 0.3,
    ...(opts.maxTokens ? { maxTokens: opts.maxTokens } : {}),
    configuration: { baseURL: baseUrl() },
    modelKwargs: thinkingKwargs(),
  });
}

// Casts en tuples typés : z.enum doit inférer des unions de
// littéraux (pas `string`)
const FUNCTION_NAMES = FUNCTION_CATALOG.map((f) => f.name) as [
  string,
  ...string[],
];
const CHART_ENUM = CHART_TYPES as [ChartType, ...ChartType[]];
const TEMPLATE_ENUM = TEMPLATE_TYPES as [TemplateType, ...TemplateType[]];

// ============================================================
// Tools de DONNÉES — une entrée du catalogue = un tool LangChain.
// Exécution : runDataFunction (Supabase, lecture seule RLS anon).
// Le modèle passe ses paramètres via { params: {...} } (libre,
// documenté dans la description du tool) ; nos défauts s'appliquent
// sinon (dernière année, Sénégal, etc.).
// ============================================================

const PARAMS_SCHEMA = z.object({
  params: z
    .record(z.string(), z.unknown())
    .optional()
    .describe(
      "Paramètres de la fonction (cf. description). Objet vide ou absent si aucun."
    ),
});

// Payloads collectés pendant la boucle agent : on garde TOUS les
// appels (le modèle peut appeler la même fonction plusieurs fois
// avec des zones/cultures différentes — on choisira le meilleur
// résultat au montage, pas le dernier).
type CollectedPayload = { name: string; result: DataResult };

// Richesse d'un résultat : sert à choisir la meilleure version
// d'une fonction appelée plusieurs fois (évite de garder un appel
// vide alors qu'un appel précédent renvoyait des données).
function richness(r: DataResult): number {
  let score = r.chartData.filter((d) =>
    Object.values(d).some((v) => typeof v === "number")
  ).length;
  if (r.dataByKey) score += Object.values(r.dataByKey).filter((v) => v !== null).length;
  return score;
}

function bestResult(collected: CollectedPayload[], name: string): DataResult | null {
  const hits = collected.filter((c) => c.name === name).map((c) => c.result);
  if (hits.length === 0) return null;
  return hits.reduce((a, b) => (richness(b) > richness(a) ? b : a));
}

function buildDataTools(collected: CollectedPayload[]) {
  return FUNCTION_CATALOG.map((f) =>
    tool(
      async ({ params }: { params?: Record<string, unknown> }) => {
        const result = await runDataFunction(f.name, params || {});
        if (!result) {
          return JSON.stringify({ erreur: "Aucune donnée disponible pour ces paramètres." });
        }
        // On garde TOUS les appels (cf. bestResult au montage)
        collected.push({ name: f.name, result });

        // Vue envoyée au MODÈLE : échantillon borné (16 lignes) des
        // données réelles + KPI + métadonnées. Le payload complet
        // partira vers le client sans repasser par le LLM.
        const sample =
          result.chartData.length <= 16
            ? result.chartData
            : [...result.chartData.slice(0, 3), ...result.chartData.slice(-10)];
        return JSON.stringify({
          fonction: f.name,
          unite: result.meta.unit ?? "",
          source: result.meta.source ?? "",
          contexte: {
            annee: result.meta.annee,
            zone: result.meta.zone,
            culture: result.meta.culture,
            indicateur: result.meta.indicateur,
            secteur: result.meta.secteur,
          },
          kpis: result.kpis,
          apercu_donnees: sample,
          nb_points_total: result.chartData.length,
          ...(result.dataByKey
            ? { donnees_par_region: result.dataByKey }
            : {}),
        });
      },
      {
        name: f.name,
        description: `${f.description} Paramètres acceptés : ${f.params}`,
        schema: PARAMS_SCHEMA,
      }
    )
  );
}

// ============================================================
// Tool de RÉPONSE — imposé en fin de boucle (tool_choice forcé)
// pour obtenir la sortie structurée d'affichage.
// ============================================================
const AnswerSchema = z.object({
  intro: z
    .string()
    .describe("Phrase d'introduction (1 phrase) qui annonce la réponse."),
  blocks: z
    .array(
      z.object({
        title: z.string().describe("Titre court du bloc/graphique."),
        dataFunction: z
          .enum(FUNCTION_NAMES)
          .describe("Fonction dont les données nourrissent CE bloc (doit avoir été appelée)."),
        chartType: z
          .enum(CHART_ENUM)
          .describe("Type de graphique pour ce bloc."),
        template: z
          .enum(TEMPLATE_ENUM)
          .describe("Template d'analyse pour ce bloc."),
        interpretation: z
          .string()
          .describe(
            "Analyse rédigée (6 à 10 phrases) exploitant les données RÉELLES vues dans les résultats d'outils : années exactes, valeurs du pic/creux, comparaisons."
          ),
      })
    )
    .describe(
      "Autant de blocs que nécessaire pour répondre (un par série/dimension analysée)."
    ),
});

// ============================================================
// Prompt système de l'agent
// ============================================================
function systemPrompt(forcedLang?: string | null): string {
  const regleLangue = forcedLang
    ? `LANGUE IMPOSÉE : l'utilisateur a sélectionné « ${forcedLang} » — écris impérativement en ${forcedLang} (intro, titres, interpretations), quelle que soit la langue de la question.`
    : `LANGUE : réponds dans la langue de la question de l'utilisateur (français si ambigu ou mixte).`;

  return `Tu es l'assistant IA d'InvestSN, la plateforme d'analyse des données économiques du Sénégal (source : ANSD).

Deux situations :
1. La question porte sur des CHIFFRES réels du Sénégal (PIB, commerce, emploi, agriculture, pêche, mines, inflation, eau, régions...) → APPELLE les tools de données appropriés (1 à 2 appels maximum, les plus pertinents), EXAMINE les résultats renvoyés, puis réponds avec le tool investsn_answer.
2. La question demande une EXPLICATION (définition, méthodologie, notion économique) → n'appelle AUCUN tool et réponds directement en texte (explication pédagogique de 200 à 400 mots, paragraphes et puces si utile, sans inventer de statistiques précises).

Règles :
- ${regleLangue}
- Appelle AUTANT de tools de données que la question l'exige pour une réponse complète (garde la pertinence : chaque appel doit apporter quelque chose).
- Lis attentivement les résultats des tools AVANT de rédiger : tes interpretations doivent citer des valeurs exactes (année du pic, creux, écarts, parts) tirées des données vues — jamais de nombre inventé.
- Si un tool renvoie une erreur ou un résultat vide/insuffisant pour la question, n'en fais PAS un bloc : essaie d'autres paramètres (autre zone, autre produit...), un autre tool, ou explique la limite en texte.
- L'interprétation de chaque bloc doit correspondre aux données que CE bloc affiche (une série = un bloc) : ne raconte pas une comparaison multi-zones/multi-produits que le graphique ne montre pas.
- Les valeurs déjà suffixées (M, K, B, %) sont COMPLÈTES : n'ajoute jamais d'unité derrière (« M millions FCFA » est interdit). « M » = milliards FCFA, « K » = milliers.
- Contexte pays : Sénégal, monnaie franc CFA (FCFA), ANSD = Agence Nationale de la Statistique et de la Démographie, 14 régions.`;
}

// ============================================================
// Boucle agent : outils décidés par le modèle → résultats vus
// par le modèle → réponse structurée forcée (investsn_answer)
// → assemblage des blocs avec les payloads complets collectés.
// ============================================================
const MAX_ROUNDS = 4; // tours d'appels d'outils décidés par le modèle

export async function runAgent(
  prompt: string,
  history: HistoryMsg[] = [],
  forcedLang?: string | null
): Promise<IaResponse> {
  const collected: CollectedPayload[] = [];
  const dataTools = buildDataTools(collected);
  const toolByName = new Map(dataTools.map((t) => [t.name, t]));

  // Plafond de tokens généreux : sans limite de blocs, la réponse
  // structurée finale peut être longue (nombreux blocs détaillés)
  const base = makeLlm({ temperature: 0.3, maxTokens: 6000 });
  // Tool de réponse en tant que VRAI tool LangChain (schéma Zod →
  // JSON Schema correct pour l'API). Jamais exécuté : on lit ses
  // arguments dans le tool_call forcé.
  const answerTool = tool(
    async () => "Réponse enregistrée.",
    {
      name: "investsn_answer",
      description:
        "Rends la réponse finale structurée : intro + 1 ou 2 blocs (graphique + analyse).",
      schema: AnswerSchema,
    }
  );
  // LLM libre : le modèle décide s'il appelle des tools
  const llmAuto = base.bindTools(dataTools);
  // LLM forcé : en fin de boucle, la réponse DOIT passer par le
  // tool investsn_answer (sortie structurée garantie)
  const llmForced = base.bindTools([...dataTools, answerTool], {
    tool_choice: "investsn_answer",
  });

  const messages: BaseMessage[] = [
    new SystemMessage(systemPrompt(forcedLang)),
    ...history.slice(-8).map((m) =>
      m.role === "model" ? new AIMessage(m.text) : new HumanMessage(m.text)
    ),
    new HumanMessage(prompt),
  ];

  // ---- Tour 1 : le modèle choisit ses tools (ou répond direct) ----
  let ai = await llmAuto.invoke(messages);
  messages.push(ai);

  // Réponse directe sans tool → explication conceptuelle
  if (!ai.tool_calls?.length) {
    return {
      type: "concept",
      text: typeof ai.content === "string" ? ai.content : "",
    };
  }

  // ---- Exécution des tools choisis (les résultats sont vus par le modèle) ----
  const executeToolCalls = async (
    msg: Awaited<ReturnType<typeof llmAuto.invoke>>
  ) => {
    for (const call of msg.tool_calls ?? []) {
      const fn = toolByName.get(call.name);
      let output: string;
      if (!fn) {
        output = JSON.stringify({ erreur: `Fonction inconnue : ${call.name}` });
      } else {
        output = await fn.invoke(call.args ?? {});
      }
      messages.push(
        new ToolMessage({ content: output, tool_call_id: call.id ?? "" })
      );
    }
  };

  await executeToolCalls(ai);

  // ---- Tours supplémentaires éventuels (le modèle peut compléter) ----
  for (let round = 1; round < MAX_ROUNDS; round++) {
    ai = await llmAuto.invoke(messages);
    messages.push(ai);
    if (!ai.tool_calls?.length) break; // le modèle a fini d'explorer
    await executeToolCalls(ai);
  }

  // ---- Réponse structurée FORCÉE (le modèle a les résultats sous les yeux) ----
  const forced = await llmForced.invoke(messages);
  const answerCall = forced.tool_calls?.find(
    (c) => c.name === "investsn_answer"
  );
  const parsed = answerCall
    ? AnswerSchema.safeParse(answerCall.args)
    : null;

  if (!parsed?.success) {
    // Le tool forcé a échoué (rare) → le texte libre du modèle fait
    // office de réponse concept honnête
    const fallbackText =
      typeof forced.content === "string" && forced.content.trim()
        ? forced.content
        : "Je n'ai pas pu structurer la réponse à partir des données. Pouvez-vous reformuler ?";
    return { type: "concept", text: fallbackText };
  }

  // ---- Assemblage : blocs du modèle + payloads réels collectés ----
  const blocks: ResponseBlock[] = [];
  for (const b of parsed.data.blocks) {
    // Meilleur résultat pour cette fonction (et non le dernier appel :
    // le modèle peut avoir fait plusieurs essais, dont certains vides)
    const result = bestResult(collected, b.dataFunction);
    if (!result) continue; // bloc sans données → ignoré
    // Bloc à données vides → inaffichable, on ignore (l'analyse du
    // modèle ne doit jamais reposer sur un graphique vide)
    const hasData =
      result.chartData.some((d) =>
        Object.values(d).some((v) => typeof v === "number")
      ) ||
      (result.dataByKey &&
        Object.values(result.dataByKey).some((v) => v !== null));
    if (!hasData) continue;
    const entry = FUNCTION_CATALOG.find((f) => f.name === b.dataFunction)!;

    // Fallbacks d'affichage (compatibilité type de graphique ↔ forme
    // des données réellement renvoyées par la fonction)
    let chartType: ChartType = b.chartType || entry.defaultChart;
    if (chartType === "map" && !result.dataByKey) chartType = "bar_h";
    if (chartType === "pie" && result.chartData.length <= 1) chartType = "bar_h";
    if (
      (chartType === "line" || chartType === "bar" || chartType === "area") &&
      result.chartData.length <= 1
    )
      chartType = "bar_h";
    // Série temporelle ({ mois/annee, valeur }) : bar_h et pie exigent
    // un champ "name" par ligne (classement/répartition) — sans lui le
    // rendu est vide (aucune catégorie). On bascule alors en courbe.
    const first = result.chartData[0];
    const isTimeSeries =
      !!first &&
      !("name" in first) &&
      Object.keys(first).some((k) => k !== "valeur" && k !== "indice" && isNaN(Number(k)));
    if ((chartType === "bar_h" || chartType === "pie") && isTimeSeries) {
      chartType = "line";
    }
    // Barres verticales sur une longue série temporelle = illisible
    // (une barre par mois) → aires
    if (chartType === "bar" && isTimeSeries && result.chartData.length > 24) {
      chartType = "area";
    }

    const template: TemplateType = b.template || entry.defaultTemplate;
    const metrics = computeMetrics(template, result.chartData, result.meta);

    blocks.push({
      title: b.title || entry.name,
      chartType,
      template,
      chartData: result.chartData,
      dataByKey: result.dataByKey,
      kpis: result.kpis,
      metrics,
      interpretation: b.interpretation,
      meta: result.meta,
    });
  }

  if (blocks.length === 0) {
    return {
      type: "concept",
      text: "Je n'ai pas trouvé de données pour répondre à cette demande. Essayez de reformuler votre question, par exemple : « Évolution du PIB », « Top des partenaires commerciaux », « Chômage par région ».",
    };
  }

  return {
    type: "data",
    intro: parsed.data.intro,
    blocks,
  };
}
