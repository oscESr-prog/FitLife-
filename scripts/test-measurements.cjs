// scripts/test-measurements.cjs
const assert = require('assert');

console.log('--- Corriendo Pruebas de Toma de Medidas y Gráficas de Evolución ---');

function computeTrends(measurements) {
  if (!measurements || measurements.length === 0) return [];

  const sorted = [...measurements].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const oldest = sorted[0];
  const latest = sorted[sorted.length - 1];

  const parts = [
    { key: 'waist_cm', label: 'Cintura' },
    { key: 'chest_cm', label: 'Pecho' },
    { key: 'leg_cm', label: 'Pierna' },
    { key: 'arm_cm', label: 'Brazo' },
    { key: 'hip_cm', label: 'Cadera' },
  ];

  return parts
    .filter((p) => latest[p.key] !== undefined && latest[p.key] !== null)
    .map((p) => {
      const firstVal = Number(oldest[p.key]) || Number(latest[p.key]);
      const currentVal = Number(latest[p.key]);
      const delta = Math.round((currentVal - firstVal) * 10) / 10;
      const pct = firstVal > 0 ? Math.round((delta / firstVal) * 1000) / 10 : 0;
      return {
        part: p.key,
        label: p.label,
        first: firstVal,
        current: currentVal,
        delta,
        percentage: pct,
        status: delta < 0 ? 'loss' : delta > 0 ? 'gain' : 'equal',
      };
    });
}

// 1. Caso sin mediciones
assert.deepStrictEqual(computeTrends([]), []);
console.log('✅ Passed: Sin mediciones devuelve lista vacía');

// 2. Caso con una sola medición (Línea base)
const baseline = [
  { id: '1', date: '2026-10-01T10:00:00.000Z', waist_cm: 85, chest_cm: 95, leg_cm: 58 },
];
const singleTrend = computeTrends(baseline);
assert.strictEqual(singleTrend.length, 3);
assert.strictEqual(singleTrend[0].delta, 0);
assert.strictEqual(singleTrend[0].status, 'equal');
console.log('✅ Passed: Línea base inicial registrada con delta 0');

// 3. Caso con progreso de pérdida (cintura) y ganancia muscular (pecho y pierna)
const history = [
  { id: '1', date: '2026-10-01T10:00:00.000Z', waist_cm: 85, chest_cm: 95, leg_cm: 58, arm_cm: 34 },
  { id: '2', date: '2026-11-01T10:00:00.000Z', waist_cm: 81.5, chest_cm: 98, leg_cm: 59.5, arm_cm: 35.5 },
];
const trends = computeTrends(history);

const waist = trends.find((t) => t.part === 'waist_cm');
assert.strictEqual(waist.first, 85);
assert.strictEqual(waist.current, 81.5);
assert.strictEqual(waist.delta, -3.5);
assert.strictEqual(waist.status, 'loss');
console.log('✅ Passed: Pérdida de cintura (-3.5 cm) identificada correctamente');

const chest = trends.find((t) => t.part === 'chest_cm');
assert.strictEqual(chest.first, 95);
assert.strictEqual(chest.current, 98);
assert.strictEqual(chest.delta, 3.0);
assert.strictEqual(chest.status, 'gain');
console.log('✅ Passed: Ganancia de pecho (+3.0 cm) identificada correctamente');

const leg = trends.find((t) => t.part === 'leg_cm');
assert.strictEqual(leg.delta, 1.5);
assert.strictEqual(leg.status, 'gain');
console.log('✅ Passed: Ganancia de pierna (+1.5 cm) identificada correctamente');

console.log('🎉 ¡Todas las pruebas de medidas y evolución pasaron con éxito!');
