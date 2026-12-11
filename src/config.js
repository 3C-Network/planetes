// Planètes : connexion au QG partagé (Supabase). Voir SUPABASE.md pour créer le projet.
// Colle ici l'adresse du projet et sa clé publique (« anon » ou « publishable »), trouvées dans
// Supabase → Project Settings → API. Cette clé est faite pour être dans l'appli : l'accès est protégé
// par les règles du script supabase/setup.sql. Ne mets JAMAIS ici la clé « service_role » (secrète).
// Tant que les deux valeurs sont vides, l'appli tourne en mode démo (présence simulée).
window.PLANETES_CONFIG = {
  // Nom de l'appli, affiché en haut à gauche et dans le titre de la fenêtre.
  appName: 'Planètes',
  supabaseUrl: 'https://vuefvjydukcgodaqqakp.supabase.co',
  supabaseKey: 'sb_publishable_3bm7KRCE_fexg7_nQjDICg_N_jpxnZb'
};
