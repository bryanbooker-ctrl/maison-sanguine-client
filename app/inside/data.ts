export type InsideApp = { id: string; name: string; text: string; icon: string; href?: string; roles?: string[] }
export type InsideNews = { id: string; kicker: string; title: string; text: string; tags: string[]; date: string; at: string; body: string; image?: string; href?: string }

export const ROLES: Record<string, string> = {
  direction: 'Direction',
  guest_relations: 'Guest Relations',
  finance: 'Finance',
  hr: 'Ressources humaines',
  security: 'Sécurité',
  hosting: 'Accueil',
  service: 'Service',
  technical: 'Technique',
}

export const ESSENTIALS: InsideApp[] = [
  { id: 'hr', name: 'RH', text: 'Contrat, documents et informations personnelles', icon: 'user' },
  { id: 'expenses', name: 'Notes de frais', text: 'Déclarer et suivre vos frais', icon: 'receipt' },
  { id: 'leave', name: 'Congés', text: 'Absences et demandes de congés', icon: 'calendar' },
  { id: 'pay', name: 'Paie', text: 'Vos bulletins de salaire', icon: 'wallet' },
  { id: 'people', name: 'Annuaire', text: "Les équipes de la Maison", icon: 'people' },
  { id: 'it', name: 'Support', text: 'Matériel informatique et technique', icon: 'tool' },
]

export const WORKSPACE: InsideApp[] = [
  { id: 'guests', name: 'Guest Relations', text: "Demandes d'accès et invités", icon: 'guests', href: '/admin', roles: ['direction', 'guest_relations'] },
  { id: 'finance', name: 'Finance', text: 'Chiffres et paiements', icon: 'chart', roles: ['direction', 'finance'] },
  { id: 'academy', name: 'Academy', text: 'Formations par poste', icon: 'academy', roles: ['direction', 'guest_relations', 'security', 'hosting', 'service'] },
  { id: 'orders', name: 'Orders', text: 'Passer et suivre les commandes', icon: 'box', roles: ['direction', 'finance', 'service', 'technical'] },
  { id: 'talent', name: 'Talent', text: 'Candidatures reçues', icon: 'talent', href: '/admin/applications', roles: ['direction', 'hr'] },
]

export const NEWS: InsideNews[] = [
  { id: 'season', at: '2026-12-08T09:00:00Z', kicker: 'La Maison', tags: ['The Season'], date: '8 déc.', title: 'The Season 2027', body: "La programmation de la Saison 2027 est officielle. Merci à toutes les équipes pour le travail accompli.", text: 'Aspen, New York, Saint-Tropez et Rio de Janeiro.', image: '/inside/news-season.jpg' },
  { id: 'aspen', at: '2026-12-05T09:00:00Z', kicker: 'Prochaine nuit', tags: ['Winter Edition'], date: '5 déc.', title: 'Aspen, Colorado', body: 'Les préparatifs de la Winter Edition commencent. Les plannings de chaque équipe seront partagés très prochainement.', text: 'Samedi 20 février 2027.', image: '/inside/news-aspen.jpg' },
  { id: 'inside', at: '2026-12-01T09:00:00Z', kicker: 'Inside', tags: ['Nouveau'], date: '1 déc.', title: 'Bienvenue sur Inside', body: "Inside réunit l'actualité de la Maison et tous vos outils au même endroit. Partagez ici les nouvelles de vos équipes.", text: 'Votre espace interne.', image: '/inside/news-inside.jpg' },
]

export const FEATURE = { kicker: 'Prochaine nuit', title: 'Winter Edition', place: 'Aspen, Colorado', text: 'Samedi 20 février 2027. Retrouvez bientôt ici le planning et les consignes de chaque équipe.', image: '/inside/feature.jpg' }
