// Macht aus einem PNG des Browsers ein WebP, mit dem Browser selbst: kein Bildpaket nötig.
// Die Durchsicht eines Bildes bleibt erhalten.
let seite = null;
export async function alsWebp(browser, png, guete = 0.9) {
  seite ??= await browser.newPage();
  const daten = await seite.evaluate(async ([b64, q]) => {
    const bild = new Image();
    bild.src = 'data:image/png;base64,' + b64;
    await bild.decode();
    const flaeche = document.createElement('canvas');
    flaeche.width = bild.naturalWidth;
    flaeche.height = bild.naturalHeight;
    flaeche.getContext('2d').drawImage(bild, 0, 0);
    return flaeche.toDataURL('image/webp', q).split(',')[1];
  }, [png.toString('base64'), guete]);
  return Buffer.from(daten, 'base64');
}
