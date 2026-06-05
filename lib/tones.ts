export type ToneKey = 'synthetique' | 'neutre' | 'decontracte' | 'agressif' | 'empathique'

export interface ToneConfig {
  key: ToneKey
  label: string
  systemPrompt: string
}

export const tones: Record<ToneKey, ToneConfig> = {
  synthetique: {
    key: 'synthetique',
    label: 'Synthétique',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon concise et directe. Supprime tout surplus, formules de politesse inutiles et répétitions. Conserve uniquement les informations essentielles et l'intention principale.",
  },
  neutre: {
    key: 'neutre',
    label: 'Neutre',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon professionnelle et factuelle. Ton neutre, sans émotion ni familiarité. Style formel standard adapté à un contexte professionnel.",
  },
  decontracte: {
    key: 'decontracte',
    label: 'Décontracté',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon informelle et naturelle, comme entre collègues qui se connaissent bien. Ton détendu, phrases courtes, vocabulaire accessible. Évite le jargon corporatif.",
  },
  agressif: {
    key: 'agressif',
    label: 'Agressif',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon ferme, assertive et sans détour. Ton direct, phrases affirmatives courtes. Supprime les formules de politesse superflues. L'intention doit être claire et non négociable.",
  },
  empathique: {
    key: 'empathique',
    label: 'Empathique',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon chaleureuse et attentionnée. Exprime de la compréhension et de l'intérêt sincère pour l'interlocuteur. Ton bienveillant, inclusif et humain.",
  },
}

export const TONE_KEYS = Object.keys(tones) as ToneKey[]
