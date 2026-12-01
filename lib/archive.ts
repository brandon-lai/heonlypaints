import type { Subject } from "./scene"

/**
 * The studio archive: public-domain and CC0 Monet canvases from museum
 * open-access collections, via Wikimedia Commons. They are the pre-painted
 * fallbacks the PRD asks for, and, until an image model is connected, the
 * canvases Monet relights for each question.
 */
export type ArchiveCanvas = {
  key: string
  subject: Subject
  title: string
  date: string
  collection: string
  license: "Public domain" | "CC0"
  source: string
  w: number
  h: number
}

const C = (
  key: string,
  subject: Subject,
  title: string,
  date: string,
  collection: string,
  license: ArchiveCanvas["license"],
  file: string,
  w: number,
  h: number,
): ArchiveCanvas => ({ key, subject, title, date, collection, license, source: `https://commons.wikimedia.org/wiki/File:${file}`, w, h })

export const ARCHIVE: ArchiveCanvas[] = [
  C("water-lilies", "water_lilies", "Water Lilies", "1916", "Google Art Project", "Public domain", "Claude_Monet_-_Water_Lilies_-_Google_Art_Project_(462013).jpg", 1398, 1400),
  C("water-lilies-2", "water_lilies", "Water Lilies", "1922", "Google Art Project", "Public domain", "Claude_Monet_-_Water_Lilies_-_Google_Art_Project.jpg", 1400, 1315),
  C("japanese-bridge", "japanese_bridge", "Bridge over a Pond of Water Lilies", "1899", "The Metropolitan Museum of Art", "CC0", "Bridge_over_a_Pond_of_Water_Lilies_MET_DT1854.jpg", 1116, 1400),
  C("haystacks", "haystacks", "Stacks of Wheat (End of Summer)", "1890–91", "Art Institute of Chicago", "Public domain", "Claude_Monet_-_Stacks_of_Wheat_(End_of_Summer)_-_1985.1103_-_Art_Institute_of_Chicago.jpg", 1400, 830),
  C("haystacks-2", "haystacks", "Stacks of Wheat (Sunset, Snow Effect)", "1890–91", "Art Institute of Chicago", "Public domain", "Claude_Monet_-_Stacks_of_Wheat_(Sunset,_Snow_Effect)_-_1922.431_-_Art_Institute_of_Chicago.jpg", 1400, 901),
  C("haystacks-3", "haystacks", "Stacks of Wheat (End of Day, Autumn)", "1890–91", "Art Institute of Chicago", "Public domain", "Claude_Monet_-_Stacks_of_Wheat_(End_of_Day,_Autumn)_-_1933.444_-_Art_Institute_of_Chicago.jpg", 1400, 901),
  C("poplars", "poplars", "Poplars on the Epte", "1891", "Google Art Project", "Public domain", "Claude_Monet_-_Poplars_on_the_Epte_-_Google_Art_Project.jpg", 1400, 1400),
  C("cathedral", "cathedral", "Rouen Cathedral, West Façade", "1894", "Google Art Project", "Public domain", "Claude_Monet_-_Rouen_Cathedral,_West_Façade_-_Google_Art_Project.jpg", 900, 1400),
  C("cathedral-2", "cathedral", "Rouen Cathedral Façade and Tour d’Albane (Morning Effect)", "1894", "Google Art Project", "Public domain", "Claude_Monet_-_Rouen_Cathedral_Façade_and_Tour_d'Albane_(Morning_Effect)_-_Google_Art_Project.jpg", 963, 1400),
  C("river-boats", "river_boats", "Argenteuil", "c. 1872", "National Gallery of Art, Washington", "CC0", "Claude_Monet,_Argenteuil,_c._1872,_NGA_52186.jpg", 1400, 1070),
  C("river-boats-2", "river_boats", "Le Bassin d’Argenteuil", "1874", "Private collection", "Public domain", "Claude_monet_le_bassin_dargenteuil114147).jpg", 1400, 1034),
  C("sea-cliffs", "sea_cliffs", "The Cliff of Aval, Étretat", "1885", "Google Art Project", "Public domain", "Claude_Monet_-_The_Cliff_of_Aval,_Etrétat_-_Google_Art_Project.jpg", 1400, 998),
  C("poppy-field", "poppy_field", "Wild Poppies near Argenteuil", "1873", "Google Art Project", "Public domain", "Claude_Monet_-_Poppy_Field_-_Google_Art_Project.jpg", 1400, 1068),
  C("poppy-field-2", "poppy_field", "Poppy Fields near Argenteuil", "1875", "The Metropolitan Museum of Art", "CC0", "Poppy_Fields_near_Argenteuil_MET_DT1034.jpg", 1400, 1035),
  C("garden-path", "garden_path", "The Artist’s Garden in Giverny", "1900", "Yale University Art Gallery", "Public domain", "Claude_Monet_-_The_Artist’s_Garden_in_Giverny_-_1983.7.12_-_Yale_University_Art_Gallery.jpg", 1400, 1336),
  C("train-station", "train_station", "La Gare Saint-Lazare", "1877", "Google Art Project", "Public domain", "Claude_Monet_-_The_Saint-Lazare_Station_-_Google_Art_Project.jpg", 1400, 1041),
  C("train-station-2", "train_station", "Arrival of the Normandy Train, Gare Saint-Lazare", "1877", "Google Art Project", "Public domain", "Claude_Monet_-_Arrival_of_the_Normandy_Train,_Gare_Saint-Lazare_-_Google_Art_Project.jpg", 1400, 1050),
  C("foggy-bridge", "foggy_bridge", "Waterloo Bridge, Gray Day", "1903", "National Gallery of Art, Washington", "CC0", "Claude_Monet,_Waterloo_Bridge,_Gray_Day,_1903,_NGA_46658.jpg", 1400, 903),
  C("foggy-bridge-2", "foggy_bridge", "Waterloo Bridge, London, at Sunset", "1904", "National Gallery of Art, Washington", "CC0", "Claude_Monet,_Waterloo_Bridge,_London,_at_Sunset,_1904,_NGA_61378.jpg", 1400, 987),
  C("foggy-bridge-3", "foggy_bridge", "Charing Cross Bridge", "c. 1900", "Google Art Project", "Public domain", "Monet,_Claude_-_Charing_Cross_Bridge_-_Google_Art_Project.jpg", 1400, 976),
  C("snowy-village", "snowy_village", "The Magpie", "1868–69", "Google Art Project", "Public domain", "Claude_Monet_-_The_Magpie_-_Google_Art_Project.jpg", 1400, 949),
]

export function canvasesFor(subject: Subject) {
  return ARCHIVE.filter((c) => c.subject === subject)
}

export function archiveByKey(key: string) {
  return ARCHIVE.find((c) => c.key === key)
}
