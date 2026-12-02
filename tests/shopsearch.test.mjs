import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAmazon, searchOtto } from '../api/_lib/imgsearch.js';

const web = results => async () => ({ web: { results } });

test('Amazon: nur Produktseiten mit ASIN, passend zum Suchbegriff, ohne Bild und Preis', async () => {
  const r = await searchAmazon('Tonies Weihnachten', { fetchJson: web([
    { url: 'https://www.amazon.de/tonies-Weihnachtslieder-H%C3%B6rfigur/dp/B08ABCDEF1', title: 'Amazon.de: tonies Weihnachten Hörfigur mit Liedern' },
    { url: 'https://www.amazon.de/dp/B08ABCDEF1?th=1', title: 'tonies Weihnachten doppelt' },
    { url: 'https://www.amazon.de/s?k=tonies', title: 'Suche tonies' },
    { url: 'https://www.amazon.de/dp/B09ZZZZZZ9', title: 'Kaffeemaschine Edelstahl' },
  ]) });
  assert.equal(r.length, 1);
  assert.equal(r[0].url, 'https://www.amazon.de/dp/B08ABCDEF1');
  assert.equal(r[0].image, null);
  assert.equal(r[0].price, null);
  assert.match(r[0].t, /^tonies Weihnachten/);
});

test('Otto: Produktseiten lesen, Preis und Bild übernehmen, sonst Titel und Vorschaubild', async () => {
  const read = async url => (url.includes('S0A') ? { title: 'tonies Hörfigur Weihnachtslieder', price: 16.99, currency: 'EUR', imageUrl: 'https://i.otto.de/a.jpg' } : null);
  const load = async u => ({ type: 'image/jpeg', data: 'x'.repeat(10), source: u });
  const r = await searchOtto('tonies weihnachtslieder', { read, load, fetchJson: web([
    { url: 'https://www.otto.de/p/tonies-hoerfigur-weihnachtslieder-S0A/', title: 'tonies Hörfigur Weihnachtslieder | OTTO' },
    { url: 'https://www.otto.de/p/tonies-weihnachtslieder-2-S0B/#variationId=1', title: 'tonies Weihnachtslieder 2 | OTTO', thumbnail: { src: 'https://imgs.search.brave.com/b.jpg' } },
    { url: 'https://www.otto.de/suche/tonies/', title: 'tonies bei OTTO' },
  ]) });
  assert.equal(r.length, 2);
  assert.equal(r[0].price, 16.99);
  assert.equal(r[0].image.source, 'https://i.otto.de/a.jpg');
  assert.equal(r[1].t, 'tonies Weihnachtslieder 2');
  assert.equal(r[1].image.source, 'https://imgs.search.brave.com/b.jpg');
  assert.equal(r[1].url, 'https://www.otto.de/p/tonies-weihnachtslieder-2-S0B/');
});

test('Amazon: gekürzter Titel kommt aus der Adresse', async () => {
  const r = await searchAmazon('Tonies Weihnachten', { fetchJson: web([
    { url: 'https://www.amazon.de/tonies-Weihnachtslieder-Rolf-Zuckowski-H%C3%B6rfigur-Toniebox/dp/B08ABCDEF1', title: 'Amazon.de: tonies Weihnachten Hörfigur …' },
  ]) });
  assert.equal(r[0].t, 'tonies Weihnachtslieder Rolf Zuckowski Hörfigur Toniebox');
});

test('Amazon: Bilder aus der Bildersuche, ohne Amazon, nur zum passenden Treffer', async () => {
  const asked = [];
  const images = async q => { asked.push(q); return q === 'Tonies Weihnachten' ? { results: [
    { title: 'Weihnachtslieder Rolf Zuckowski Tonie Hörfigur', url: 'https://www.amazon.de/x', properties: { url: 'https://m.media-amazon.com/a.jpg' }, meta_url: { hostname: 'www.amazon.de' } },
    { title: 'tonies Weihnachtslieder Rolf Zuckowski Hörfigur', url: 'https://tonies.com/de-de/tonies/rolf', properties: { url: 'https://tonies.com/r.jpg' }, meta_url: { hostname: 'tonies.com' } },
    { title: 'Kaffeemaschine', url: 'https://shop.de/k', properties: { url: 'https://shop.de/k.jpg' }, meta_url: { hostname: 'shop.de' } },
  ] } : { results: [] }; };
  const load = async u => ({ type: 'image/jpeg', data: 'x'.repeat(10), source: u });
  const r = await searchAmazon('Tonies Weihnachten', { images, load, fetchJson: web([
    { url: 'https://www.amazon.de/tonies-Weihnachtslieder-Rolf-Zuckowski-H%C3%B6rfigur/dp/B08ABCDEF1', title: 'tonies Weihnachtslieder Rolf Zuckowski Hörfigur' },
    { url: 'https://www.amazon.de/tonies-Weihnachten-Bibi-Tina/dp/B08ABCDEF2', title: 'tonies Weihnachten mit Bibi und Tina' },
  ]) });
  assert.equal(r[0].image.source, 'tonies.com');
  assert.equal(r[1].image, null);
  assert.ok(asked.includes('tonies Weihnachten mit Bibi und Tina'));
});

