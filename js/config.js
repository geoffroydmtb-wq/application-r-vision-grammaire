/* Connexion aux comptes (Supabase).
   Laisser vide = app sans comptes : la progression reste sur chaque appareil.
   Remplir avec les valeurs du projet Supabase (Project Settings > API) :
   - url : « Project URL », du type https://xxxx.supabase.co
   - anonKey : clé publique « anon » (ou « publishable »). Elle est faite pour être publique ;
     la sécurité vient des règles de la table (voir supabase/schema.sql). */
window.GMZ_CLOUD = {
  url: 'https://gcveimwxdtckzxaloubh.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdjdmVpbXd4ZHRja3p4YWxvdWJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyMjc3MTcsImV4cCI6MjExMjgwMzcxN30.dMcR51duER6sGdoSoVw5ruvUVGvi2vf3uA8LZYTHJlY'
};
