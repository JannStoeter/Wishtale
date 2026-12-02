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

test('Wunschsuche: Vertbaudet und Spielemax in derselben Suche, nur gelesene Produktseiten, höchstens zwei (Dev 143)', async () => {
  const asked = [];
  const fetchJson = async q => { asked.push(q); return { web: { results: [
    { url: 'https://www.otto.de/p/holzeisenbahn-set-S0A/', title: 'Holzeisenbahn Set | OTTO' },
    { url: 'https://www.spielemax.de/holzeisenbahn-set-123.html', title: 'Holzeisenbahn Set bei Spielemax' },
    { url: 'https://www.vertbaudet.de/ratgeber/holzeisenbahn', title: 'Holzeisenbahn Ratgeber' },
    { url: 'https://www.vertbaudet.de/holzeisenbahn-set-kinder.htm', title: 'Holzeisenbahn Set' },
    { url: 'https://www.mytoys.de/holzeisenbahn-set', title: 'Holzeisenbahn Set' },
  ] } }; };
  const read = async url => (url.includes('vertbaudet') ? null : { title: 'Holzeisenbahn Set', price: 39.99, currency: 'EUR', imageUrl: 'https://img.example/a.jpg' });
  const load = async u => ({ type: 'image/jpeg', data: 'x'.repeat(10), source: u });
  const r = await searchOtto('Holzeisenbahn Set', { read, load, fetchJson, partners: true });
  assert.equal(asked.length, 1);
  assert.match(asked[0], /site:otto\.de OR site:vertbaudet\.de OR site:spielemax\.de/);
  assert.deepEqual(r.map(x => x.host), ['otto.de', 'spielemax.de']);
  assert.equal(r[1].url, 'https://www.spielemax.de/holzeisenbahn-set-123.html');
});

test('Wunschsuche: liefert die kombinierte Suche nichts, fragt Wishtale nur Otto', async () => {
  const asked = [];
  const fetchJson = async q => { asked.push(q); return q.startsWith('site:otto.de') ? { web: { results: [{ url: 'https://www.otto.de/p/teddy-S0C/', title: 'Teddy Bär | OTTO' }] } } : { web: { results: [] } }; };
  const r = await searchOtto('Teddy Bär', { read: async () => null, load: async () => null, fetchJson, partners: true });
  assert.equal(asked.length, 2);
  assert.equal(r.length, 1);
  assert.equal(r[0].host, 'otto.de');
});
