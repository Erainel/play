// Contenu repris du « Calendrier de l'Avent Data & IA » (exercices Classer, Associer, Remettre dans l'ordre).

export interface ClassifySet { theme: string; prompt: string; cats: string[]; items: [string, string][] }
export interface MatchSet { theme: string; prompt: string; pairs: [string, string][] }
export interface OrderSet { theme: string; prompt: string; steps: string[] }

export const CLASSIFY_SETS: ClassifySet[] = [
  {
    theme: 'Architecture médaillon',
    prompt: 'Dans quelle couche du lakehouse placez-vous chaque traitement ?',
    cats: ['Bronze', 'Silver', 'Gold'],
    items: [
      ['Ingestion des fichiers JSON du CRM tels quels, sans transformation', 'Bronze'],
      ["Conservation de l'historique complet des chargements, tels que reçus", 'Bronze'],
      ['Dédoublonnage des clients et typage des colonnes', 'Silver'],
      ['Normalisation des codes pays (FR, FRA, France → FR)', 'Silver'],
      ['Table agrégée du CA mensuel par région, prête pour Power BI', 'Gold'],
      ['Modèle en étoile métier (faits Ventes et dimensions)', 'Gold'],
    ],
  },
  {
    theme: 'Power BI : modes de stockage',
    prompt: 'À quel mode de stockage correspond chaque affirmation ?',
    cats: ['Import', 'DirectQuery', 'Direct Lake'],
    items: [
      ['Les données sont copiées et compressées dans VertiPaq ; il faut planifier des actualisations', 'Import'],
      ['Le bon choix pour un petit fichier Excel mis à jour une fois par jour', 'Import'],
      ['Chaque interaction avec un visuel envoie une requête à la source', 'DirectQuery'],
      ['Des données quasi temps réel dans un entrepôt SQL externe à Fabric', 'DirectQuery'],
      ['Lit directement les tables Delta de OneLake, sans copie ni requête SQL', 'Direct Lake'],
      ["N'existe que pour des modèles sémantiques dans Microsoft Fabric", 'Direct Lake'],
    ],
  },
  {
    theme: 'Copilot M365, Agent Builder ou Copilot Studio ?',
    prompt: 'Quel outil Microsoft correspond à chaque besoin ?',
    cats: ['M365 Copilot', 'Agent Builder', 'Copilot Studio'],
    items: [
      ['Résumer une réunion Teams et lister les actions à mener', 'M365 Copilot'],
      ['Rédiger une réponse à un e-mail dans Outlook', 'M365 Copilot'],
      ["Créer sans code un agent qui répond aux questions de l'équipe à partir d'un site SharePoint", 'Agent Builder'],
      ["Un agent pour soi ou une petite équipe, géré dans le centre d'administration Microsoft 365", 'Agent Builder'],
      ["Un agent d'entreprise connecté à SAP et ServiceNow, avec des flux automatisés", 'Copilot Studio'],
      ["Une gouvernance fine via le centre d'administration Power Platform", 'Copilot Studio'],
    ],
  },
  {
    theme: 'AI Act : niveaux de risque',
    prompt: "Dans quelle catégorie de l'AI Act tombe chaque cas d'usage ?",
    cats: ['Interdit', 'Haut risque', 'Transparence', 'Minimal'],
    items: [
      ['Notation sociale des citoyens par une autorité publique', 'Interdit'],
      ['Reconnaissance des émotions des salariés sur leur lieu de travail', 'Interdit'],
      ['Tri automatique des CV pour un recrutement', 'Haut risque'],
      ["Évaluation de la solvabilité pour l'octroi d'un crédit", 'Haut risque'],
      ["Chatbot de service client, qui doit signaler qu'il est une IA", 'Transparence'],
      ["Filtre anti-spam d'une messagerie", 'Minimal'],
    ],
  },
  {
    theme: 'Prompting, RAG, fine-tuning ou agent ?',
    prompt: 'Quelle approche est la plus adaptée à chaque besoin ?',
    cats: ['Prompt', 'RAG', 'Fine-tuning', 'Agent + outils'],
    items: [
      ['Répondre à partir de 20 000 procédures internes, mises à jour chaque semaine, en citant les sources', 'RAG'],
      ['Rédiger des e-mails dans le ton de la marque, à partir de 3 exemples fournis dans les consignes', 'Prompt'],
      ['Classer des millions de tickets dans 40 catégories maison, à moindre coût, avec un petit modèle', 'Fine-tuning'],
      ['Donner le stock actuel du produit X à partir de l\'ERP, en temps réel', 'Agent + outils'],
    ],
  },
]

