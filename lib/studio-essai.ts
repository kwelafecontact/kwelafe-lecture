// Essais gratuits de Kwélafé Studio, sans compte : 2 jeux au choix par appareil.
// Le cookie « kw_essais » garde les jeux déjà essayés ; « kw_essai » autorise le jeu en cours (3 h).
export const ESSAIS_MAX = 2;
export const lireEssais = (v?: string) => (v ? v.split(",").filter(Boolean) : []);
