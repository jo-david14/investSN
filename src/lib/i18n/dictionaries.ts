// ============================================================
// InvestSN — Dictionnaires i18n (fr / en / zh)
// ------------------------------------------------------------
// Le français est la source de vérité : le type Dict est déduit
// de `fr`, et `en` / `zh` doivent couvrir exactement les mêmes
// clés (vérifié par TypeScript).
// PÉRIMÈTRE : textes structurels de l'interface (navigation,
// titres, boutons, cartes, labels interactifs). Les paragraphes
// d'analyse insérés dans les graphiques (avec chiffres calculés)
// et les libellés issus des données ANSD restent en français.
// ============================================================

export type Lang = "fr" | "en" | "zh";

const fr = {
  nav: {
    regions: "Régions",
    macro: "Macroéconomie",
    climat: "Climat",
    agri: "Agri & Métaux",
    ia: "IA",
    api: "API & R",
    explorer: "Explorer",
    accueil: "Accueil",
    defilez: "Défilez",
  },
  home: {
    badge: "Données officielles ANSD",
    hero1: "L'observatoire numérique du climat des affaires au Sénégal.",
    hero2: "Explorez l'économie sénégalaise à travers les données de l'ANSD.",
    btnExplorer: "Explorer les données",
    btnSavoir: "En savoir plus",
    plateforme: "La plateforme",
    modulesTitle1: "Cinq modules,",
    modulesTitle2: "une seule vision.",
    modulesDesc:
      "InvestSN structure l'information économique du Sénégal en cinq espaces thématiques complémentaires.",
    modules: [
      {
        title: "Infos par régions",
        short: "Carte interactive",
        desc: "Explorez les indicateurs économiques, démographiques et sociaux des 14 régions du Sénégal.",
        stat: "14 régions",
      },
      {
        title: "Cadre Macroéconomique",
        short: "Indicateurs clés",
        desc: "PIB, inflation, emploi, commerce extérieur : les grands équilibres de l'économie sénégalaise.",
        stat: "25+ indicateurs",
      },
      {
        title: "Climat des affaires",
        short: "Environnement entrepreneurial",
        desc: "Fiscalité, pression fiscale et subventions : le cadre qui façonne l'environnement entrepreneurial du Sénégal.",
        stat: "Fiscalité & cadre",
      },
      {
        title: "Agriculture & Métaux",
        short: "Secteurs primaires",
        desc: "Productions agricoles, élevage, pêche et mines : le poumon de l'économie sénégalaise en chiffres.",
        stat: "Secteurs clés",
      },
      {
        title: "Assistant IA",
        short: "Analyse intelligente",
        desc: "Posez vos questions en langage naturel : l'IA répond en graphiques et en explications à partir des données ANSD.",
        stat: "Conversationnel",
      },
      {
        title: "API & Package R",
        short: "Open Data",
        desc: "Une API publique et un package R pour exploiter directement les données officielles.",
        stat: "Pour développeurs",
      },
    ],
    teranga: "Teranga",
    identityTitle1: "Une nation,",
    identityTitle2: "une économie,",
    identityTitle3: "une vision.",
    identityText:
      "Du littoral atlantique aux plaines du Fleuve, en passant par les marchés animés de Dakar — le Sénégal vibre d'une économie riche et diversifiée qu'InvestSN vous invite à explorer.",
    republique: "République du Sénégal",
    ctaTitle: "Prêt à explorer le Sénégal en données ?",
    ctaText:
      "Plongez dans deux décennies de statistiques officielles et transformez la donnée en décision.",
    ctaBtn1: "Commencer",
    ctaBtn2: "Découvrir l'API",
    footerDesc:
      "L'observatoire numérique du climat des affaires au Sénégal, bâti sur les données officielles de l'ANSD.",
    dakar: "Dakar · Sénégal",
    footerModules: "Modules",
    footerAbout: "À propos",
    footerMission: "Notre mission",
    copyright: "Tous droits réservés.",
  },
  macro: {
    eyebrow: "Macroéconomie",
    title1: "Cadre",
    title2: "macroéconomique",
    heroDesc:
      "Les grands équilibres de l'économie sénégalaise : PIB, croissance, commerce extérieur et climat des affaires.",
    sec1Title: "Le pouls de l'économie",
    sec1Desc: "Le PIB, la croissance et les échanges commerciaux du Sénégal.",
    sec2Title: "Structure de l'économie",
    sec2Desc: "Les 27 branches qui composent la valeur ajoutée sénégalaise.",
  },
  regions: {
    title: "Infos par régions",
    sub: "Explorez les données économiques et sociales du Sénégal à travers une carte interactive.",
    datasets: {
      agriculture: "Agriculture",
      emploi: "Emploi & Chômage",
      peche: "Pêche",
    },
    filtres: {
      indicateur: "Indicateur",
      culture: "Culture",
      sexe: "Sexe",
      age: "Âge",
      typePeche: "Type de pêche",
      espece: "Espèce",
      tous: "Tous",
      tousAges: "Tous âges",
      hommes: "Hommes",
      femmes: "Femmes",
      rendement: "Rendement (t/ha)",
      production: "Production (t)",
      superficie: "Superficie (ha)",
      chomage: "Taux de chômage",
      emploi: "Taux d'emploi",
      artisanale: "Pêche artisanale",
      continentale: "Pêche continentale",
    },
    hint: "Cliquez sur une région pour voir le détail.",
    top5: "Top 5 régions",
    aucuneDonnee: "Aucune donnée",
    presentation: "Présentation",
    evolution: "Évolution",
    donneeRecente: "Donnée la plus récente",
    aucuneDonneeFiltre: "Aucune donnée disponible pour ce filtre.",
  },
  climat: {
    eyebrow: "Environnement entrepreneurial",
    title1: "Climat",
    title2: "des affaires",
    heroDesc:
      "Explorez les thématiques qui éclairent le climat des affaires au Sénégal.",
    bloc1Title: "Fiscalité & finances publiques",
    bloc1Desc:
      "Pression fiscale, impôts et subventions, prix et inflation, ressource en eau : les indicateurs du climat des affaires sénégalais.",
    explorer: "Explorer",
    bientot: "Bientôt disponible",
    bientotDesc: "Une nouvelle thématique sera ajoutée ici prochainement.",
  },
  fiscalite: {
    eyebrow: "Climat des affaires",
    title1: "Fiscalité &",
    title2: "finances publiques",
    heroDesc:
      "Pression fiscale, impôts et subventions : le cadre qui façonne l'environnement entrepreneurial du Sénégal.",
    secTitle: "Fiscalité & finances publiques",
    secDesc: "L'État prélève et soutient : tour d'horizon de la fiscalité sénégalaise.",
    prixTitle: "Prix & inflation",
    prixDesc:
      "Côté producteur (IPPI) et côté consommateur (IHPC) : deux regards sur la dynamique des prix.",
    eauTitle: "Ressource eau & utilités",
    eauDesc:
      "Production et ventes de la Sénégalaise des Eaux : un baromètre de la demande économique.",
  },
  agri: {
    eyebrow: "Secteurs primaires",
    title1: "Agriculture",
    title2: "& Métaux",
    heroDesc:
      "Productions agricoles, élevage, pêche et mines : le poumon de l'économie sénégalaise en chiffres.",
    secAgri: "Agriculture",
    secAgriDesc: "Productions horticoles et cultures maraîchères du Sénégal.",
    secElevage: "Élevage",
    secElevageDesc: "Cheptel et productions animales du Sénégal.",
    secPeche: "Pêche",
    secPecheDesc: "Captures halieutiques nationales par type de pêche.",
    secMines: "Mines & Métaux",
    secMinesDesc: "Production minière et extractive du Sénégal.",
    filtres: {
      culture: "Culture",
      indicateur: "Indicateur",
      typePeche: "Type de pêche",
      matiere: "Matière",
      mesure: "Mesure",
      viande: "Production de viande (tonnes)",
      effectifs: "Effectifs du cheptel (nombre)",
      lait: "Production de lait (M FCFA)",
      oeufs: "Œufs de consommation (M unités)",
      volume: "Volume (tonnes/once)",
      valeur: "Valeur (M FCFA)",
    },
  },
  ia: {
    assistant: "Assistant IA",
    emptyTitle: "Posez vos questions sur l'économie du Sénégal",
    emptyDesc: "Je réponds en chiffres (graphiques) ou en explications. Exemples de questions :",
    placeholder: "Ex. Évolution du PIB, chômage par région…",
    disclaimer: "L'IA peut se tromper. Vérifiez les chiffres importants.",
    reste: "restante",
    restes: "restantes",
    question: "question",
    questions: "questions",
    suggestions: [
      "Évolution du PIB du Sénégal",
      "Top des partenaires commerciaux",
      "Taux de chômage par région",
      "Répartition de l'économie par secteur",
      "C'est quoi la pression fiscale ?",
    ],
    limiteTitre: (n: number) => `Limite de ${n} questions atteinte (mode test).`,
    limiteDesc:
      "Cette limite protège la consommation de l'API. Rechargez la page pour relancer une nouvelle session de test.",
  },
  // Gabarits des pages de DONNÉES (macro / fiscalite / agri) :
  // fonctions recevant les valeurs calculées, texte avec **gras**
  // (rendu par <Md>). Les libellés de données ANSD (régions,
  // cultures, branches, pays) restent en français.
  pages: {
    macro: {
      titres: {
        production: "Production nationale",
        croissance: "Une croissance soutenue",
        echanges: "Échanges commerciaux",
        deficit: "Un commerce structurellement déficitaire",
        partenaires: "Partenaires commerciaux",
        mali: "Le Mali, premier client du Sénégal",
        composition: "Composition sectorielle",
        tertiarisee: "Une économie tertiarisée",
        detail: "Détail par branche",
        branches: "Les 27 branches de l'économie",
      },
      kpiPib: (a: number) => `PIB ${a}`,
      kpiBalance: "Balance commerciale",
      kpiCouverture: "Taux de couverture",
      mFcfa: "M FCFA",
      croissance: "croissance",
      pibT1: (a: { annee: number; pib: string; croissance: string; anneePrec: number }) =>
        `En ${a.annee}, le PIB du Sénégal s'élevait à **${a.pib} millions de FCFA** (prix constants 2014), soit une croissance de **+${a.croissance}%** par rapport à ${a.anneePrec}.`,
      pibT2: (a: { debut: number; fin: number; evol: string; pibDebut: string; pibFin: string }) =>
        `Sur la période ${a.debut}-${a.fin}, l'économie sénégalaise a progressé de **${a.evol}%**, passant de ${a.pibDebut} à ${a.pibFin} millions de FCFA en valeur constante.`,
      comT1: (a: { annee: number; exp: string; imp: string }) =>
        `En ${a.annee}, le Sénégal a exporté pour **${a.exp} M FCFA** et importé pour **${a.imp} M FCFA**.`,
      comT2: (a: { deficit: string; couverture: number }) =>
        `La balance commerciale affiche donc un déficit de **${a.deficit} M FCFA**, avec un taux de couverture de seulement **${a.couverture}%** — les exportations ne couvrent qu'en partie les importations.`,
      paysT1: (a: { annee: number; pays: string; montant: string }) =>
        `Les principaux partenaires à l'exportation du Sénégal reflètent à la fois son ancrage sous-régional et ses liens historiques. Le **${a.pays}** arrive en tête avec **${a.montant} M FCFA** d'achats en ${a.annee}.`,
      paysT2:
        "Les trois premiers partenaires captent à eux seuls une part significative des exportations sénégalaises, illustrant une concentration des débouchés.",
      sectT1: (a: { part: string }) =>
        `Le secteur tertiaire (services, commerce, finance, transports) domine l'économie sénégalaise avec **${a.part}%** de la valeur ajoutée.`,
      sectT2: (a: { sec: string; pri: string }) =>
        `Le secteur secondaire (industries, construction, énergie) représente **${a.sec}%**, tandis que le secteur primaire (agriculture, élevage, pêche) contribue à hauteur de **${a.pri}%**.`,
      sectNote:
        "Cette structure reflète la transition d'une économie traditionnellement agricole vers une économie de services.",
      brT1: (a: { branche: string; va: string; part: string }) =>
        `Le **${a.branche}** est la branche la plus importante, avec **${a.va} M FCFA** de valeur ajoutée (**${a.part}%** du total).`,
      brT2: (a: { b2: string; p2: string; b3: string; p3: string }) =>
        `Viennent ensuite **${a.b2} (${a.p2}%)** et **${a.b3} (${a.p3}%)**.`,
      brNote: (a: { concentration: string }) =>
        `Les 5 premières branches concentrent **${a.concentration}%** de la valeur ajoutée nationale.`,
      series: { pib: "PIB", exports: "Exportations", imports: "Importations", va: "VA" },
    },
    fiscalite: {
      titres: {
        moderation: "Une pression fiscale modérée",
        prelevements: "Prélèvements & soutiens",
        impotsSubventions: "Impôts et subventions sur la période",
        ippi: "La pression sur les coûts industriels",
        ihpc: "Le pouvoir d'achat sous tension",
        eau: "Une demande en eau révélatrice de l'activité",
      },
      kpiPression: (a: number) => `Pression fiscale ${a}`,
      kpiImpots: "Impôts sur produits",
      kpiSubventions: "Subventions",
      kpiPartSub: "Part subventions / impôts",
      subPib: "du PIB",
      soutien: "soutien ciblé",
      depuis: (a: number | string) => `depuis ${a}`,
      fisT1: (a: { annee: number; impots: string; pression: string }) =>
        `En ${a.annee}, les impôts sur les produits représentaient **${a.impots} M FCFA**, soit un taux de pression fiscale de **${a.pression}%** du PIB.`,
      fisT2: (a: { subventions: string; ratio: string }) =>
        `Les subventions aux produits, qui soutiennent certains secteurs stratégiques, s'élèvent à **${a.subventions} M FCFA** (${a.ratio}% des impôts perçus).`,
      impotsT1: (a: { impots: string; annee: number }) =>
        `Sur l'ensemble de la période, les impôts sur les produits ont progressé pour atteindre **${a.impots} M FCFA** en ${a.annee}.`,
      impotsT2: (a: { subventions: string }) =>
        `Dans le même temps, les subventions ont accompagné certains secteurs (agriculture, énergie) à hauteur de **${a.subventions} M FCFA**, soit un effort de soutien public significatif.`,
      ippiT1:
        "L'**IPPI** mesure l'évolution des prix à la production industrielle. **Comparez plusieurs secteurs** en cliquant sur les pastilles : alimentaire, chimie, hydrocarbures, métallurgie, électricité… Une courbe qui monte traduit une pression sur les coûts qui se répercute souvent sur les prix de vente.",
      ippiT2: "Données nationales, base 100 (la pointillée marque la base).",
      ihpcT1:
        "L'**IHPC** mesure l'inflation ressentie par les consommateurs. Croisez une **zone** et un **poste de dépense** (alimentation, transport, logement…) pour voir comment les prix évoluent dans le temps.",
      ihpcT2: "Indice base 100 — la courbe montre l'inflation sur 12 mois (glissement annuel).",
      eauT1:
        "La production et les ventes d'eau par région et par **catégorie d'abonné** reflètent l'activité économique locale. Les **« grands consommateurs »** (industries, commerce) en sont un bon proxy : leur consommation suit la conjoncture.",
      eauT2: "Volumes annuels en m³, source SENEAU.",
      series: { impots: "Impôts", subventions: "Subventions", pression: "Pression fiscale (%)" },
    },
    agri: {
      titres: {
        parCulture: "Production par culture",
        principales: "Les principales cultures du Sénégal",
        classement: "Classement",
        animales: "Productions animales",
        halieutiques: "Captures halieutiques",
        pilier: "La pêche artisanale, pilier du secteur",
        repartition: "Répartition",
        miniere: "Production minière",
        matieres: "Les matières les plus produites",
        gaz: "Production de gaz naturel",
      },
      titreCulture: (a: string) => `Évolution de la production de ${a}`,
      titrePeche: (a: string) => `Évolution des captures — ${a}`,
      titreMine: (a: string) => `Production de ${a}`,
      elevTitre: {
        Viande: "Production de viande",
        Effectifs: "Effectifs du cheptel",
        Lait: "Production de lait",
        "Œufs": "Œufs de consommation",
      } as Record<string, string>,
      elevDesc: {
        Effectifs: "Les effectifs du cheptel sénégalais par espèce, exprimés en nombre de têtes.",
        Viande: "La production nationale de viande par espèce, en tonnes.",
        Lait: "La production de lait exprimée en millions de FCFA.",
        "Œufs": "La quantité d'œufs de consommation en millions d'unités.",
      } as Record<string, string>,
      unite: "Unité",
      agriT1: (a: { annee: number; culture: string; valeur: string }) =>
        `En ${a.annee}, la production nationale de **${a.culture}** s'élevait à **${a.valeur} tonnes**.`,
      agriT2: (a: { debut: number; vDebut: string; fin: number; vFin: string }) =>
        `Sur la période ${a.debut}-${a.fin}, la production est passée de ${a.vDebut} à ${a.vFin} tonnes.`,
      topT1: (a: { culture: string; valeur: string; annee: number | string }) =>
        `La culture dominante est **${a.culture}** avec **${a.valeur} tonnes** produites en ${a.annee}.`,
      topT2: (a: { total: string }) =>
        `Les trois premières cultures totalisent **${a.total} tonnes**, soit la majorité de la production horticole nationale.`,
      pecheT1: (a: { annee: number; type: string; valeur: string }) =>
        `En ${a.annee}, les captures totales de **${a.type}** s'élevaient à **${a.valeur} tonnes**.`,
      pecheT2:
        "La pêche artisanale reste le pilier du secteur halieutique sénégalais, devant la pêche industrielle et continentale.",
      repT1:
        "La pêche artisanale représente la part dominante des captures nationales, très loin devant la pêche industrielle et continentale.",
      repT2:
        "Cette structure souligne l'importance des communautés de pêcheurs traditionnels dans l'économie bleue sénégalaise.",
      mineT1: (a: { annee: number; matiere: string; valeur: string; unite: string; mesure: string }) =>
        `En ${a.annee}, la production de **${a.matiere}** s'élevait à **${a.valeur} ${a.unite}** (${a.mesure}).`,
      topMineT1: (a: { matiere: string; valeur: string }) =>
        `La matière première la plus valorisée est **${a.matiere}** avec **${a.valeur} millions FCFA** de production.`,
      topMineT2:
        "Le secteur minier sénégalais est dominé par les phosphates, l'or et les matériaux de construction.",
      gazT1: (a: { valeur: string; annee: number }) =>
        `La production de gaz naturel s'élève à **${a.valeur}** (cumul annuel) en ${a.annee}.`,
      gazT2: "Données agrégées à partir des relevés mensuels.",
      series: { production: "Production", captures: "Captures" },
    },
  },
};

