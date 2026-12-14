/* Connexion aux comptes (Supabase).
   Laisser vide = app sans comptes : la progression reste sur chaque appareil.
   Remplir avec les valeurs du projet Supabase (Project Settings > API) :
   - url : « Project URL », du type https://xxxx.supabase.co
   - anonKey : clé publique « anon » (ou « publishable »). Elle est faite pour être publique ;
     la sécurité vient des règles de la table (voir supabase/schema.sql). */
window.GMZ_CLOUD = {
  url: '',
  anonKey: ''
};
