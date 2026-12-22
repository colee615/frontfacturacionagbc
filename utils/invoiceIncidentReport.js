const INCIDENT_TYPES = ['OBSERVADA', 'RECHAZADA', 'PENDIENTE', 'POR_VERIFICAR'];

export function incidentBranchKey(code, point) {
  if (code === null || code === undefined || code === '' || !/^\d+$/.test(String(code))) return null;
  const normalizedPoint = point === null || point === undefined || point === '' ? 0 : Number(point);
  if (!Number.isInteger(normalizedPoint) || normalizedPoint < 0) return null;
  return `${String(Number(code)).padStart(3, '0')}-${normalizedPoint}`;
}

export function incidentDateLabel(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '-';
}

export function groupInvoiceIncidents(rows, branchNames = new Map(), allowedBranches = null) {
  const groups = new Map();
  const counts = { OBSERVADA: 0, RECHAZADA: 0, PENDIENTE: 0, POR_VERIFICAR: 0 };
  let totalCents = 0;

  rows.forEach((row, index) => {
    const reference = row?.codigoOrden ? `orden ${String(row.codigoOrden).slice(0, 64)}` : `registro ${index + 1}`;
    if (!row || !INCIDENT_TYPES.includes(row.tipo)) {
      throw new Error(`El tipo de incidencia de ${reference} no es reconocido.`);
    }
    if (!Number.isSafeInteger(row.importeCentavos)) {
      throw new Error(`El importe en centavos de ${reference} no es válido.`);
    }
    const branchKey = incidentBranchKey(row.codigoSucursal, row.puntoVenta);
    if (allowedBranches && (!branchKey || !allowedBranches.has(branchKey))) return;

    const key = branchKey || `sin-regional:${row.regional || ''}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        regional: branchNames.get(branchKey) || row.regional || 'Sin regional',
        code: branchKey,
        rows: [],
        totalCents: 0
      });
    }
    const group = groups.get(key);
    group.rows.push(row);
    group.totalCents += row.importeCentavos;
    counts[row.tipo] += 1;
    totalCents += row.importeCentavos;
  });

  const result = Array.from(groups.values()).sort((a, b) =>
    a.regional.localeCompare(b.regional, 'es-BO') || String(a.code).localeCompare(String(b.code))
  );
  result.forEach((group) => group.rows.sort((a, b) =>
    String(b.fecha || '').localeCompare(String(a.fecha || ''))
    || String(b.numeroFactura || '').localeCompare(String(a.numeroFactura || ''), 'es-BO', { numeric: true })
  ));

  return { groups: result, counts, totalCents, count: Object.values(counts).reduce((sum, count) => sum + count, 0) };
}