test('Wunschsuche: Otto wie bisher, Vertbaudet und Spielemax in einer zweiten Suche, höchstens zwei (Dev 143)', async () => {
  const asked = [];
  const fetchJson = async q => { asked.push(q); return q.startsWith('site:otto.de') ? { web: { results: [
    { url: 'https://www.otto.de/p/holzeisenbahn-set-S0A/', title: 'Holzeisenbahn Set | OTTO' },
  ] } } : { web: { results: [
    { url: 'https://www.spielemax.de/holzeisenbahn-set-123.html', title: 'Holzeisenbahn Set bei Spielemax' },
    { url: 'https://www.vertbaudet.de/ratgeber/holzeisenbahn', title: 'Holzeisenbahn Ratgeber' },
    { url: 'https://www.vertbaudet.de/holzeisenbahn-set-kinder.htm', title: 'Holzeisenbahn Set' },
    { url: 'https://www.mytoys.de/holzeisenbahn-set', title: 'Holzeisenbahn Set' },
  ] } }; };
  const read = async url => (url.includes('vertbaudet') ? null : { title: 'Holzeisenbahn Set', price: 39.99, currency: 'EUR', imageUrl: 'https://img.example/a.jpg' });
  const load = async u => ({ type: 'image/jpeg', data: 'x'.repeat(10), source: u });
  const r = await searchOtto('Holzeisenbahn Set', { read, load, fetchJson, partners: true });
  assert.equal(asked.length, 2);
  assert.equal(asked[0], 'site:otto.de Holzeisenbahn Set');
  assert.equal(asked[1], 'Holzeisenbahn Set site:vertbaudet.de OR site:spielemax.de');
  assert.deepEqual(r.map(x => x.host), ['otto.de', 'spielemax.de']);
  assert.equal(r[1].url, 'https://www.spielemax.de/holzeisenbahn-set-123.html');
});

test('Wunschsuche: Treffer ohne Bild bekommen ein Foto aus der Bildersuche', async () => {
  const fetchJson = async q => (q.startsWith('site:otto.de') ? { web: { results: [{ url: 'https://www.otto.de/p/favson-zaubertafel-S0C/', title: 'Favson Zaubertafel Magnetische Maltafel | OTTO' }] } } : { web: { results: [] } });
  const images = async () => ({ results: [{ title: 'Favson Zaubertafel Magnetische Maltafel', url: 'https://shop.example/z', properties: { url: 'https://shop.example/z.jpg' }, meta_url: { hostname: 'shop.example' } }] });
  const load = async u => ({ type: 'image/jpeg', data: 'x'.repeat(10), source: u });
  const r = await searchOtto('Zauber Maltafel', { read: async () => null, load, fetchJson, images, partners: true });
  assert.equal(r.length, 1);
  assert.equal(r[0].host, 'otto.de');
  assert.equal(r[0].image.source, 'shop.example');
});

test('Eingeben: Shop im Wunschtext sucht genau dort und liefert Link, Preis und Bild (Dev 143)', async () => {
  const { shopHit, shopInText } = await import('../api/_lib/imgsearch.js');
  assert.deepEqual(shopInText('Zauber Maltafel vertbaudet'), { site: 'vertbaudet.de', rest: 'Zauber Maltafel' });
  assert.equal(shopInText('Zauber Maltafel bei Spielemax').rest, 'Zauber Maltafel');
  assert.equal(shopInText('Zauber Maltafel'), null);
  const asked = [];
  const fetchJson = async q => { asked.push(q); return { web: { results: [
    { url: 'https://www.vertbaudet.de/zaubertafel-maltafel-kinder.htm?ProductId=1', title: 'Zauber Maltafel für Kinder' },
  ] } }; };
  const read = async () => ({ title: 'Magnetische Zauber Maltafel', price: 19.99, currency: 'EUR', imageUrl: 'https://img.vertbaudet.de/a.jpg' });
  const r = await shopHit('Zauber Maltafel vertbaudet', { fetchJson, read });
  assert.equal(asked[0], 'site:vertbaudet.de Zauber Maltafel');
  assert.equal(r.host, 'vertbaudet.de');
  assert.equal(r.url, 'https://www.vertbaudet.de/zaubertafel-maltafel-kinder.htm?ProductId=1');
  assert.equal(r.price, 19.99);
  assert.equal(r.img, 'https://img.vertbaudet.de/a.jpg');
});
