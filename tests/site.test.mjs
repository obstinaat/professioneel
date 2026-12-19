import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
// Zichtbare tekst: zonder scripts, styles en tags
const text = html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ');

test('is een geldig Nederlands HTML-document', () => {
  assert.match(html, /^<!DOCTYPE html>/i);
  assert.match(html, /<html lang="nl">/);
  assert.match(html, /<meta name="viewport" content="width=device-width/);
  assert.match(html, /<title>Kanker professioneel<\/title>/);
});

test('de slogan staat op de pagina', () => {
  assert.match(text, /Kanker professioneel/);
  assert.match(text, /Chantalle/);
  assert.match(text, /Timo/);
});

// Alle tekst incl. scripts (sommige teksten worden door het script ingevoegd)
const allText = html.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');

test('nergens staat dat we arts zijn', () => {
  const verboden = /\b(arts|artsen|dokter|dokters|oncoloog|oncologen|oncologie|oncologisch\w*|ziekenhuis\w*|patiënt\w*|medisch\w*|specialist\w*|chemo\w*|tumor\w*)\b/gi;
  const hits = allText.match(verboden);
  assert.equal(hits, null, `Verboden woorden gevonden: ${hits}`);
});

test('elke interne link verwijst naar een bestaand anker', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const links = [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
  assert.ok(links.length > 0);
  for (const l of links) assert.ok(ids.includes(l), `Anker #${l} bestaat niet`);
});

test('alle ids zijn uniek', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids, [...new Set(ids)]);
});

test('laadt alleen Google Fonts van buitenaf', () => {
  const ext = [...html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m => new URL(m[1]).host);
  for (const h of ext) assert.ok(['fonts.googleapis.com', 'fonts.gstatic.com'].includes(h), `Onverwachte host: ${h}`);
});

test('contactformulier heeft de verplichte velden', () => {
  for (const id of ['naam', 'email', 'bericht']) assert.match(html, new RegExp(`id="${id}"[^>]*required`));
});

test('presenteert ons als financieel consultants', () => {
  assert.match(text, /consultant/i);
  assert.match(text, /financi/i);
});

test('helpdesk saskAI staat rechtsonder en vraagt na 10 seconden of je een vraag hebt', () => {
  assert.match(html, /<aside id="sask"[^>]*>/);
  assert.match(html, /#sask\{position:fixed;right:[^;]+;bottom:/);
  assert.match(text, /saskAI/);
  assert.match(text, /Heeft u een vraag\?/);
  assert.match(html, /<symbol id="sas"/, 'avatar van saskAI ontbreekt');
  assert.match(html, /setTimeout\([^]*?sk-bub|bub\.classList\.add\('on'\)\},10000\)/);
});

test('saskAI geeft op de snelknoppen een passend antwoord', () => {
  const src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('const answers='));
  const answers = eval(src.match(/const answers=(\[[\s\S]*?\n  \]);/)[1]);
  const pick = q => answers.find(([re]) => re.test(q))?.[1] ?? '';
  assert.match(pick('Wat kost het?'), /marktconform/);
  assert.match(pick('Waarom die naam?'), /knipoog/);
  assert.match(pick('Wat doen jullie?'), /doorlichting/);
  assert.match(pick('Ben jij echt?'), /vaste antwoorden/);
  assert.equal(pick('xyz'), '');
});
