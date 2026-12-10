import { GState, jsPDF } from 'jspdf';

export interface PdfMetric {
  label: string;
  value: string;
  note: string;
}

interface ReportOptions {
  title: string;
  scope: string;
  generated: string;
  footer: string;
  pageLabel: (page: number, total: number) => string;
  logo?: string;
}

const palette = {
  ink: '#222225', muted: '#62636A', accent: '#FFD000', negative: '#A92D23',
  line: '#E2E3E7', surface: '#F5F6F8', white: '#FFFFFF',
};

// jsPDF's standard Latin fonts support accents, but not Intl's narrow spaces.
export const pdfText = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

/** A4 report layout shared by exports; all visible wording comes from the caller. */
export class PdfReport {
  readonly doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  private readonly margin = 17;
  private readonly width = 176;
  private readonly bottom = 271;
  private y = 67;

  constructor(private readonly options: ReportOptions) {
    this.doc.setProperties({ title: options.title, author: 'JS Boy', creator: 'JS Boy' });
    this.decoratePage();
  }

  private text(text: string, x: number, y: number, size = 10, bold = false, color = palette.ink, align: 'left' | 'right' = 'left') {
    this.doc.setFont('helvetica', bold ? 'bold' : 'normal');
    this.doc.setFontSize(size);
    this.doc.setTextColor(color);
    this.doc.text(pdfText(text), x, y, { align });
  }

  private lines(text: string, width: number, size: number): string[] {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(size);
    return this.doc.splitTextToSize(pdfText(text), width) as string[];
  }

  private logo(x: number, y: number, size: number, opacity = 1) {
    if (!this.options.logo) return;
    this.doc.saveGraphicsState();
    this.doc.setGState(new GState({ opacity }));
    // Clip the existing logo to its round silhouette, avoiding square black corners.
    this.doc.circle(x + size / 2, y + size / 2, size / 2, null);
    this.doc.clip();
    this.doc.discardPath();
    this.doc.addImage(this.options.logo, 'JPEG', x, y, size, size, 'js-boy-logo');
    this.doc.restoreGraphicsState();
  }

  private decoratePage() {
    this.logo(48, 108, 114, 0.035);
    this.doc.setFillColor(palette.accent);
    this.doc.rect(0, 0, 210, 3, 'F');
    this.logo(17, 13, 20);
    this.text('JS BOY', this.options.logo ? 42 : 17, 22, 15, true);
    this.text(this.options.title, 17, 45, 22, true);
    this.text(this.options.scope, 17, 53, 9, false, palette.muted);
    this.text(this.options.generated, 193, 29, 8, false, palette.muted, 'right');
    this.doc.setDrawColor(palette.line);
    this.doc.line(17, 59, 193, 59);
  }

  private ensureSpace(height: number) {
    if (this.y + height <= this.bottom) return false;
    this.doc.addPage();
    this.decoratePage();
    this.y = 67;
    return true;
  }

  metrics(items: PdfMetric[]) {
    const gap = 6;
    const cardWidth = (this.width - gap) / 2;
    for (let index = 0; index < items.length; index += 2) {
      const row = items.slice(index, index + 2);
      const notes = row.map(item => this.lines(item.note, cardWidth - 12, 9));
      const labels = row.map(item => this.lines(item.label, cardWidth - 12, 10));
      const labelHeight = Math.max(...labels.map(lines => lines.length)) * 4.5;
      const height = 25 + labelHeight + Math.max(...notes.map(lines => lines.length)) * 4;
      this.ensureSpace(height);
      row.forEach((item, column) => {
        const x = this.margin + column * (cardWidth + gap);
        this.doc.setFillColor(palette.surface);
        this.doc.roundedRect(x, this.y, cardWidth, height, 2, 2, 'F');
        labels[column].forEach((line, i) => this.text(line, x + 6, this.y + 8 + i * 4.5, 10));
        this.doc.setFont('helvetica', 'bold');
        const value = pdfText(item.value);
        this.doc.setFontSize(23);
        const valueSize = Math.min(23, 23 * (cardWidth - 12) / Math.max(this.doc.getTextWidth(value), 1));
        this.text(value, x + 6, this.y + 15 + labelHeight, valueSize, true);
        notes[column].forEach((line, i) => this.text(line, x + 6, this.y + 23 + labelHeight + i * 4, 9, false, palette.muted));
      });
      this.y += height + gap;
    }
    this.y += 5;
  }

  private section(title: string) {
    this.doc.setFillColor(palette.accent);
    this.doc.rect(this.margin, this.y - 4, 2, 5, 'F');
    this.text(title, this.margin + 5, this.y, 12, true);
    this.y += 10;
  }

  bars(title: string, items: { label: string; value: number; formatted: string }[], empty: string) {
    this.ensureSpace(28);
    this.section(title);
    if (!items.length) {
      this.paragraph(empty);
      return;
    }
    const maximum = Math.max(...items.map(item => Math.abs(item.value)), 1);
    const hasNegative = items.some(item => item.value < 0);
    const origin = this.margin + (hasNegative ? this.width / 2 : 0);
    for (const item of items) {
      if (this.ensureSpace(18)) this.section(title);
      this.text(item.label, this.margin, this.y, 10);
      this.text(item.formatted, 193, this.y, 10, true, palette.ink, 'right');
      this.doc.setFillColor(palette.surface);
      this.doc.roundedRect(this.margin, this.y + 3, this.width, 4, 1, 1, 'F');
      if (item.value !== 0) {
        const barWidth = (hasNegative ? this.width / 2 : this.width) * Math.abs(item.value) / maximum;
        this.doc.setFillColor(item.value < 0 ? palette.negative : palette.accent);
        this.doc.rect(item.value < 0 ? origin - barWidth : origin, this.y + 3, barWidth, 4, 'F');
      }
      if (hasNegative) {
        this.doc.setDrawColor(palette.muted);
        this.doc.line(origin, this.y + 3, origin, this.y + 7);
      }
      this.y += 17;
    }
    this.y += 4;
  }

  table(title: string, headers: [string, string], rows: [string, string][], empty: string, labelWidth = 119, valueAlign: 'left' | 'right' = 'right') {
    this.ensureSpace(36);
    const heading = () => {
      this.section(title);
      this.doc.setFillColor(palette.ink);
      this.doc.rect(this.margin, this.y - 5, this.width, 10, 'F');
      this.text(headers[0], this.margin + 4, this.y + 1, 9, true, palette.white);
      this.text(headers[1], valueAlign === 'right' ? 189 : this.margin + labelWidth + 12, this.y + 1, 9, true, palette.white, valueAlign);
      this.y += 5;
    };
    heading();
    if (!rows.length) {
      this.y += 8;
      this.paragraph(empty);
      return;
    }
    rows.forEach(([label, value], index) => {
      const labels = this.lines(label, labelWidth, 10);
      const values = this.lines(value, this.width - labelWidth - 16, 10);
      const count = Math.max(labels.length, values.length, 1);
      let offset = 0;
      while (offset < count) {
        if (this.ensureSpace(12)) heading();
        const available = Math.max(1, Math.floor((this.bottom - this.y - 5) / 5));
        const length = Math.min(available, count - offset);
        const height = Math.max(12, length * 5 + 5);
        if (index % 2 === 0) {
          this.doc.setFillColor(palette.surface);
          this.doc.rect(this.margin, this.y, this.width, height, 'F');
        }
        labels.slice(offset, offset + length).forEach((line, i) => this.text(line, this.margin + 4, this.y + 7 + i * 5));
        values.slice(offset, offset + length).forEach((line, i) => this.text(line, valueAlign === 'right' ? 189 : this.margin + labelWidth + 12, this.y + 7 + i * 5, 10, false, palette.ink, valueAlign));
        this.y += height;
        offset += length;
      }
    });
    this.y += 10;
  }

  paragraph(text: string) {
    for (const line of this.lines(text, this.width, 9)) {
      this.ensureSpace(5);
      this.text(line, this.margin, this.y, 9, false, palette.muted);
      this.y += 5;
    }
    this.y += 5;
  }

  finish() {
    const total = this.doc.getNumberOfPages();
    for (let page = 1; page <= total; page++) {
      this.doc.setPage(page);
      this.doc.setDrawColor(palette.line);
      this.doc.line(17, 279, 193, 279);
      this.text(this.options.footer, 17, 286, 8, false, palette.muted);
      this.text(this.options.pageLabel(page, total), 193, 286, 8, false, palette.muted, 'right');
    }
    return this.doc;
  }
}

export async function loadReportLogo(): Promise<string> {
  const response = await fetch('/assets/js-boy-logo-oficial-2026.jpg');
  if (!response.ok) throw new Error('Unable to load report logo');
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read report logo'));
    reader.readAsDataURL(blob);
  });
}
