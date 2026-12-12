// Vul hier de gegevens van je Supabase-project in (dezelfde als de gezinsapp:
// Dashboard -> Project Settings -> API). De anon key is publiek, dat is veilig.
// Laat je ze leeg, dan werkt het spel in oefenmodus: speeltijd wordt dan
// alleen op dit apparaat bewaard.
export const SUPABASE_URL = "";
export const SUPABASE_ANON_KEY = "";

// Spelregels
export const BLOK_MINUTEN = 20;   // zo lang spelen, dan pauze
export const PAUZE_MINUTEN = 5;   // pauzeduur (spel is dan geblokkeerd)
export const DAGDOEL_PER_VAK = 20; // minuten per vak per dag
export const INACTIEF_NA_SEC = 60; // geen actie -> tijd telt niet mee
