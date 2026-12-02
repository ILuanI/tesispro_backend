/** Formato de las respuestas que lee el cliente. Es determinista: no depende de que el modelo siga el prompt. */

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** «3000», «3,000» o «3.000» → «3,000». */
function amount(raw: string) {
  const plain = /^\d{1,3}(\.\d{3})+$/.test(raw) ? raw.replace(/\./g, '') : raw.replace(/,/g, '');
  const value = Number(plain);
  return Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : raw;
}

const number = String.raw`(\d[\d.,]*\d|\d)`;

/**
 * Para todos los canales: importes en soles con «S/» (nunca «PEN») y sin los códigos
 * internos del catálogo, como «(paquete-5)».
 */
export function customerText(text: string, catalog: readonly { id: string; name?: string }[] = []) {
  let out = text
    .replace(new RegExp(String.raw`\bPEN\s*` + number, 'g'), (_, n: string) => `S/ ${amount(n)}`)
    .replace(new RegExp(number + String.raw`\s*(?:PEN|soles)\b`, 'gi'), (_, n: string) => `S/ ${amount(n)}`)
    .replace(new RegExp(String.raw`S/\s*` + number, 'g'), (_, n: string) => `S/ ${amount(n)}`);
  for (const { id, name } of catalog) {
    if (!id) continue;
    // Los modelos a veces escriben el guion como no separable (‑) u otra raya tipográfica.
    const code = escape(id).replace(/-/g, '[-‐‑‒–—]\\s*');
    out = out.replace(new RegExp(String.raw`\s*\((?:c[oó]digo:?\s*)?` + code + String.raw`\)`, 'gi'), '');
    // Código suelto en el texto: se sustituye por el nombre comercial.
    if (name) out = out.replace(new RegExp(String.raw`\b` + code + String.raw`\b`, 'gi'), name);
  }
  return out;
}

/** Párrafos de hasta dos oraciones: en el móvil un bloque largo se lee como un muro de texto. */
function splitParagraph(paragraph: string) {
  if (paragraph.length <= 240 || paragraph.includes('\n')) return paragraph;
  const sentences = paragraph.split(/(?<=[.!?])\s+(?=[¿¡"“*A-ZÁÉÍÓÚÑ])/);
  const groups: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) groups.push(sentences.slice(i, i + 2).join(' '));
  return groups.join('\n\n');
}

/** Solo WhatsApp: párrafos cortos y nombres de paquetes en negrita (*texto*). */
export function whatsappFormat(text: string, packageNames: readonly string[] = []) {
  let out = text.trim().split(/\n{2,}/).map(splitParagraph).join('\n\n');
  const names = [...new Set(packageNames.filter(name => name.trim().length >= 3))].sort((a, b) => b.length - a.length);
  for (const name of names) {
    // Se respeta la mayúscula del catálogo para no resaltar una mención genérica («tu desarrollo de tesis»).
    out = out.replace(new RegExp(String.raw`[*"“”«»]*(` + escape(name) + String.raw`)[*"“”«»]*`, 'g'), '*$1*');
  }
  return out;
}
