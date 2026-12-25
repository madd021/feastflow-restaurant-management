const PDFDocument = require('pdfkit');

/**
 * Generate a formatted GST Tax Invoice / Canteen Bill PDF as a Buffer.
 */
function generateOrderBillPdfBuffer(order, settings = {}) {
  return new Promise((resolve, reject) => {
    try {
      const canteenName = settings?.canteenName || 'Campus Food Court & Canteen';
      const canteenAddress = settings?.address || 'Student Activity Center, Ground Floor';
      const canteenPhone = settings?.contactPhone || '+91 98765 43210';
      const canteenEmail = settings?.contactEmail || 'canteen@campus.edu';

      const doc = new PDFDocument({ margin: 42, size: 'A4' });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const left = 42;
      const contentWidth = doc.page.width - left * 2;

      // Header Banner
      doc.roundedRect(left, 36, contentWidth, 82, 8).fill('#0F172A');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(17).text(canteenName, left + 16, 48, {
        width: contentWidth - 180,
      });
      doc.fillColor('#CBD5E1').font('Helvetica').fontSize(9).text(canteenAddress, left + 16, 72);
      doc.text(`Phone: ${canteenPhone}  |  Email: ${canteenEmail}`, left + 16, 86);

      // Invoice Badge
      doc.roundedRect(left + contentWidth - 154, 48, 138, 54, 6).fill('#EA580C');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10).text('TAX INVOICE / BILL', left + contentWidth - 154, 58, {
        width: 138,
        align: 'center',
      });
      doc.fontSize(14).text(`TOKEN #${order.orderNumber}`, left + contentWidth - 154, 76, {
        width: 138,
        align: 'center',
      });

      // Order & Customer Info Box
      let y = 132;
      doc.roundedRect(left, y, contentWidth, 74, 6).fillAndStroke('#F8FAFC', '#CBD5E1');
      doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8);
      doc.text('CUSTOMER NAME', left + 14, y + 12);
      doc.text('PHONE / TOKEN REF', left + 200, y + 12);
      doc.text('DATE & TIME', left + 365, y + 12);

      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10);
      doc.text(order.customerName, left + 14, y + 24, { width: 175, height: 14, ellipsis: true });
      doc.text(order.customerPhone, left + 200, y + 24, { width: 155, height: 14, ellipsis: true });
      doc.font('Helvetica').fontSize(9).text(new Date(order.createdAt).toLocaleString('en-IN'), left + 365, y + 24, {
        width: 140,
      });

      doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8);
      doc.text('ORDER PRIORITY', left + 14, y + 46);
      doc.text('KITCHEN STATUS', left + 200, y + 46);
      doc.text('PAYMENT', left + 365, y + 46);

      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(9.5);
      doc.text(order.orderType, left + 14, y + 57);
      doc.text(order.status, left + 200, y + 57);
      const payLabel = `${(order.payment?.method || 'CASH_AT_COUNTER').replace(/_/g, ' ')} (${order.payment?.status || 'PENDING'})`;
      doc.fillColor(order.payment?.status === 'PAID' ? '#059669' : '#D97706').text(payLabel, left + 365, y + 57, {
        width: 140,
      });

      // Itemized Table Header
      y = 222;
      doc.rect(left, y, contentWidth, 24).fill('#1E293B');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9);
      doc.text('#', left + 10, y + 7, { width: 22 });
      doc.text('ITEM & COUNTER', left + 34, y + 7, { width: 240 });
      doc.text('QTY', left + 280, y + 7, { width: 45, align: 'center' });
      doc.text('RATE (INR)', left + 335, y + 7, { width: 80, align: 'right' });
      doc.text('AMOUNT (INR)', left + 420, y + 7, { width: 82, align: 'right' });

      y += 28;
      (order.items || []).forEach((item, idx) => {
        doc.font('Helvetica-Bold').fontSize(9.5);
        const nameHeight = doc.heightOfString(item.itemName || '', { width: 240 });
        const rowHeight = Math.max(30, nameHeight + 18);
        if (y + rowHeight > doc.page.height - 150) {
          doc.addPage();
          y = 44;
        }
        if (idx % 2 === 1) {
          doc.rect(left, y - 4, contentWidth, rowHeight - 2).fill('#F8FAFC');
        }
        doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(9.5).text(String(idx + 1), left + 10, y + 2, { width: 22 });
        doc.text(item.itemName, left + 34, y, { width: 240 });
        doc.fillColor('#64748B').font('Helvetica').fontSize(8).text(`${item.stationName} (${item.itemCategory})`, left + 34, y + nameHeight + 2, {
          width: 240,
          height: 11,
          ellipsis: true,
        });
        doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(9.5);
        doc.text(String(item.quantity), left + 280, y + 4, { width: 45, align: 'center' });
        doc.font('Helvetica').text(`Rs. ${Number(item.unitPrice).toFixed(2)}`, left + 335, y + 4, { width: 80, align: 'right' });
        doc.font('Helvetica-Bold').text(`Rs. ${Number(item.subtotal).toFixed(2)}`, left + 420, y + 4, { width: 82, align: 'right' });
        y += rowHeight;
      });

      // Totals Summary Box
      y += 10;
      if (y > doc.page.height - 150) {
        doc.addPage();
        y = 44;
      }

      const gstRateVal = Number(order.gstRate || 5);
      const halfGstRate = (gstRateVal / 2).toFixed(2);
      const halfGstAmt = (Number(order.gstAmount || 0) / 2).toFixed(2);

      doc.moveTo(left, y).lineTo(left + contentWidth, y).strokeColor('#CBD5E1').stroke();
      y += 14;

      const summaryX = left + contentWidth - 230;
      const hasDiscount = Number(order.pointsDiscount || 0) > 0;
      const hasEarned = Number(order.pointsEarned || 0) > 0;
      const boxHeight = 108 + (hasDiscount ? 18 : 0) + (hasEarned ? 16 : 0);
      doc.roundedRect(summaryX, y, 230, boxHeight, 8).fillAndStroke('#F8FAFC', '#CBD5E1');
      doc.fillColor('#475569').font('Helvetica').fontSize(9.5);
      doc.text('Taxable Subtotal:', summaryX + 14, y + 12);
      doc.text(`Rs. ${Number(order.subtotal).toFixed(2)}`, summaryX + 120, y + 12, { width: 96, align: 'right' });

      doc.text(`CGST (${halfGstRate}%):`, summaryX + 14, y + 30);
      doc.text(`Rs. ${halfGstAmt}`, summaryX + 120, y + 30, { width: 96, align: 'right' });

      doc.text(`SGST (${halfGstRate}%):`, summaryX + 14, y + 48);
      doc.text(`Rs. ${halfGstAmt}`, summaryX + 120, y + 48, { width: 96, align: 'right' });

      let totalRowY = y + 68;
      if (hasDiscount) {
        doc.fillColor('#059669').font('Helvetica-Bold').fontSize(9.5);
        doc.text('Points Discount:', summaryX + 14, totalRowY);
        doc.text(`-Rs. ${Number(order.pointsDiscount).toFixed(2)}`, summaryX + 120, totalRowY, { width: 96, align: 'right' });
        totalRowY += 18;
      }

      doc.rect(summaryX + 10, totalRowY, 210, 30).fill('#EA580C');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11);
      doc.text('GRAND TOTAL:', summaryX + 18, totalRowY + 9);
      doc.text(`Rs. ${Number(order.totalAmount).toFixed(2)}`, summaryX + 115, totalRowY + 9, { width: 96, align: 'right' });

      if (hasEarned) {
        doc.fillColor('#B45309').font('Helvetica-Bold').fontSize(8.5);
        doc.text(
          `Points Earned (10%): +${Number(order.pointsEarned).toFixed(2)} pts`,
          summaryX + 14,
          totalRowY + 35,
          { width: 202, align: 'center' }
        );
      }

      if (order.notes) {
        doc.fillColor('#475569').font('Helvetica-Bold').fontSize(8.5).text('COOKING NOTES:', left, y + 12);
        doc.font('Helvetica').fontSize(9).text(order.notes, left, y + 25, { width: 250 });
      }
      if (order.payment?.transactionRef) {
        doc.fillColor('#475569').font('Helvetica-Bold').fontSize(8.5).text('TRANSACTION REF:', left, y + 54);
        doc.font('Helvetica').fontSize(9).text(order.payment.transactionRef, left, y + 67, { width: 250 });
      }

      // Footer
      const footerY = Math.min(doc.page.height - 60, y + 135);
      doc.moveTo(left, footerY).lineTo(left + contentWidth, footerY).strokeColor('#E2E8F0').stroke();
      doc.fillColor('#64748B').font('Helvetica').fontSize(8.5).text(
        `Generated on ${new Date().toLocaleString('en-IN')}  •  Official GST Tax Invoice  •  ${canteenName}`,
        left,
        footerY + 10,
        { width: contentWidth, align: 'center' }
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateOrderBillPdfBuffer };
