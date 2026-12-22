import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { groupInvoiceIncidents, incidentBranchKey, incidentDateLabel } from '../utils/invoiceIncidentReport.js';
import { drawInvoiceIncidentTables } from '../utils/invoiceIncidentPdf.js';

const require = createRequire(import.meta.url);
const { jsPDF } = require('jspdf');
const autoTable = require('jspdf-autotable').default;
const currency = (value) => 'Bs ' + value.toFixed(2).replace('.', ',');
const incident = (overrides = {}) => ({
  codigoSucursal: 0, puntoVenta: 0, regional: 'La Paz', fecha: '2026-12-22 10:30:00',
  numeroFactura: '7066', codigoOrden: 'VFC-0000014581', persona: 'Ana Siles',
  cliente: 'Cliente de prueba', tipo: 'OBSERVADA', motivo: 'Factura observada',
  medioPago: 'EFECTIVO', importeCentavos: 10, ...overrides
});

test('agrupa y filtra regionales conservando los centavos', () => {
  const rows = [
    incident(),
    incident({ tipo: 'RECHAZADA', importeCentavos: 20 }),
    incident({ codigoSucursal: 10, regional: 'El Alto', tipo: 'PENDIENTE', importeCentavos: 300 })
  ];
  const report = groupInvoiceIncidents(rows, new Map([['000-0', 'La Paz']]), new Set(['000-0']));
  assert.equal(report.count, 2);
  assert.equal(report.totalCents, 30);
  assert.deepEqual(report.counts, { OBSERVADA: 1, RECHAZADA: 1, PENDIENTE: 0, POR_VERIFICAR: 0 });
  assert.equal(report.groups[0].regional, 'La Paz');
  assert.equal(incidentBranchKey(0, 0), '000-0');
  assert.equal(incidentBranchKey(null, 0), null);
  assert.equal(incidentDateLabel('2026-12-22 10:30:00'), '22/12/2026');
});

test('rechaza respuestas incompletas y genera tablas de varias páginas', () => {
  assert.throws(() => groupInvoiceIncidents([incident({ importeCentavos: null })]));
  const rows = Array.from({ length: 80 }, (_, index) => incident({
    numeroFactura: String(7000 + index), importeCentavos: 2500 + index,
    tipo: ['OBSERVADA', 'RECHAZADA', 'PENDIENTE', 'POR_VERIFICAR'][index % 4]
  }));
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  drawInvoiceIncidentTables(doc, autoTable, groupInvoiceIncidents(rows), 'Regionales autorizadas', currency);
  assert.ok(doc.internal.getNumberOfPages() > 1);
  assert.equal(Buffer.from(doc.output('arraybuffer')).subarray(0, 4).toString(), '%PDF');
});

test('genera un reporte vacío explícito', () => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  drawInvoiceIncidentTables(doc, autoTable, groupInvoiceIncidents([]), 'Regionales autorizadas', currency);
  assert.equal(doc.internal.getNumberOfPages(), 1);
});

test('genera el PDF cuando SEFE no pudo verificar algunas facturas', () => {
  const report = groupInvoiceIncidents([
    incident({ tipo: 'PENDIENTE', importeCentavos: 2500 }),
    incident({ tipo: 'POR_VERIFICAR', importeCentavos: 1000, motivo: 'SEFE no está disponible' })
  ]);
  assert.equal(report.counts.POR_VERIFICAR, 1);
  assert.equal(report.counts.PENDIENTE, 1);
  assert.equal(report.totalCents, 3500);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  drawInvoiceIncidentTables(doc, autoTable, report, 'Regionales autorizadas', currency);
  assert.equal(Buffer.from(doc.output('arraybuffer')).subarray(0, 4).toString(), '%PDF');
});

test('identifica el campo inválido sin perder la referencia del registro', () => {
  assert.throws(() => groupInvoiceIncidents([incident({ tipo: 'DESCONOCIDO' })]), /tipo de incidencia.*VFC-0000014581/);
  assert.throws(() => groupInvoiceIncidents([incident({ importeCentavos: null })]), /importe en centavos.*VFC-0000014581/);
});
