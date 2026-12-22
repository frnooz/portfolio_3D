/** Échappe une chaîne pour l'injecter dans du HTML. */
export const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Espace insécable devant la ponctuation double et dans les guillemets : « Saint-Jean : » ne se coupe jamais. */
export const nbsp = (html: string): string => html.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