export type Dict = typeof fr;

const en: Dict = {
  nav: {
    regions: "Regions",
    macro: "Macroeconomics",
    climat: "Business",
    agri: "Agri & Metals",
    ia: "AI",
    api: "API & R",
    explorer: "Explore",
    accueil: "Home",
    defilez: "Scroll",
  },
  home: {
    badge: "Official ANSD data",
    hero1: "The digital observatory of Senegal's business climate.",
    hero2: "Explore the Senegalese economy through ANSD data.",
    btnExplorer: "Explore the data",
    btnSavoir: "Learn more",
    plateforme: "The platform",
    modulesTitle1: "Five modules,",
    modulesTitle2: "one vision.",
    modulesDesc:
      "InvestSN structures Senegal's economic information into five complementary thematic spaces.",
    modules: [
      {
        title: "Insights by region",
        short: "Interactive map",
        desc: "Explore the economic, demographic and social indicators of Senegal's 14 regions.",
        stat: "14 regions",
      },
      {
        title: "Macroeconomic Framework",
        short: "Key indicators",
        desc: "GDP, inflation, employment, foreign trade: the broad balances of the Senegalese economy.",
        stat: "25+ indicators",
      },
      {
        title: "Business climate",
        short: "Entrepreneurial environment",
        desc: "Taxation, tax pressure and subsidies: the framework shaping Senegal's entrepreneurial environment.",
        stat: "Tax & framework",
      },
      {
        title: "Agriculture & Metals",
        short: "Primary sectors",
        desc: "Agricultural output, livestock, fisheries and mining: the heartbeat of the Senegalese economy in numbers.",
        stat: "Key sectors",
      },
      {
        title: "AI Assistant",
        short: "Smart analysis",
        desc: "Ask questions in plain language: the AI answers with charts and explanations based on ANSD data.",
        stat: "Conversational",
      },
      {
        title: "API & R Package",
        short: "Open Data",
        desc: "A public API and an R package to use the official data directly.",
        stat: "For developers",
      },
    ],
    teranga: "Teranga",
    identityTitle1: "One nation,",
    identityTitle2: "one economy,",
    identityTitle3: "one vision.",
    identityText:
      "From the Atlantic coast to the River's plains, through Dakar's bustling markets — Senegal pulses with a rich and diverse economy that InvestSN invites you to explore.",
    republique: "Republic of Senegal",
    ctaTitle: "Ready to explore Senegal in data?",
    ctaText:
      "Dive into two decades of official statistics and turn data into decisions.",
    ctaBtn1: "Get started",
    ctaBtn2: "Discover the API",
    footerDesc:
      "The digital observatory of Senegal's business climate, built on official ANSD data.",
    dakar: "Dakar · Senegal",
    footerModules: "Modules",
    footerAbout: "About",
    footerMission: "Our mission",
    copyright: "All rights reserved.",
  },
  macro: {
    eyebrow: "Macroeconomics",
    title1: "Macroeconomic",
    title2: "framework",
    heroDesc:
      "The broad balances of the Senegalese economy: GDP, growth, foreign trade and business climate.",
    sec1Title: "The pulse of the economy",
    sec1Desc: "Senegal's GDP, growth and trade exchanges.",
    sec2Title: "Structure of the economy",
    sec2Desc: "The 27 branches that make up Senegal's value added.",
  },
  regions: {
    title: "Insights by region",
    sub: "Explore Senegal's economic and social data through an interactive map.",
    datasets: {
      agriculture: "Agriculture",
      emploi: "Employment & Unemployment",
      peche: "Fisheries",
    },
    filtres: {
      indicateur: "Indicator",
      culture: "Crop",
      sexe: "Gender",
      age: "Age",
      typePeche: "Fishing type",
      espece: "Species",
      tous: "All",
      tousAges: "All ages",
      hommes: "Men",
      femmes: "Women",
      rendement: "Yield (t/ha)",
      production: "Production (t)",
      superficie: "Area (ha)",
      chomage: "Unemployment rate",
      emploi: "Employment rate",
      artisanale: "Artisanal fishing",
      continentale: "Inland fishing",
    },
    hint: "Click on a region to see details.",
    top5: "Top 5 regions",
    aucuneDonnee: "No data",
    presentation: "Overview",
    evolution: "Trend",
    donneeRecente: "Most recent data",
    aucuneDonneeFiltre: "No data available for this filter.",
  },
  climat: {
    eyebrow: "Entrepreneurial environment",
    title1: "Business",
    title2: "climate",
    heroDesc: "Explore the themes that shed light on Senegal's business climate.",
    bloc1Title: "Taxation & public finances",
    bloc1Desc:
      "Tax pressure, taxes and subsidies, prices and inflation, water resources: the indicators of Senegal's business climate.",
    explorer: "Explore",
    bientot: "Coming soon",
    bientotDesc: "A new theme will be added here soon.",
  },
  fiscalite: {
    eyebrow: "Business climate",
    title1: "Taxation &",
    title2: "public finances",
    heroDesc:
      "Tax pressure, taxes and subsidies: the framework shaping Senegal's entrepreneurial environment.",
    secTitle: "Taxation & public finances",
    secDesc: "The state collects and supports: an overview of Senegalese taxation.",
    prixTitle: "Prices & inflation",
    prixDesc:
      "Producer side (IPPI) and consumer side (IHPC): two views on price dynamics.",
    eauTitle: "Water resources & utilities",
    eauDesc:
      "Production and sales of the Senegalese Water Company: a barometer of economic demand.",
  },
  agri: {
    eyebrow: "Primary sectors",
    title1: "Agriculture",
    title2: "& Metals",
    heroDesc:
      "Agricultural output, livestock, fisheries and mining: the heartbeat of the Senegalese economy in numbers.",
    secAgri: "Agriculture",
    secAgriDesc: "Horticultural and market-garden production of Senegal.",
    secElevage: "Livestock",
    secElevageDesc: "Senegal's herd and animal production.",
    secPeche: "Fisheries",
    secPecheDesc: "National catches by fishing type.",
    secMines: "Mines & Metals",
    secMinesDesc: "Senegal's mining and extractive production.",
    filtres: {
      culture: "Crop",
      indicateur: "Indicator",
      typePeche: "Fishing type",
      matiere: "Material",
      mesure: "Measure",
      viande: "Meat production (tonnes)",
      effectifs: "Herd size (number)",
      lait: "Milk production (M FCFA)",
      oeufs: "Eggs for consumption (M units)",
      volume: "Volume (tonnes/ounce)",
      valeur: "Value (M FCFA)",
    },
  },
  ia: {
    assistant: "AI Assistant",
    emptyTitle: "Ask your questions about Senegal's economy",
    emptyDesc: "I answer with numbers (charts) or explanations. Sample questions:",
    placeholder: "E.g. GDP trend, unemployment by region…",
    disclaimer: "AI can make mistakes. Verify important figures.",
    reste: "left",
    restes: "left",
    question: "question",
    questions: "questions",
    suggestions: [
      "Senegal's GDP trend",
      "Top trading partners",
      "Unemployment rate by region",
      "Economy breakdown by sector",
      "What is tax pressure?",
    ],
    limiteTitre: (n: number) => `Limit of ${n} questions reached (test mode).`,
    limiteDesc:
      "This limit protects API consumption. Reload the page to start a new test session.",
  },
  pages: {
    macro: {
      titres: {
        production: "National output",
        croissance: "Sustained growth",
        echanges: "Trade exchanges",
        deficit: "A structurally deficit trade balance",
        partenaires: "Trading partners",
        mali: "Mali, Senegal's leading customer",
        composition: "Sectoral composition",
        tertiarisee: "A service-driven economy",
        detail: "Breakdown by branch",
        branches: "The 27 branches of the economy",
      },
      kpiPib: (a: number) => `GDP ${a}`,
      kpiBalance: "Trade balance",
      kpiCouverture: "Coverage rate",
      mFcfa: "M FCFA",
      croissance: "growth",
      pibT1: (a: { annee: number; pib: string; croissance: string; anneePrec: number }) =>
        `In ${a.annee}, Senegal's GDP stood at **${a.pib} million FCFA** (constant 2014 prices), a growth of **+${a.croissance}%** over ${a.anneePrec}.`,
      pibT2: (a: { debut: number; fin: number; evol: string; pibDebut: string; pibFin: string }) =>
        `Over the ${a.debut}-${a.fin} period, the Senegalese economy grew by **${a.evol}%**, rising from ${a.pibDebut} to ${a.pibFin} million FCFA in constant value.`,
      comT1: (a: { annee: number; exp: string; imp: string }) =>
        `In ${a.annee}, Senegal exported **${a.exp} M FCFA** worth of goods and imported **${a.imp} M FCFA**.`,
      comT2: (a: { deficit: string; couverture: number }) =>
        `The trade balance therefore shows a deficit of **${a.deficit} M FCFA**, with a coverage rate of only **${a.couverture}%** — exports only partly cover imports.`,
      paysT1: (a: { annee: number; pays: string; montant: string }) =>
        `Senegal's main export partners reflect both its regional anchoring and historical ties. **${a.pays}** leads with **${a.montant} M FCFA** of purchases in ${a.annee}.`,
      paysT2:
        "The top three partners alone capture a significant share of Senegalese exports, illustrating concentrated outlets.",
      sectT1: (a: { part: string }) =>
        `The tertiary sector (services, trade, finance, transport) dominates the Senegalese economy with **${a.part}%** of value added.`,
      sectT2: (a: { sec: string; pri: string }) =>
        `The secondary sector (industry, construction, energy) accounts for **${a.sec}%**, while the primary sector (agriculture, livestock, fisheries) contributes **${a.pri}%**.`,
      sectNote:
        "This structure reflects the transition from a traditionally agricultural economy to a service economy.",
      brT1: (a: { branche: string; va: string; part: string }) =>
        `**${a.branche}** is the largest branch, with **${a.va} M FCFA** of value added (**${a.part}%** of the total).`,
      brT2: (a: { b2: string; p2: string; b3: string; p3: string }) =>
        `It is followed by **${a.b2} (${a.p2}%)** and **${a.b3} (${a.p3}%)**.`,
      brNote: (a: { concentration: string }) =>
        `The top 5 branches concentrate **${a.concentration}%** of national value added.`,
      series: { pib: "GDP", exports: "Exports", imports: "Imports", va: "VA" },
    },
    fiscalite: {
      titres: {
        moderation: "A moderate tax pressure",
        prelevements: "Levies & support",
        impotsSubventions: "Taxes and subsidies over the period",
        ippi: "Pressure on industrial costs",
        ihpc: "Purchasing power under strain",
        eau: "Water demand as an activity signal",
      },
      kpiPression: (a: number) => `Tax pressure ${a}`,
      kpiImpots: "Taxes on products",
      kpiSubventions: "Subsidies",
      kpiPartSub: "Subsidies / taxes share",
      subPib: "of GDP",
      soutien: "targeted support",
      depuis: (a: number | string) => `since ${a}`,
      fisT1: (a: { annee: number; impots: string; pression: string }) =>
        `In ${a.annee}, taxes on products amounted to **${a.impots} M FCFA**, a tax pressure rate of **${a.pression}%** of GDP.`,
      fisT2: (a: { subventions: string; ratio: string }) =>
        `Product subsidies, which support strategic sectors, total **${a.subventions} M FCFA** (${a.ratio}% of taxes collected).`,
      impotsT1: (a: { impots: string; annee: number }) =>
        `Over the whole period, taxes on products grew to reach **${a.impots} M FCFA** in ${a.annee}.`,
      impotsT2: (a: { subventions: string }) =>
        `Over the same period, subsidies supported certain sectors (agriculture, energy) to the tune of **${a.subventions} M FCFA**, a significant public support effort.`,
      ippiT1:
        "The **IPPI** tracks producer price trends in industry. **Compare several sectors** by clicking the chips: food, chemicals, hydrocarbons, metallurgy, electricity… A rising curve signals cost pressure that often feeds into selling prices.",
      ippiT2: "National data, base 100 (the dashed line marks the base).",
      ihpcT1:
        "The **IHPC** measures inflation as felt by consumers. Combine an **area** and a **spending category** (food, transport, housing…) to see how prices evolve over time.",
      ihpcT2: "Base 100 index — the curve shows 12-month inflation (year-on-year).",
      eauT1:
        "Water production and sales by region and **customer category** mirror local economic activity. **“Large consumers”** (industry, trade) are a good proxy: their consumption follows the business cycle.",
      eauT2: "Annual volumes in m³, source SENEAU.",
      series: { impots: "Taxes", subventions: "Subsidies", pression: "Tax pressure (%)" },
    },
    agri: {
      titres: {
        parCulture: "Production by crop",
        principales: "Senegal's main crops",
        classement: "Ranking",
        animales: "Animal production",
        halieutiques: "Fish catches",
        pilier: "Artisanal fishing, the sector's backbone",
        repartition: "Breakdown",
        miniere: "Mining production",
        matieres: "Most produced materials",
        gaz: "Natural gas production",
      },
      titreCulture: (a: string) => `Production trend for ${a}`,
      titrePeche: (a: string) => `Catch trend — ${a}`,
      titreMine: (a: string) => `Production of ${a}`,
      elevTitre: {
        Viande: "Meat production",
        Effectifs: "Herd size",
        Lait: "Milk production",
        "Œufs": "Eggs for consumption",
      } as Record<string, string>,
      elevDesc: {
        Effectifs: "Senegal's herd by species, expressed in headcount.",
        Viande: "National meat production by species, in tonnes.",
        Lait: "Milk production expressed in millions of FCFA.",
        "Œufs": "Quantity of eggs for consumption in millions of units.",
      } as Record<string, string>,
      unite: "Unit",
      agriT1: (a: { annee: number; culture: string; valeur: string }) =>
        `In ${a.annee}, national production of **${a.culture}** reached **${a.valeur} tonnes**.`,
      agriT2: (a: { debut: number; vDebut: string; fin: number; vFin: string }) =>
        `Over the ${a.debut}-${a.fin} period, production went from ${a.vDebut} to ${a.vFin} tonnes.`,
      topT1: (a: { culture: string; valeur: string; annee: number | string }) =>
        `The dominant crop is **${a.culture}** with **${a.valeur} tonnes** produced in ${a.annee}.`,
      topT2: (a: { total: string }) =>
        `The top three crops total **${a.total} tonnes**, the majority of national horticultural output.`,
      pecheT1: (a: { annee: number; type: string; valeur: string }) =>
        `In ${a.annee}, total catches of **${a.type}** amounted to **${a.valeur} tonnes**.`,
      pecheT2:
        "Artisanal fishing remains the backbone of the Senegalese fisheries sector, ahead of industrial and inland fishing.",
      repT1:
        "Artisanal fishing accounts for the dominant share of national catches, far ahead of industrial and inland fishing.",
      repT2:
        "This structure highlights the importance of traditional fishing communities in Senegal's blue economy.",
      mineT1: (a: { annee: number; matiere: string; valeur: string; unite: string; mesure: string }) =>
        `In ${a.annee}, production of **${a.matiere}** stood at **${a.valeur} ${a.unite}** (${a.mesure}).`,
      topMineT1: (a: { matiere: string; valeur: string }) =>
        `The most valuable raw material is **${a.matiere}** with **${a.valeur} million FCFA** of production.`,
      topMineT2:
        "The Senegalese mining sector is dominated by phosphates, gold and construction materials.",
      gazT1: (a: { valeur: string; annee: number }) =>
        `Natural gas production stands at **${a.valeur}** (annual total) in ${a.annee}.`,
      gazT2: "Data aggregated from monthly readings.",
      series: { production: "Production", captures: "Catches" },
    },
  },
};

