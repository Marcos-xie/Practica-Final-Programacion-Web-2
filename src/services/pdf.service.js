import PDFDocument from 'pdfkit';

export const generateDeliveryNotePdf = (deliveryNote) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const buffers = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      doc.fontSize(20).text('ALBARÁN', { align: 'center' });
      doc.moveDown();

      doc.fontSize(12).text(`Fecha: ${new Date(deliveryNote.workDate).toLocaleDateString('es-ES')}`);
      doc.text(`Tipo: ${deliveryNote.format === 'hours' ? 'Horas' : 'Material'}`);
      doc.moveDown();

      doc.fontSize(14).text('Datos de la empresa', { underline: true });
      if (deliveryNote.company) {
        doc.fontSize(10);
        doc.text(`Empresa: ${deliveryNote.company.name || ''}`);
        doc.text(`CIF: ${deliveryNote.company.cif || ''}`);
      }
      doc.moveDown();

      doc.fontSize(14).text('Datos del cliente', { underline: true });
      if (deliveryNote.client) {
        doc.fontSize(10);
        doc.text(`Cliente: ${deliveryNote.client.name || ''}`);
        doc.text(`CIF: ${deliveryNote.client.cif || ''}`);
        doc.text(`Email: ${deliveryNote.client.email || ''}`);
        if (deliveryNote.client.address) {
          const addr = deliveryNote.client.address;
          doc.text(`Dirección: ${addr.street || ''} ${addr.number || ''}, ${addr.postal || ''} ${addr.city || ''}`);
        }
      }
      doc.moveDown();

      doc.fontSize(14).text('Datos del proyecto', { underline: true });
      if (deliveryNote.project) {
        doc.fontSize(10);
        doc.text(`Proyecto: ${deliveryNote.project.name || ''}`);
        doc.text(`Código: ${deliveryNote.project.projectCode || ''}`);
      }
      doc.moveDown();

      doc.fontSize(14).text('Detalle del albarán', { underline: true });
      doc.fontSize(10);
      doc.text(`Descripción: ${deliveryNote.description}`);

      if (deliveryNote.format === 'material') {
        doc.text(`Material: ${deliveryNote.material || ''}`);
        doc.text(`Cantidad: ${deliveryNote.quantity || ''} ${deliveryNote.unit || ''}`);
      } else {
        if (deliveryNote.hours) {
          doc.text(`Horas totales: ${deliveryNote.hours}`);
        }
        if (deliveryNote.workers && deliveryNote.workers.length > 0) {
          doc.moveDown(0.5);
          doc.text('Trabajadores:');
          deliveryNote.workers.forEach((w) => {
            doc.text(`  - ${w.name}: ${w.hours}h`);
          });
        }
      }

      doc.moveDown();

      if (deliveryNote.signed) {
        doc.fontSize(14).text('Firma', { underline: true });
        doc.fontSize(10);
        doc.text(`Firmado el: ${new Date(deliveryNote.signedAt).toLocaleDateString('es-ES')}`);
        if (deliveryNote.signatureUrl) {
          doc.text(`URL de firma: ${deliveryNote.signatureUrl}`);
        }
      }

      doc.moveDown(2);
      doc.fontSize(8).text(`Generado automáticamente por BildyApp - ${new Date().toISOString()}`, { align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
