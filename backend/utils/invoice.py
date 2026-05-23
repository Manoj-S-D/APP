"""PDF invoice generation using ReportLab."""
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.enums import TA_RIGHT, TA_CENTER, TA_LEFT
from io import BytesIO
from datetime import datetime


def _money(n):
    return f"Rs. {float(n):,.2f}"


def generate_invoice_pdf(order: dict, customer: dict, settings: dict) -> bytes:
    """Generate a tax invoice PDF for an order and return as bytes."""
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        topMargin=15 * mm, bottomMargin=15 * mm,
        leftMargin=15 * mm, rightMargin=15 * mm,
        title=f"Invoice {order.get('id', '')[:8]}"
    )
    
    styles = getSampleStyleSheet()
    h_small = ParagraphStyle('h_small', parent=styles['Heading3'], textColor=colors.HexColor('#14532D'), fontSize=11, leading=14, spaceAfter=4)
    body = ParagraphStyle('body', parent=styles['Normal'], fontSize=9, leading=12)
    body_right = ParagraphStyle('body_right', parent=body, alignment=TA_RIGHT)
    small = ParagraphStyle('small', parent=body, fontSize=8, leading=10, textColor=colors.HexColor('#6B7280'))
    
    story = []
    
    business_name = settings.get('business_name') or 'Swaad Sadan Foods Pvt Ltd'
    gstin = settings.get('gstin') or 'GSTIN: Not configured'
    address = settings.get('address') or 'Mumbai, Maharashtra, India'
    phone = settings.get('phone') or '+91 98765 43210'
    email = settings.get('email') or 'hello@swaadsadan.com'
    pan = settings.get('pan') or ''
    state_code = settings.get('state_code') or '27'
    
    header_data = [[
        Paragraph(f"<b>{business_name}</b><br/><font size=8>{address}<br/>Phone: {phone} | Email: {email}<br/>GSTIN: {gstin}{(' | PAN: ' + pan) if pan else ''}</font>", body),
        Paragraph("<para alignment='right'><font color='#EA580C' size='22'><b>TAX INVOICE</b></font></para>", body_right)
    ]]
    header_table = Table(header_data, colWidths=[100*mm, 80*mm])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LINEBELOW', (0, 0), (-1, -1), 1, colors.HexColor('#EA580C')),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 10))
    
    invoice_no = f"SWD/{datetime.now().year}/{order.get('id', '')[:8].upper()}"
    invoice_date = order.get('created_at', '')
    if isinstance(invoice_date, str):
        try:
            invoice_date = datetime.fromisoformat(invoice_date.replace('Z', '+00:00')).strftime('%d %b %Y, %I:%M %p')
        except Exception:
            pass
    
    addr = order.get('delivery_address', {}) or {}
    bill_to = f"<b>{customer.get('name', 'Customer')}</b><br/>"
    if customer.get('phone'):
        bill_to += f"Phone: {customer['phone']}<br/>"
    if customer.get('email'):
        bill_to += f"Email: {customer['email']}<br/>"
    if addr.get('address_line1'):
        bill_to += f"<br/>{addr.get('address_line1', '')}<br/>{addr.get('city', '')}, {addr.get('state', '')} - {addr.get('pincode', '')}"
    
    meta_data = [[
        Paragraph(f"<b>Bill To:</b><br/>{bill_to}", body),
        Paragraph(f"<b>Invoice No:</b> {invoice_no}<br/><b>Date:</b> {invoice_date}<br/><b>Order ID:</b> {order.get('id', '')[:13]}<br/><b>Payment:</b> {order.get('payment_method', '').upper()}<br/><b>Status:</b> {order.get('status', '').replace('_', ' ').title()}", body)
    ]]
    meta_table = Table(meta_data, colWidths=[100*mm, 80*mm])
    meta_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#FFF7ED')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#E5E7EB')),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 12))
    
    gst_rate = float(settings.get('gst_rate', 5.0))
    customer_state = (addr.get('state') or '').strip()
    is_intra_state = True
    if customer_state and state_code:
        state_map = {
            'maharashtra': '27', 'mh': '27',
            'karnataka': '29', 'ka': '29',
            'tamil nadu': '33', 'tn': '33',
            'delhi': '07', 'dl': '07',
            'gujarat': '24', 'gj': '24',
            'uttar pradesh': '09', 'up': '09',
            'west bengal': '19', 'wb': '19',
            'rajasthan': '08', 'rj': '08',
            'kerala': '32', 'kl': '32',
            'telangana': '36', 'tg': '36', 'ts': '36',
            'andhra pradesh': '37', 'ap': '37',
            'punjab': '03', 'pb': '03',
            'haryana': '06', 'hr': '06',
            'madhya pradesh': '23', 'mp': '23',
        }
        cust_code = state_map.get(customer_state.lower())
        if cust_code and cust_code != state_code:
            is_intra_state = False
    
    subtotal = float(order.get('subtotal', 0))
    discount = float(order.get('discount', 0))
    delivery_charges = float(order.get('delivery_charges', 0))
    
    # GST INCLUSIVE pricing (standard for Indian restaurants):
    # menu prices already include GST. Back-calculate taxable + GST from inclusive amount.
    gross_after_discount = subtotal - discount
    if gst_rate > 0:
        taxable_amount = round(gross_after_discount / (1 + gst_rate / 100), 2)
        gst_amount = round(gross_after_discount - taxable_amount, 2)
    else:
        taxable_amount = gross_after_discount
        gst_amount = 0
    total = float(order.get('total', gross_after_discount + delivery_charges))
    
    items_data = [['#', 'Item', 'HSN', 'Qty', 'Rate', 'Amount']]
    for idx, item in enumerate(order.get('items', []), 1):
        items_data.append([
            str(idx),
            Paragraph(item.get('item_name', ''), body),
            '2106',
            str(item.get('quantity', 0)),
            _money(item.get('price', 0)),
            _money(item.get('subtotal', 0))
        ])
    
    items_table = Table(items_data, colWidths=[10*mm, 75*mm, 18*mm, 14*mm, 25*mm, 28*mm])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#EA580C')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (3, 0), (5, -1), 'RIGHT'),
        ('ALIGN', (0, 0), (0, -1), 'CENTER'),
        ('ALIGN', (2, 0), (2, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E5E7EB')),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#FAFAFA')]),
    ]))
    story.append(items_table)
    story.append(Spacer(1, 10))
    
    summary_rows = [
        ['Subtotal (incl. GST)', _money(subtotal)],
    ]
    if discount > 0:
        summary_rows.append([f"Discount ({order.get('coupon_code') or 'Applied'})", f"- {_money(discount)}"])
    summary_rows.append(['Taxable Value', _money(taxable_amount)])
    
    if is_intra_state:
        half = round(gst_amount / 2, 2)
        summary_rows.append([f'CGST @ {gst_rate / 2}%', _money(half)])
        summary_rows.append([f'SGST @ {gst_rate / 2}%', _money(gst_amount - half)])
    else:
        summary_rows.append([f'IGST @ {gst_rate}%', _money(gst_amount)])
    
    if delivery_charges > 0:
        summary_rows.append(['Delivery Charges', _money(delivery_charges)])
    
    summary_rows.append(['Grand Total', _money(total)])
    
    summary_table = Table(summary_rows, colWidths=[140*mm, 30*mm], hAlign='RIGHT')
    summary_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'RIGHT'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LINEABOVE', (0, -1), (-1, -1), 1, colors.HexColor('#EA580C')),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#FFF7ED')),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, -1), (-1, -1), 11),
        ('TOPPADDING', (0, -1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, -1), (-1, -1), 8),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 14))
    
    story.append(Paragraph("<b>Terms & Conditions</b>", h_small))
    story.append(Paragraph("• This is a computer-generated invoice and does not require a signature.<br/>"
                          "• All items are 100% vegetarian unless explicitly listed in Health Box (separate kitchen).<br/>"
                          "• Refunds, if any, will be processed within 5-7 business days to the original payment method.<br/>"
                          "• For queries, contact us at " + email + " or " + phone + ".", small))
    story.append(Spacer(1, 10))
    story.append(Paragraph("<para alignment='center'><b>Thank you for choosing Swaad Sadan!</b></para>", body))
    
    doc.build(story)
    pdf_bytes = buf.getvalue()
    buf.close()
    return pdf_bytes