export const MATCH_SETS: MatchSet[] = [
  {
    theme: 'Les dimensions de la qualité des données',
    prompt: 'Associez chaque anomalie à la dimension de qualité qu’elle dégrade.',
    pairs: [
      ["30 % des fiches clients n'ont pas d'adresse e-mail", 'Complétude'],
      ['Le même client existe 3 fois avec 3 identifiants', 'Unicité'],
      ['Le stock affiché date de 5 jours au lieu de 1', 'Fraîcheur'],
      ['Une date de naissance saisie « 31/02/1990 »', 'Validité'],
      ["L'adresse enregistrée n'est plus celle du client", 'Exactitude'],
      ['Le CA d’un client diffère entre le CRM et l’ERP', 'Cohérence'],
    ],
  },
  {
    theme: 'Évaluer un RAG',
    prompt: 'Associez chaque métrique RAGAS à sa définition.',
    pairs: [
      ['Fidélité', 'La réponse ne contient que des affirmations justifiées par le contexte'],
      ['Pertinence de la réponse', 'La réponse traite bien la question, sans digression'],
      ['Précision du contexte', 'Les chunks utiles sont classés en tête des résultats'],
      ['Rappel du contexte', "Le contexte contient toute l'information nécessaire"],
    ],
  },
  {
    theme: 'Les 4 principes du Data Mesh',
    prompt: 'Associez chaque principe à sa description.',
    pairs: [
      ['Domain ownership', 'Chaque domaine métier est responsable de ses données'],
      ['Data as a product', 'La donnée est publiée comme un produit documenté et fiable'],
      ['Self-serve data platform', 'Une plateforme commune rend les domaines autonomes'],
      ['Federated governance', 'Des règles communes automatisées dans la plateforme'],
    ],
  },
  {
    theme: 'Gouvernance des données : qui fait quoi ?',
    prompt: 'Associez chaque rôle à sa responsabilité principale.',
    pairs: [
      ['Data Owner', "Responsable métier : arbitre les règles d'accès, de qualité et d'usage"],
      ['Data Steward', 'Au quotidien : définitions, glossaire, suivi de la qualité'],
      ['Data Custodian', 'Côté IT : stockage, sécurité technique, sauvegardes'],
      ['DPO', 'Veille à la conformité RGPD des traitements'],
    ],
  },
]

export const ORDER_SETS: OrderSet[] = [
  {
    theme: "Qu'est-ce qu'un RAG ?",
    prompt: 'Touchez les étapes d’un RAG dans l’ordre.',
    steps: [
      'Découper les documents en morceaux (chunks)',
      "Calculer l'embedding de chaque chunk et le stocker dans une base vectorielle",
      "Calculer l'embedding de la question de l'utilisateur",
      'Rechercher les chunks les plus proches de la question',
      'Injecter ces chunks dans le prompt',
      'Générer la réponse avec le LLM, en citant les sources',
    ],
  },
  {
    theme: 'Talk-to-data de bout en bout',
    prompt: '« Quel est le CA par région en novembre ? » Touchez les étapes dans l’ordre.',
    steps: [
      "L'utilisateur pose sa question en langage naturel",
      "L'assistant identifie les métriques et dimensions dans le semantic layer",
      'Le LLM génère la requête (SQL, DAX ou MDX) sur ces objets gouvernés',
      'La requête est contrôlée (droits, garde-fous) puis exécutée',
      'Le résultat est restitué : une réponse rédigée et un graphique',
      "L'échange est tracé et le feedback sert à améliorer l'assistant",
    ],
  },
  {
    theme: 'Architecture médaillon',
    prompt: 'Touchez les étapes du parcours de la donnée dans l’ordre.',
    steps: [
      'Ingestion brute des sources (Bronze)',
      'Nettoyage, dédoublonnage et typage (Silver)',
      'Agrégats et modèles en étoile métier (Gold)',
      'Semantic layer : métriques gouvernées',
      'Consommation : BI, Excel, agents IA',
    ],
  },
]

/** Mélange déterministe (Fisher-Yates) avec un générateur fourni. */
export function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
