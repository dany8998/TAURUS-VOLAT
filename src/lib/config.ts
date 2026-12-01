// Single source of truth for app-wide constants.
// The app name must never be hard-coded elsewhere: always import APP_NAME.

export const APP_NAME = "Taurus Volat";

export const APP_TAGLINE = "I libri di Torino, di mano in mano.";

/** Days a loan lasts after hand-over. */
export const LOAN_DAYS = 30;

/** Minimum age to register (checked server-side, birth date never stored). */
export const MIN_AGE = 14;

// TODO(contenuto): confirm the final list of neighbourhoods.
export const QUARTIERI = [
  "Centro",
  "Crocetta",
  "San Salvario",
  "Vanchiglia",
  "Vanchiglietta",
  "Borgo Po",
  "Cavoretto",
  "Aurora",
  "Barriera di Milano",
  "Rebaudengo",
  "Regio Parco",
  "Madonna di Campagna",
  "Borgo Vittoria",
  "Lucento",
  "Vallette",
  "San Donato",
  "Campidoglio",
  "Cit Turin",
  "Parella",
  "Pozzo Strada",
  "Cenisia",
  "San Paolo",
  "Borgo San Paolo",
  "Santa Rita",
  "Mirafiori Nord",
  "Mirafiori Sud",
  "Lingotto",
  "Nizza Millefonti",
  "Madonna del Pilone",
  "Sassi",
  "Fuori Torino",
] as const;

export type Quartiere = (typeof QUARTIERI)[number];

// TODO(contenuto): placeholder meeting points, to be confirmed by the author.
export const PUNTI_SCAMBIO = [
  "Biblioteca civica centrale (via della Cittadella 5)",
  "Biblioteca civica Natalia Ginzburg (San Salvario)",
  "Biblioteca civica Italo Calvino (lungo Dora Agrigento)",
  "Biblioteca civica Villa Amoretti (Parco Rignon)",
  "Portici di via Po, angolo piazza Castello",
  "Portici di piazza San Carlo",
  "Caffè storico in piazza Vittorio Veneto",
  "Libreria indipendente in Vanchiglia",
  "Ingresso del Polo del '900 (via del Carmine 14)",
  "Stazione Porta Nuova, ingresso principale",
] as const;

export const PUNTO_SCAMBIO_ALTRO = "Altro";
