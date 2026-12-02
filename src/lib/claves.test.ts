import { test } from "node:test";
import assert from "node:assert/strict";
import { hashClave, verificarClave, problemaClave, nuevoToken, hashToken } from "./claves";

test("la contraseña correcta verifica y la incorrecta no", async () => {
  const h = await hashClave("cafe con leche 123");
  assert.ok(h.startsWith("scrypt$"));
  assert.equal(await verificarClave("cafe con leche 123", h), true);
  assert.equal(await verificarClave("cafe con leche 124", h), false);
  assert.equal(await verificarClave("x", null), false);
  assert.equal(await verificarClave("x", "basura"), false);
});

test("dos hashes de la misma contraseña son distintos (sal aleatoria)", async () => {
  assert.notEqual(await hashClave("misma-clave-123"), await hashClave("misma-clave-123"));
});

test("longitud mínima", () => {
  assert.ok(problemaClave("corta"));
  assert.equal(problemaClave("suficientemente-larga"), null);
});

test("tokens únicos y hash estable", () => {
  const t = nuevoToken();
  assert.notEqual(t, nuevoToken());
  assert.equal(hashToken(t), hashToken(t));
  assert.equal(hashToken(t).length, 64);
});
