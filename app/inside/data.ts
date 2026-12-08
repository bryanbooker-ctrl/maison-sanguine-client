export type InsideApp = { id: string; name: string; text: string; icon: string; href?: string; roles?: string[] }
export type InsideNews = { id: string; kicker: string; title: string; text: string; tags: string[]; date: string; image?: string; href?: string }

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
  { id: 'season', kicker: 'À la une', tags: ['La Maison', 'The Season'], date: '8 déc.', title: 'The Season 2027', text: 'Les nuits de la Saison se dévoilent : Aspen, New York, Saint-Tropez et Rio de Janeiro.', image: '/inside/news-season.jpg' },
  { id: 'aspen', kicker: 'Prochaine nuit', tags: ['Winter Edition'], date: '5 déc.', title: 'Aspen, Colorado', text: 'Les équipes se préparent pour la première nuit de la Saison, le 20 février 2027.', image: '/inside/news-aspen.jpg' },
  { id: 'inside', kicker: 'Nouveau', tags: ['Inside'], date: '1 déc.', title: 'Bienvenue sur Inside', text: "Votre espace pour retrouver l'actualité de la Maison et tous vos outils au même endroit.", image: '/inside/news-inside.jpg' },
]
