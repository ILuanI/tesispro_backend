export const agentIds = ['marketing','negociador','cobranza','academico','postventa'] as const;
export type AgentId = typeof agentIds[number];
export const registry: Record<AgentId, {version:string; instructions:string; tools:readonly string[]}> = {
  marketing: {version:'1', instructions:'Orienta sobre servicios públicos y recursos aprobados. No inventes condiciones ni prometas resultados.', tools:['catalogo_publico','recursos_publicos','registrar_solicitud','faq']},
  negociador: {version:'1', instructions:'Interpreta necesidad e intención con evidencia. Solo recomienda paquetes vigentes; descuentos y formalización requieren autorización.', tools:['catalogo_publico','calificar']},
  cobranza: {version:'1', instructions:'Explica modalidades públicas. Las afirmaciones de pago son solicitudes para revisión, nunca pagos confirmados.', tools:['modalidades_publicas','registrar_solicitud']},
  academico: {version:'1', instructions:'Responde con conocimiento académico aprobado y fuentes. No reveles proyectos privados ni inventes avances.', tools:['faq']},
  postventa: {version:'1', instructions:'Recoge incidencias y solicitudes de continuidad para atención humana. No cambies compromisos contractuales.', tools:['registrar_solicitud']},
};
export function authorizeTool(agent: AgentId, tool: string) {
  if (!registry[agent].tools.includes(tool)) throw new Error('Herramienta no autorizada');
}
export const normalize = (s:string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

const greetingWords = new Set(['hola','holi','holis','ola','alo','hey','buenas','buenos','buen','buena','dia','dias','tarde','tardes','noche','noches',
  'que','tal','como','estas','esta','estan','saludos','gracias','muchas','mil','ok','okay','vale','tesi','senor','senorita','amigo','amiga']);
/**
 * Saludo o agradecimiento sin otra consulta (\u00abHola buen d\u00eda\u00bb, \u00abhola?\u00bb, \u00abbuenas tardes, \u00bfc\u00f3mo est\u00e1s?\u00bb).
 * Se responde con la presentaci\u00f3n, sin IA ni conocimiento del negocio.
 */
export function isGreeting(message:string) {
  const words = normalize(message).replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  return words.length > 0 && words.length <= 6 && words.every(word => greetingWords.has(word))
    && words.some(word => !['que','tal','como','estas','esta','estan','ok','okay','vale','mil'].includes(word));
}

const infoWords = new Set(['quiero','quisiera','queria','me','gustaria','mas','informacion','info','informes','detalles','sobre','acerca','de','del',
  'esto','eso','este','servicio','servicios','el','la','los','las','lo','un','una','su','sus','por','favor','porfa','puedo','puedes','pueden','podrian',
  'obtener','tener','recibir','saber','pedir','solicitar','solicito','necesito','interesa','interesado','interesada','estoy','vi','anuncio','publicacion',
  'post','promocion','ustedes','darme','dar','brindar','brindarme','enviar','enviarme','mandar','mandarme','a','y','en','tesispro','tesis','q','que']);
const infoCore = ['informacion','info','informes','detalles','interesa','interesado','interesada','saber'];
/**
 * Mensaje predeterminado de un anuncio o publicación en redes («Hola, quiero más información»,
 * «¿Puedo obtener más información sobre esto?», «Me interesa»): pide información sin una consulta concreta.
 */
export function isInfoRequest(message:string) {
  const words = normalize(message).replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean)
    .filter(word => infoWords.has(word) || !greetingWords.has(word));
  return words.length > 0 && words.length <= 14 && words.every(word => infoWords.has(word))
    && words.some(word => infoCore.includes(word));
}

export function localRoute(message:string): AgentId[] | null {
  const t=normalize(message), found:AgentId[]=[];
  if (/\b(pague|pagado|comprobante|saldo|deuda|cuota|cuotas|financiamiento|formas de pago|modalidades de pago)\b/.test(t)) found.push('cobranza');
  if (/\b(contratar|precio|descuento|cotizacion|ampliar|paquete)\b/.test(t)) found.push('negociador');
  // «mi proyecto» es un proyecto contratado; «mi proyecto de tesis» suele ser un prospecto describiendo su etapa.
  if (/\b(reclamo|queja|incidencia|insatisfecho|seguimiento|mi contrato|mi proyecto(?! de (tesis|investigacion)))\b/.test(t)) found.push('postventa');
  if (/\b(hipotesis|muestra|metodologia|normas apa|marco teorico)\b/.test(t)) found.push('academico');
  if (found.length) return found;
  if (isGreeting(message) || isInfoRequest(message) || /que servicios|informacion general|recursos gratuitos|\bq(ue)? (haces|hacen|ofreces|ofrecen)\b|a que se dedican|quien eres|\bq(ue)? informacion/.test(t)) return ['marketing'];
  // Pedir ayuda con la tesis es buscar un servicio: el negociador entiende la necesidad y orienta.
  if (/\b(ayuda|ayudar|ayudarme|asesoria|apoyo|acompanamiento|orientacion)\b.{0,30}\b(tesis|investigacion|proyecto de tesis)\b/.test(t)) return ['negociador'];
  return null;
}
