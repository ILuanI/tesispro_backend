import { describe, expect, it } from 'vitest';
import { customerText, whatsappFormat } from './reply-format.js';
import { whatsappText } from '../whatsapp/whatsapp-worker.service.js';

const catalog = [{ id: 'paquete-5', name: 'Desarrollo de tesis' }, { id: 'paquete-4', name: 'Inicio de investigación' }];

describe('Texto para el cliente', () => {
  it('escribe los importes en soles con S/ y nunca como PEN', () => {
    expect(customerText('por un precio de 3000 PEN.')).toBe('por un precio de S/ 3,000.');
    expect(customerText('cuesta PEN 1500 y S/3,000')).toBe('cuesta S/ 1,500 y S/ 3,000');
    expect(customerText('son 3.000 soles')).toBe('son S/ 3,000');
    expect(customerText('S/ 1,250.50 en total')).toBe('S/ 1,250.5 en total');
    expect(customerText('durante 90 días y 3 sesiones')).toBe('durante 90 días y 3 sesiones');
  });
  it('quita los códigos internos del catálogo', () => {
    expect(customerText('el paquete "Desarrollo de tesis" (paquete-5) es el más adecuado', catalog))
      .toBe('el paquete "Desarrollo de tesis" es el más adecuado');
  });
  it('quita el código aunque use un guion tipográfico o vaya suelto', () => {
    expect(customerText('el paquete Inicio de investigación (paquete‑4) incluye la matriz', catalog))
      .toBe('el paquete Inicio de investigación incluye la matriz');
    expect(customerText('te recomiendo el paquete–4 para empezar', catalog))
      .toBe('te recomiendo el Inicio de investigación para empezar');
    expect(customerText('elige paquete-5.', catalog)).toBe('elige Desarrollo de tesis.');
  });
});

describe('Formato de WhatsApp', () => {
  it('resalta los paquetes en negrita sin duplicar comillas ni asteriscos', () => {
    expect(whatsappFormat('Te recomiendo “Desarrollo de tesis”. También *Inicio de investigación*.', catalog.map(c => c.name)))
      .toBe('Te recomiendo *Desarrollo de tesis*. También *Inicio de investigación*.');
    expect(whatsappFormat('Organizamos tu desarrollo de tesis por etapas.', ['Desarrollo de tesis']))
      .toBe('Organizamos tu desarrollo de tesis por etapas.');
  });
  it('separa un bloque largo en párrafos de hasta dos oraciones', () => {
    const block = 'Para un acompañamiento continuo, el paquete indicado es Desarrollo de tesis. Incluye asesoría integral durante 90 días. Abarca el plan de investigación y el seguimiento por capítulos. También la preparación para la sustentación. ¿Cuál es tu carrera?';
    const paragraphs = whatsappFormat(block).split('\n\n');
    expect(paragraphs).toHaveLength(3);
    expect(paragraphs[1]).toBe('Abarca el plan de investigación y el seguimiento por capítulos. También la preparación para la sustentación.');
    expect(paragraphs.at(-1)).toBe('¿Cuál es tu carrera?');
  });
  it('arma el mensaje real del negociador con S/, sin códigos y con el paquete resaltado', () => {
    const reply = 'Para un acompañamiento continuo y considerando que quieres investigar aplicaciones de inteligencia artificial, el paquete "Desarrollo de tesis" (paquete-5) es el más adecuado. Incluye asesoría integral durante 90 días, con planificación, seguimiento por capítulos y preparación para la sustentación, a un costo de 3000 PEN. ¿Cuál es la fecha límite que manejas?';
    const text = whatsappText({ reply, catalog });
    expect(text).toContain('*Desarrollo de tesis*');
    expect(text).toContain('S/ 3,000');
    expect(text).not.toMatch(/PEN|paquete-5/);
    expect(text.split('\n\n').length).toBeGreaterThan(1);
  });
});
