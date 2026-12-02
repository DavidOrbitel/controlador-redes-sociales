import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularEstadoCuenta, peorSemaforo } from "./semaforo";

const HOY = "2026-12-02";

test("verde con la semana cubierta y sin retrasos", () => {
  const e = calcularEstadoCuenta(2, [
    { fecha: "2026-12-02", estado: "programada" },
    { fecha: "2026-12-05", estado: "diseno" },
    { fecha: "2026-11-30", estado: "publicada" },
  ], HOY);
  assert.equal(e.color, "verde");
  assert.equal(e.cubiertas, 2);
});

test("rojo si hay una publicación vencida aunque la semana esté cubierta", () => {
  const e = calcularEstadoCuenta(1, [
    { fecha: "2026-12-03", estado: "programada" },
    { fecha: "2026-12-01", estado: "diseno" },
  ], HOY);
  assert.equal(e.color, "rojo");
  assert.equal(e.vencidas, 1);
});

test("rojo si se cubre menos de la mitad", () => {
  assert.equal(calcularEstadoCuenta(4, [{ fecha: "2026-12-04", estado: "programada" }], HOY).color, "rojo");
});

test("ámbar con cobertura parcial", () => {
  const e = calcularEstadoCuenta(3, [
    { fecha: "2026-12-03", estado: "programada" },
    { fecha: "2026-12-06", estado: "redaccion" },
  ], HOY);
  assert.equal(e.color, "ambar");
});

test("ámbar si hay revisión del cliente en menos de 48 h", () => {
  const e = calcularEstadoCuenta(1, [{ fecha: "2026-12-04", estado: "revision_cliente" }], HOY);
  assert.equal(e.color, "ambar");
});

test("las ideas no cuentan como cubiertas ni lo de dentro de 7 días", () => {
  const e = calcularEstadoCuenta(2, [
    { fecha: "2026-12-03", estado: "idea" },
    { fecha: "2026-12-09", estado: "programada" },
  ], HOY);
  assert.equal(e.cubiertas, 0);
  assert.equal(e.color, "rojo");
});

test("peorSemaforo elige el más grave", () => {
  assert.equal(peorSemaforo(["verde", "ambar", "verde"]), "ambar");
  assert.equal(peorSemaforo(["ambar", "rojo"]), "rojo");
  assert.equal(peorSemaforo([]), "verde");
});
