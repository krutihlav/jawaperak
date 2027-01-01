// CS-PRIV-001: fotky z telefonů nesou v EXIF přesné GPS souřadnice garáže/dílny
// majitele. Převod na WebP dělá Cloudflare Images (i s fyzickým otočením podle
// EXIF Orientation). Na jeho výchozí chování k metadatům se ale nespoléháme,
// Cloudflare ho může změnit — EXIF a XMP z výsledku vždy vyřízneme sami.
export async function sanitizeUploadedImage(
  buffer: Uint8Array,
  images: ImagesBinding
): Promise<Uint8Array> {
  const vysledek = await images
    .input(new Blob([buffer]).stream())
    .output({ format: 'image/webp', quality: 84, anim: false });
  return odstranMetadataWebp(
    new Uint8Array(await vysledek.response().arrayBuffer())
  );
}

// Bloky nutné k zobrazení. Cokoliv jiného (EXIF, XMP, neznámé) zahodíme.
const POVOLENE_BLOKY = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ICCP', 'ANIM', 'ANMF']);
const PRIZNAKY_EXIF_A_XMP = 0x08 | 0x04;

// WebP = hlavička RIFF (12 B) + bloky: 4 B název, 4 B délka (LE), data,
// zarovnání na sudý počet bajtů.
export function odstranMetadataWebp(webp: Uint8Array): Uint8Array {
  const pohled = new DataView(webp.buffer, webp.byteOffset, webp.byteLength);
  const text = (od: number) => String.fromCharCode(...webp.subarray(od, od + 4));
  if (webp.length < 20 || text(0) !== 'RIFF' || text(8) !== 'WEBP') {
    throw new Error('Výsledek není platný WebP.');
  }

  const bloky: Uint8Array[] = [];
  let pozice = 12;
  while (pozice + 8 <= webp.length) {
    const nazev = text(pozice);
    const delka = pohled.getUint32(pozice + 4, true);
    const konec = pozice + 8 + delka + (delka % 2);
    if (pozice + 8 + delka > webp.length) throw new Error('Poškozený WebP.');
    if (POVOLENE_BLOKY.has(nazev)) {
      const blok = webp.slice(pozice, konec);
      if (nazev === 'VP8X') blok[8] &= ~PRIZNAKY_EXIF_A_XMP;
      bloky.push(blok);
    }
    pozice = konec;
  }

  const velikost = bloky.reduce((soucet, b) => soucet + b.length, 12);
  const vystup = new Uint8Array(velikost);
  vystup.set(webp.subarray(0, 12));
  new DataView(vystup.buffer).setUint32(4, velikost - 8, true);
  let cil = 12;
  for (const blok of bloky) {
    vystup.set(blok, cil);
    cil += blok.length;
  }
  return vystup;
}
