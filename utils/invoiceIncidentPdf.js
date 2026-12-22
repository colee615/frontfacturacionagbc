import { incidentDateLabel } from './invoiceIncidentReport.js';

// The caller adds the application header and footer after all pages are laid out.
export function drawInvoiceIncidentTables(doc, autoTable, report, scope, formatCurrency) {
  const margin = { left: 10, right: 10, top: 44, bottom: 16 };
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(65, 78, 94);
  const scopeLines = doc.splitTextToSize(scope, doc.internal.pageSize.getWidth() - 20);
  doc.text(scopeLines.slice(0, 2), 10, 44);
  const verification = report.verificacionSefe;
  if (verification) {
    const date = new Date(verification.consultadoEn);
    const when = Number.isNaN(date.getTime()) ? '' : date.toLocaleString('es-BO', { timeZone: 'America/La_Paz' });
    const line = 'Consulta SEFE: ' + when + ' | Por verificar en este reporte: ' + (report.counts.POR_VERIFICAR || 0);
    doc.text(line, 10, 46 + Math.min(scopeLines.length, 2) * 3);
  }

  autoTable(doc, {
    startY: verification ? (scopeLines.length > 1 ? 58 : 54) : (scopeLines.length > 1 ? 52 : 48),
    margin,
    theme: 'grid',
    head: [['Observadas', 'Rechazadas', 'Pendientes', 'Por verificar', 'Total registros', 'Importe registros']],
    body: [[
      String(report.counts.OBSERVADA),
      String(report.counts.RECHAZADA),
      String(report.counts.PENDIENTE),
      String(report.counts.POR_VERIFICAR || 0),
      String(report.count),
      formatCurrency(report.totalCents / 100)
    ]],
    styles: { fontSize: 9, cellPadding: 2, textColor: [32, 50, 70], halign: 'center' },
    headStyles: { fillColor: [225, 237, 239], textColor: [22, 69, 74] },
    bodyStyles: { fontStyle: 'bold' }
  });

  if (!report.groups.length) {
    doc.setFontSize(10);
    doc.text('Sin incidencias para los filtros seleccionados.', 10, doc.lastAutoTable.finalY + 9);
    return;
  }

  report.groups.forEach((group) => {
    let startY = doc.lastAutoTable.finalY + 6;
    if (startY > pageHeight - 45) {
      doc.addPage();
      startY = margin.top;
    }
    const [branch, point] = (group.code || '').split('-');
    const location = branch ? 'Sucursal ' + branch + ' · PV ' + point : 'Sin código de sucursal';
    const groupLabel = `${group.regional}  |  ${location}  |  ${group.rows.length} registro(s)  |  ${formatCurrency(group.totalCents / 100)}`;
    autoTable(doc, {
      startY,
      margin,
      theme: 'grid',
      head: [
        [{ content: groupLabel, colSpan: 8, styles: { fillColor: [25, 103, 108], textColor: [255, 255, 255], halign: 'left', fontSize: 9 } }],
        ['Fecha', 'Factura', 'Orden', 'Persona / cajero', 'Cliente', 'Estado y motivo', 'Medio de pago', 'Total factura']
      ],
      body: group.rows.map((row) => [
        incidentDateLabel(row.fecha),
        row.numeroFactura || 'Sin número',
        row.codigoOrden || 'Sin orden',
        row.persona || 'Sin usuario',
        row.cliente || 'Sin cliente',
        `${row.tipo.replace('_', ' ')}\n${row.motivo || row.estadoFactura || '-'}`,
        row.medioPago || '-',
        formatCurrency(row.importeCentavos / 100)
      ]),
      styles: { fontSize: 7.5, cellPadding: 1.4, overflow: 'linebreak', textColor: [32, 50, 70], lineColor: [207, 216, 223] },
      headStyles: { fillColor: [235, 240, 243], textColor: [32, 50, 70], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [247, 249, 250] },
      columnStyles: {
        0: { cellWidth: 23 },
        1: { cellWidth: 18 },
        2: { cellWidth: 32 },
        3: { cellWidth: 39 },
        4: { cellWidth: 43 },
        5: { cellWidth: 61 },
        6: { cellWidth: 30 },
        7: { cellWidth: 31, halign: 'right' }
      },
      showHead: 'everyPage',
      rowPageBreak: 'avoid'
    });
  });
}
