import { test } from "node:test";
import assert from "node:assert/strict";
import { aSlug, lineas, entero, numero, esColor, ErrorFormulario } from "./formularios";

test("aSlug quita tildes y símbolos", () => {
  assert.equal(aSlug("Viñas del Alto"), "vinas-del-alto");
  assert.equal(aSlug("  Clínica Sonríe & Co. "), "clinica-sonrie-co");
  assert.equal(aSlug("!!!"), "cliente");
});

test("lineas separa por líneas y descarta vacías", () => {
  const fd = new FormData();
  fd.set("x", "uno\n\n  dos  \r\ntres\n");
  assert.deepEqual(lineas(fd, "x"), ["uno", "dos", "tres"]);
});

test("entero valida rango", () => {
  const fd = new FormData();
  fd.set("f", "3");
  assert.equal(entero(fd, "f", { min: 1, max: 7 }), 3);
  fd.set("f", "12");
  assert.throws(() => entero(fd, "f", { min: 1, max: 7 }), ErrorFormulario);
});

test("numero acepta formato español", () => {
  assert.equal(numero("8.420", "x"), 8420);
  assert.equal(numero("4,1", "x"), 4.1);
  assert.throws(() => numero("abc", "x"), ErrorFormulario);
});

test("esColor", () => {
  assert.ok(esColor("#b4531f"));
  assert.ok(!esColor("rojo"));
});
