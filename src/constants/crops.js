/**
 * Référentiel des cultures agricoles pour SmartSahaBio
 */

export const CULTURES = [
  "agrumes",
  "amande",
  "ananas",
  "aubergine",
  "avocat",
  "cacao",
  "café",
  "canne à sucre",
  "carottes",
  "céleri",
  "coton",
  "épinards",
  "fraise",
  "haricots",
  "haricots verts",
  "maïs",
  "mangue",
  "manioc",
  "millet",
  "noix",
  "oignon",
  "patate douce",
  "pêche",
  "pistaches",
  "pois",
  "pomme",
  "pomme de terre",
  "radis",
  "raisins",
  "riz",
  "salade",
  "sésame",
  "soja",
  "sorgho",
  "tomate",
  "vanille",
  "vigne",
].sort((a, b) => a.localeCompare(b, "fr"));

/**
 * Met en majuscule la première lettre pour l'affichage (ex: "café" -> "Café")
 */
export const formatCropName = (crop) => {
  if (!crop) return "";
  return crop.charAt(0).toUpperCase() + crop.slice(1);
};

