// Kitabxanasız minimal PDF yaradıcı: hər səhifə = bir JPEG (A4-ə sığdırılır)
// pages: [{ jpeg: Uint8Array, w: number, h: number }]
function buildPdf(pages) {
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [];
  let pos = 0;
  const push = (d) => {
    if (typeof d === 'string') d = enc.encode(d);
    parts.push(d);
    pos += d.length;
  };
  const begin = (n) => { offsets[n] = pos; push(`${n} 0 obj\n`); };

  push(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const A = 595.28, B = 841.89;
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');

  begin(1); push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  begin(2); push(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>\nendobj\n`);

  pages.forEach((p, i) => {
    const po = 3 + i * 3, co = po + 1, io = po + 2;
    const land = p.w > p.h;
    const pw = land ? B : A, ph = land ? A : B;
    const s = Math.min(pw / p.w, ph / p.h);
    const dw = p.w * s, dh = p.h * s;
    const x = (pw - dw) / 2, y = (ph - dh) / 2;
    const content = `q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;

    begin(po);
    push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw.toFixed(2)} ${ph.toFixed(2)}] ` +
         `/Resources << /XObject << /Im0 ${io} 0 R >> >> /Contents ${co} 0 R >>\nendobj\n`);
    begin(co);
    push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
    begin(io);
    push(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB ` +
         `/BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
    push(p.jpeg);
    push('\nendstream\nendobj\n');
  });

  const total = 3 + pages.length * 3;
  const xrefPos = pos;
  let xref = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let n = 1; n < total; n++) xref += String(offsets[n]).padStart(10, '0') + ' 00000 n \n';
  push(xref);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);
  return parts;
}

if (typeof module !== 'undefined') module.exports = { buildPdf };
