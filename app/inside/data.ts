export type InsideApp = { id: string; name: string; text: string; icon: string; href?: string; roles?: string[] }

export const ROLES: Record<string, string> = {
  direction: 'Direction',
  guest_relations: 'Guest Relations',
  finance: 'Finance',
  hr: 'Ressources humaines',
  it: 'Service informatique',
  security: 'Sécurité',
  hosting: 'Accueil',
  service: 'Service',
  technical: 'Technique',
}

export const APPS: InsideApp[] = [
  { id: 'guest-relations', name: 'Guest Relations', text: 'Invités, demandes et accès', icon: 'guests', href: '/guest-relations', roles: ['direction', 'guest_relations'] },
  { id: 'floor-operations', name: 'Floor Operations', text: 'Salle et service en direct', icon: 'people', roles: ['direction', 'hosting', 'service'] },
  { id: 'bar-operations', name: 'Bar Operations', text: 'Bars, stocks et service', icon: 'glass', roles: ['direction', 'service'] },
  { id: 'transport-valet', name: 'Transport & Valet', text: 'Transferts et voiturier', icon: 'car', roles: ['direction', 'hosting'] },
  { id: 'venue-services', name: 'Venue Services', text: 'Lieu, vestiaire et accueil', icon: 'home', roles: ['direction', 'hosting', 'technical'] },
  { id: 'access-control', name: 'Access Control', text: "Contrôle des accès à l'entrée", icon: 'key', roles: ['direction', 'security'] },
  { id: 'security-operations', name: 'Security Operations', text: 'Surveillance et incidents', icon: 'shield', roles: ['direction', 'security'] },
  { id: 'health-safety', name: 'Health & Safety', text: 'Sécurité des personnes et du lieu', icon: 'pulse', roles: ['direction', 'security'] },
  { id: 'medical-operations', name: 'Medical Operations', text: 'Coordination des secours', icon: 'cross', roles: ['direction', 'security'] },
  { id: 'production-operations', name: 'Production Operations', text: 'Planning et déroulé de la nuit', icon: 'box', roles: ['direction', 'technical'] },
  { id: 'technical-operations', name: 'Technical Operations', text: 'Son, lumière et scénographie', icon: 'tool', roles: ['direction', 'technical'] },
  { id: 'artist-relations', name: 'Artist Relations', text: 'Accueil et suivi des artistes', icon: 'mic', roles: ['direction', 'technical'] },
  { id: 'content-operations', name: 'Content Operations', text: 'Images, vidéos et contenus', icon: 'film', roles: ['direction', 'technical'] },
  { id: 'live-operations', name: 'Live Operations', text: 'Vue en direct de la nuit', icon: 'eye', roles: ['direction'] },
  { id: 'payments', name: 'Payments', text: 'Encaissements sur place', icon: 'wallet', roles: ['direction', 'finance'] },
  { id: 'my-schedule', name: 'My Schedule', text: 'Votre planning', icon: 'calendar' },
  { id: 'my-accreditation', name: 'My Accreditation', text: 'Votre accréditation', icon: 'badge' },
  { id: 'communications', name: 'Communications', text: 'Messages de votre équipe', icon: 'message' },
]
