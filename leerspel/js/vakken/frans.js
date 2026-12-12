// Frans – woordenlijsten.
// Elk woord: nl = goede Nederlandse antwoorden, fr = goede Franse antwoorden.
// Het eerste antwoord in de lijst wordt voorgelezen/getoond als "het" antwoord.
// info = extra uitleg die na het antwoord getoond wordt.

export default {
  id: "frans",
  naam: "Frans",
  kleur: "#2563eb",
  icoon: "FR",
  // De twee "talen" van de woordjes: key verwijst naar het veld in elk woord.
  talen: [
    { key: "nl", code: "nl-NL", naam: "Nederlands" },
    { key: "fr", code: "fr-FR", naam: "Frans" },
  ],
  // Lidwoorden die bij het controleren optioneel zijn (wel als tip gemeld).
  lidwoorden: { nl: ["de", "het", "een"], fr: ["le", "la", "les", "l'", "un", "une"] },
  lijsten: [
    {
      id: "familie",
      naam: "La famille",
      woorden: [
        { nl: ["het gezin", "de familie"], fr: ["la famille"] },
        { nl: ["de broer"], fr: ["le frère"] },
        { nl: ["de zus"], fr: ["la sœur"] },
        { nl: ["de ouders"], fr: ["les parents"], info: "mannelijk meervoud" },
        { nl: ["het kind"], fr: ["l'enfant"], info: "mannelijk of vrouwelijk" },
        { nl: ["de vader"], fr: ["le père"] },
        { nl: ["de moeder"], fr: ["la mère"] },
        { nl: ["papa"], fr: ["papa"] },
        { nl: ["mama"], fr: ["maman"] },
        { nl: ["de zoon"], fr: ["le fils"] },
        { nl: ["de dochter"], fr: ["la fille"] },
        { nl: ["de oom"], fr: ["l'oncle"], info: "mannelijk" },
        { nl: ["de tante"], fr: ["la tante"] },
        { nl: ["de opa"], fr: ["le grand-père"] },
        { nl: ["de oma"], fr: ["la grand-mère"] },
        { nl: ["de grootouders"], fr: ["les grands-parents"], info: "mannelijk meervoud" },
        { nl: ["de neef"], fr: ["le cousin"] },
        { nl: ["de nicht"], fr: ["la cousine"] },
        { nl: ["getrouwd"], fr: ["marié"], info: "trouwen = se marier" },
        { nl: ["gescheiden"], fr: ["divorcé"], info: "scheiden = divorcer" },
      ],
    },
    {
      id: "anniversaire",
      naam: "L'anniversaire",
      woorden: [
        { nl: ["beste"], fr: ["meilleur"], info: "vrouwelijk: meilleure" },
        { nl: ["morgen"], fr: ["demain"] },
        { nl: ["de verjaardag"], fr: ["l'anniversaire"], info: "mannelijk" },
        { nl: ["het feest"], fr: ["la fête"] },
        { nl: ["de uitnodiging"], fr: ["l'invitation"], info: "vrouwelijk" },
        { nl: ["uitnodigen"], fr: ["inviter"] },
        { nl: ["dansen"], fr: ["danser"] },
        { nl: ["eten"], fr: ["manger"] },
        { nl: ["de opa"], fr: ["le grand-père"] },
        { nl: ["de oma"], fr: ["la grand-mère"] },
        { nl: ["de ouders"], fr: ["les parents"], info: "mannelijk meervoud" },
        { nl: ["de vader"], fr: ["le père"] },
        { nl: ["de moeder"], fr: ["la mère"] },
        { nl: ["het gezin", "de familie"], fr: ["la famille"] },
        { nl: ["de broer"], fr: ["le frère"] },
        { nl: ["de zus"], fr: ["la sœur"] },
        { nl: ["de tweeling"], fr: ["les jumeaux"], info: "mannelijk meervoud" },
        { nl: ["de hond"], fr: ["le chien"] },
      ],
    },
  ],
};
