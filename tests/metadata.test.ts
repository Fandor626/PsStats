import assert from "node:assert/strict";
import { test } from "node:test";
import { isPrivateAddress, parsePublicUrl } from "../src/server/metadata/net.ts";
import { parseGamePage } from "../src/server/metadata/parse.ts";

test("приватні й локальні адреси відхиляються", () => {
  for (const ip of [
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254",
    "0.0.0.0", "100.64.0.1", "::1", "::", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:7f00:1",
    "::ffff:10.0.0.1", "not-an-ip",
  ]) assert.equal(isPrivateAddress(ip), true, ip);
});

test("публічні адреси дозволені", () => {
  for (const ip of ["8.8.8.8", "93.184.216.34", "172.32.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"]) {
    assert.equal(isPrivateAddress(ip), false, ip);
  }
});

test("parsePublicUrl відхиляє небезпечні посилання", () => {
  for (const u of [
    "ftp://example.com", "file:///etc/passwd", "http://localhost/x", "http://127.0.0.1/",
    "http://[::1]/", "http://169.254.169.254/latest", "https://user:pw@example.com/", "https://example.com:8080/",
    "javascript:alert(1)", "abc", "http://foo.internal/",
  ]) assert.equal(parsePublicUrl(u), null, u);
  assert.ok(parsePublicUrl("https://example.com/game"));
});

test("розбір JSON-LD VideoGame", () => {
  const html = `<html><head><script type="application/ld+json">
    {"@context":"https://schema.org","@graph":[{"@type":"WebSite"},{"@type":"VideoGame","name":"Stray",
    "author":{"@type":"Organization","name":"BlueTwelve Studio"},"publisher":[{"name":"Annapurna Interactive"}],
    "description":"Cat &amp; robots","image":"/img/stray.jpg"}]}</script></head></html>`;
  const m = parseGamePage(html, "https://site.test/games/stray");
  assert.deepEqual(m, {
    title: "Stray", developer: "BlueTwelve Studio", publisher: "Annapurna Interactive",
    description: "Cat & robots", coverUrl: "https://site.test/img/stray.jpg",
  });
});

test("запасний розбір OpenGraph і відмова від http-обкладинки", () => {
  const html = `<meta content="Bloodborne" property="og:title"><meta property='og:image' content='http://x.test/a.jpg'>
    <meta name="description" content="Dark &quot;hunt&quot;">`;
  const m = parseGamePage(html, "https://site.test/");
  assert.equal(m.title, "Bloodborne");
  assert.equal(m.description, 'Dark "hunt"');
  assert.equal(m.coverUrl, null);
});

test("сміття не ламає розбір", () => {
  const m = parseGamePage('<script type="application/ld+json">{oops</script>', "https://site.test/");
  assert.equal(m.title, null);
});