const zh: Dict = {
  nav: {
    regions: "各大区",
    macro: "宏观经济",
    climat: "营商环境",
    agri: "农业与矿业",
    ia: "人工智能",
    api: "API 与 R",
    explorer: "探索",
    accueil: "首页",
    defilez: "向下滚动",
  },
  home: {
    badge: "ANSD 官方数据",
    hero1: "塞内加尔营商环境的数字化观察站。",
    hero2: "通过 ANSD 数据探索塞内加尔经济。",
    btnExplorer: "探索数据",
    btnSavoir: "了解更多",
    plateforme: "平台概览",
    modulesTitle1: "五大模块，",
    modulesTitle2: "统一视野。",
    modulesDesc: "InvestSN 将塞内加尔的经济信息划分为五个互补的主题板块。",
    modules: [
      {
        title: "大区数据",
        short: "交互式地图",
        desc: "探索塞内加尔 14 个大区的经济、人口与社会指标。",
        stat: "14 个大区",
      },
      {
        title: "宏观经济框架",
        short: "关键指标",
        desc: "GDP、通胀、就业、对外贸易：塞内加尔经济的总体平衡。",
        stat: "25+ 项指标",
      },
      {
        title: "营商环境",
        short: "创业环境",
        desc: "税收、税负与补贴：塑造塞内加尔创业环境的政策框架。",
        stat: "税收与框架",
      },
      {
        title: "农业与矿业",
        short: "第一产业",
        desc: "农业产量、畜牧业、渔业与采矿：以数字呈现塞内加尔经济的命脉。",
        stat: "核心产业",
      },
      {
        title: "智能助手",
        short: "智能分析",
        desc: "用自然语言提问：AI 基于 ANSD 数据以图表和解释作答。",
        stat: "对话式",
      },
      {
        title: "API 与 R 工具包",
        short: "开放数据",
        desc: "公开 API 与 R 工具包，直接调用官方数据。",
        stat: "开发者专属",
      },
    ],
    teranga: "好客之道",
    identityTitle1: "一个国家，",
    identityTitle2: "一种经济，",
    identityTitle3: "一个愿景。",
    identityText:
      "从大西洋海岸到塞内加尔河平原，再到达喀尔热闹的集市——塞内加尔洋溢着丰富多元的经济活力，InvestSN 邀您共同探索。",
    republique: "塞内加尔共和国",
    ctaTitle: "准备好用数据探索塞内加尔了吗？",
    ctaText: "深入二十年的官方统计数据，让数据驱动决策。",
    ctaBtn1: "开始使用",
    ctaBtn2: "了解 API",
    footerDesc: "基于 ANSD 官方数据构建的塞内加尔营商环境数字化观察站。",
    dakar: "达喀尔 · 塞内加尔",
    footerModules: "功能模块",
    footerAbout: "关于",
    footerMission: "我们的使命",
    copyright: "保留所有权利。",
  },
  macro: {
    eyebrow: "宏观经济",
    title1: "宏观经济",
    title2: "框架",
    heroDesc: "塞内加尔经济的总体平衡：GDP、增长、对外贸易与营商环境。",
    sec1Title: "经济脉搏",
    sec1Desc: "塞内加尔的 GDP、增长与贸易往来。",
    sec2Title: "经济结构",
    sec2Desc: "构成塞内加尔增加值的 27 个行业。",
  },
  regions: {
    title: "大区数据",
    sub: "通过交互式地图探索塞内加尔的经济与社会数据。",
    datasets: {
      agriculture: "农业",
      emploi: "就业与失业",
      peche: "渔业",
    },
    filtres: {
      indicateur: "指标",
      culture: "作物",
      sexe: "性别",
      age: "年龄",
      typePeche: "渔业类型",
      espece: "鱼种",
      tous: "全部",
      tousAges: "全部年龄",
      hommes: "男性",
      femmes: "女性",
      rendement: "单产（吨/公顷）",
      production: "产量（吨）",
      superficie: "面积（公顷）",
      chomage: "失业率",
      emploi: "就业率",
      artisanale: "手工捕鱼",
      continentale: "内陆捕鱼",
    },
    hint: "点击大区查看详情。",
    top5: "前五大区",
    aucuneDonnee: "暂无数据",
    presentation: "概况",
    evolution: "趋势",
    donneeRecente: "最新数据",
    aucuneDonneeFiltre: "该筛选条件下暂无数据。",
  },
  climat: {
    eyebrow: "创业环境",
    title1: "营商",
    title2: "环境",
    heroDesc: "探索揭示塞内加尔营商环境的各个主题。",
    bloc1Title: "税收与公共财政",
    bloc1Desc: "税负、税收与补贴、物价与通胀、水资源：塞内加尔营商环境的核心指标。",
    explorer: "探索",
    bientot: "敬请期待",
    bientotDesc: "新主题即将上线。",
  },
  fiscalite: {
    eyebrow: "营商环境",
    title1: "税收与",
    title2: "公共财政",
    heroDesc: "税负、税收与补贴：塑造塞内加尔创业环境的政策框架。",
    secTitle: "税收与公共财政",
    secDesc: "国家征税与扶持：塞内加尔税收制度概览。",
    prixTitle: "物价与通胀",
    prixDesc: "生产者价格（IPPI）与消费者价格（IHPC）：解读价格动态的两个视角。",
    eauTitle: "水资源与公用事业",
    eauDesc: "塞内加尔自来水公司的产量与销量：经济需求的晴雨表。",
  },
  agri: {
    eyebrow: "第一产业",
    title1: "农业",
    title2: "与矿业",
    heroDesc: "农业产量、畜牧业、渔业与采矿：以数字呈现塞内加尔经济的命脉。",
    secAgri: "农业",
    secAgriDesc: "塞内加尔的园艺与蔬菜生产。",
    secElevage: "畜牧业",
    secElevageDesc: "塞内加尔的牲畜存栏与畜产品。",
    secPeche: "渔业",
    secPecheDesc: "按渔业类型统计的全国捕捞量。",
    secMines: "矿业与金属",
    secMinesDesc: "塞内加尔的采矿与开采生产。",
    filtres: {
      culture: "作物",
      indicateur: "指标",
      typePeche: "渔业类型",
      matiere: "矿产品",
      mesure: "计量",
      viande: "肉类产量（吨）",
      effectifs: "牲畜存栏（头）",
      lait: "牛奶产量（百万西非法郎）",
      oeufs: "食用鸡蛋（百万枚）",
      volume: "数量（吨/盎司）",
      valeur: "产值（百万西非法郎）",
    },
  },
  ia: {
    assistant: "智能助手",
    emptyTitle: "提出您关于塞内加尔经济的问题",
    emptyDesc: "我可以用数字（图表）或文字解释来回答。示例问题：",
    placeholder: "例如：GDP 走势、各大区失业率……",
    disclaimer: "AI 可能出错，请核实重要数据。",
    reste: "剩余",
    restes: "剩余",
    question: "个问题",
    questions: "个问题",
    suggestions: [
      "塞内加尔 GDP 走势",
      "主要贸易伙伴",
      "各大区失业率",
      "经济行业构成",
      "什么是税负？",
    ],
    limiteTitre: (n: number) => `已达到 ${n} 个问题的限制（测试模式）。`,
    limiteDesc: "该限制用于控制 API 消耗。刷新页面即可开始新的测试。",
  },
  pages: {
    macro: {
      titres: {
        production: "国内生产",
        croissance: "持续增长",
        echanges: "贸易往来",
        deficit: "结构性贸易逆差",
        partenaires: "贸易伙伴",
        mali: "马里：塞内加尔第一大客户",
        composition: "行业构成",
        tertiarisee: "以服务业为主导的经济",
        detail: "分行业详情",
        branches: "经济的 27 个行业",
      },
      kpiPib: (a: number) => `${a} 年 GDP`,
      kpiBalance: "贸易差额",
      kpiCouverture: "覆盖率",
      mFcfa: "百万西非法郎",
      croissance: "增长",
      pibT1: (a: { annee: number; pib: string; croissance: string; anneePrec: number }) =>
        `${a.annee} 年，塞内加尔 GDP 达 **${a.pib} 百万西非法郎**（2014 年不变价），较 ${a.anneePrec} 年增长 **+${a.croissance}%**。`,
      pibT2: (a: { debut: number; fin: number; evol: string; pibDebut: string; pibFin: string }) =>
        `${a.debut}-${a.fin} 年间，塞内加尔经济增长了 **${a.evol}%**，按不变价值从 ${a.pibDebut} 增至 ${a.pibFin} 百万西非法郎。`,
      comT1: (a: { annee: number; exp: string; imp: string }) =>
        `${a.annee} 年，塞内加尔出口额为 **${a.exp} 百万西非法郎**，进口额为 **${a.imp} 百万西非法郎**。`,
      comT2: (a: { deficit: string; couverture: number }) =>
        `贸易差额因此出现 **${a.deficit} 百万西非法郎** 的逆差，覆盖率仅为 **${a.couverture}%**——出口只能部分覆盖进口。`,
      paysT1: (a: { annee: number; pays: string; montant: string }) =>
        `塞内加尔的主要出口伙伴既体现了其区域定位，也反映了历史联系。**${a.pays}** 位居第一，${a.annee} 年采购额达 **${a.montant} 百万西非法郎**。`,
      paysT2: "仅前三大伙伴就占据了塞内加尔出口的显著份额，反映出出口市场的集中性。",
      sectT1: (a: { part: string }) =>
        `第三产业（服务业、商业、金融、运输）以 **${a.part}%** 的增加值主导塞内加尔经济。`,
      sectT2: (a: { sec: string; pri: string }) =>
        `第二产业（工业、建筑、能源）占 **${a.sec}%**，第一产业（农业、畜牧、渔业）贡献 **${a.pri}%**。`,
      sectNote: "这一结构反映了从传统农业经济向服务经济的转型。",
      brT1: (a: { branche: string; va: string; part: string }) =>
        `**${a.branche}** 是最大的行业，增加值为 **${a.va} 百万西非法郎**（占总量的 **${a.part}%**）。`,
      brT2: (a: { b2: string; p2: string; b3: string; p3: string }) =>
        `其次是 **${a.b2}（${a.p2}%）** 和 **${a.b3}（${a.p3}%）**。`,
      brNote: (a: { concentration: string }) =>
        `前五大行业集中了全国增加值的 **${a.concentration}%**。`,
      series: { pib: "GDP", exports: "出口", imports: "进口", va: "增加值" },
    },
    fiscalite: {
      titres: {
        moderation: "温和的税收负担",
        prelevements: "征税与扶持",
        impotsSubventions: "各年度税收与补贴",
        ippi: "工业成本压力",
        ihpc: "承压的购买力",
        eau: "反映经济活动的用水需求",
      },
      kpiPression: (a: number) => `${a} 年税收负担`,
      kpiImpots: "产品税收",
      kpiSubventions: "补贴",
      kpiPartSub: "补贴/税收比",
      subPib: "占 GDP",
      soutien: "定向扶持",
      depuis: (a: number | string) => `自 ${a} 年起`,
      fisT1: (a: { annee: number; impots: string; pression: string }) =>
        `${a.annee} 年，产品税收达 **${a.impots} 百万西非法郎**，税收负担率为 GDP 的 **${a.pression}%**。`,
      fisT2: (a: { subventions: string; ratio: string }) =>
        `扶持部分战略行业的产品补贴达 **${a.subventions} 百万西非法郎**（占税收收入的 ${a.ratio}%）。`,
      impotsT1: (a: { impots: string; annee: number }) =>
        `纵观整个时期，产品税收持续增长，${a.annee} 年达到 **${a.impots} 百万西非法郎**。`,
      impotsT2: (a: { subventions: string }) =>
        `同期，补贴以 **${a.subventions} 百万西非法郎** 的规模扶持了农业、能源等行业，体现了显著的公共扶持力度。`,
      ippiT1:
        "**IPPI**（工业生产者价格指数）衡量工业品出厂价格的变动。点击标签可**对比多个行业**：食品、化工、碳氢化合物、冶金、电力……曲线上升意味着成本压力，通常传导至销售价格。",
      ippiT2: "全国数据，基期 100（虚线为基准线）。",
      ihpcT1:
        "**IHPC**（居民消费价格调和指数）衡量消费者感受到的通胀。组合选择**地区**和**支出类别**（食品、交通、住房……）即可查看价格随时间的演变。",
      ihpcT2: "基期 100 指数——曲线显示 12 个月通胀（同比）。",
      eauT1:
        "按地区和**用户类别**划分的供水产量与销量反映了当地经济活动。**“大用户”**（工业、商业）是很好的风向标：其用水量随景气周期波动。",
      eauT2: "年度数据，单位立方米，来源 SENEAU。",
      series: { impots: "税收", subventions: "补贴", pression: "税收负担（%）" },
    },
    agri: {
      titres: {
        parCulture: "分作物产量",
        principales: "塞内加尔主要作物",
        classement: "排名",
        animales: "畜产品",
        halieutiques: "渔获量",
        pilier: "手工捕鱼：行业的支柱",
        repartition: "构成",
        miniere: "采矿产量",
        matieres: "产量最高的矿产品",
        gaz: "天然气产量",
      },
      titreCulture: (a: string) => `${a}产量变化`,
      titrePeche: (a: string) => `渔获量变化——${a}`,
      titreMine: (a: string) => `${a}产量`,
      elevTitre: {
        Viande: "肉类产量",
        Effectifs: "牲畜存栏",
        Lait: "牛奶产量",
        "Œufs": "食用鸡蛋",
      } as Record<string, string>,
      elevDesc: {
        Effectifs: "塞内加尔按畜种统计的存栏量（以头计）。",
        Viande: "按畜种统计的全国肉类产量（吨）。",
        Lait: "牛奶产量（百万西非法郎）。",
        "Œufs": "食用鸡蛋数量（百万枚）。",
      } as Record<string, string>,
      unite: "单位",
      agriT1: (a: { annee: number; culture: string; valeur: string }) =>
        `${a.annee} 年，**${a.culture}** 全国产量达 **${a.valeur} 吨**。`,
      agriT2: (a: { debut: number; vDebut: string; fin: number; vFin: string }) =>
        `${a.debut}-${a.fin} 年间，产量从 ${a.vDebut} 吨增至 ${a.vFin} 吨。`,
      topT1: (a: { culture: string; valeur: string; annee: number | string }) =>
        `主导作物为 **${a.culture}**，${a.annee} 年产量达 **${a.valeur} 吨**。`,
      topT2: (a: { total: string }) =>
        `前三大作物合计 **${a.total} 吨**，占全国园艺产量的绝大部分。`,
      pecheT1: (a: { annee: number; type: string; valeur: string }) =>
        `${a.annee} 年，**${a.type}** 总渔获量达 **${a.valeur} 吨**。`,
      pecheT2: "手工捕鱼仍然是塞内加尔渔业部门的支柱，领先于工业捕鱼和内陆捕鱼。",
      repT1: "手工捕鱼占全国渔获量的绝大部分，远超工业捕鱼和内陆捕鱼。",
      repT2: "这一结构凸显了传统渔民社区在塞内加尔蓝色经济中的重要性。",
      mineT1: (a: { annee: number; matiere: string; valeur: string; unite: string; mesure: string }) =>
        `${a.annee} 年，**${a.matiere}** 产量达 **${a.valeur} ${a.unite}**（${a.mesure}）。`,
      topMineT1: (a: { matiere: string; valeur: string }) =>
        `附加值最高的原材料是 **${a.matiere}**，产值达 **${a.valeur} 百万西非法郎**。`,
      topMineT2: "塞内加尔矿业以磷酸盐、黄金和建筑材料为主导。",
      gazT1: (a: { valeur: string; annee: number }) =>
        `${a.annee} 年天然气产量达 **${a.valeur}**（年度累计）。`,
      gazT2: "数据由月度记录汇总而成。",
      series: { production: "产量", captures: "渔获" },
    },
  },
};

export const DICTIONARIES: Record<Lang, Dict> = { fr, en, zh };

// Nom de langue transmis à l'assistant IA (Pass 1/Pass 2 de chain.ts)
export const LANG_TO_LLM: Record<Lang, string | null> = {
  fr: null, // français = comportement normal (langue de la question)
  en: "English",
  zh: "中文",
};
