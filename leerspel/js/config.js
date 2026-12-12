// Vul hier de gegevens van je Supabase-project in (dezelfde als de gezinsapp:
// Dashboard -> Project Settings -> API). De anon key is publiek, dat is veilig.
// Laat je ze leeg, dan werkt het spel in oefenmodus: speeltijd wordt dan
// alleen op dit apparaat bewaard.
export const SUPABASE_URL = "https://xmmqggweclnoxqnlzcco.supabase.co";
export const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhtbXFnZ3dlY2xub3hxbmx6Y2NvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwNzE5MjksImV4cCI6MjExMjY0NzkyOX0.5eM7GncDY9FXnlVpcstL_G3wdLNNw13Mhrwk8JL4o9s";

// Spelregels
export const BLOK_MINUTEN = 20;   // zo lang spelen, dan pauze
export const PAUZE_MINUTEN = 5;   // pauzeduur (spel is dan geblokkeerd)
export const DAGDOEL_PER_VAK = 20; // minuten per vak per dag
export const INACTIEF_NA_SEC = 60; // geen actie -> tijd telt niet mee

// Muziek tijdens de pauze. De speler kiest een artiest; per artiest komt
// elke keer het volgende nummer. id = YouTube-video-id.
export const PAUZE_MUZIEK = [
  {
    naam: "Freya Skye",
    nummers: [
      { titel: "Gold's Gone", id: "pbHaLvebMdA" },
      { titel: "Walk Over", id: "4XawEYg_Q6E" },
      { titel: "Who I Thought I Knew", id: "usqG6n6BWak" },
      { titel: "Can't Fake It", id: "QWP9swKl8p4" },
      { titel: "Winter Dream", id: "Q8uMYJhK5BA" },
    ],
  },
  {
    naam: "De Bankzitters",
    nummers: [
      { titel: "Iconisch", id: "uWDrQjOd8Mg" },
      { titel: "Fluitend naar Huis", id: "rxIB0_6QgLQ" },
      { titel: "Slaaptekort", id: "XBv6Bu-S14k" },
      { titel: "Entourage", id: "0G_kYNUkxf8" },
      { titel: "Harder Dan Ik Spenden Kan", id: "dssQS5KzoJM" },
    ],
  },
  {
    naam: "BLACKPINK",
    nummers: [
      { titel: "JUMP", id: "CgCVZdcKcqY" },
      { titel: "How You Like That", id: "ioNng23DkIM" },
      { titel: "DDU-DU DDU-DU", id: "IHNzOHi8sJs" },
      { titel: "Pink Venom", id: "gQlMMD8auMs" },
      { titel: "Shut Down", id: "POe9SOEKotk" },
    ],
  },
];
