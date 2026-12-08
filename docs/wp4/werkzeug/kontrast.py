# WP4, Block 0: die Kontraste, die docs/wp4/vertrag.md nennt, nachgerechnet (WCAG 2.x).
# Aufruf: python3 docs/wp4/werkzeug/kontrast.py
# Die Werte sind die des Vertrags (§2): Tokens der App von heute, wo es eines gibt, sonst der
# Richtwert aus design.md. Eine halbtransparente Fläche wird über ihrem Grund gemischt, und zwar an
# ihrer ungünstigsten Stelle (dem hellsten Punkt des Glases, der Mitte des Schimmers).


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def lum(c):
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (f(v) for v in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def kontrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def ueber(grund, farbe, anteil):
    return tuple(round(g + (f - g) * anteil) for g, f in zip(grund, farbe))


def hexa(c):
    return '#%02x%02x%02x' % c


HELL = {
    'Grund': '#f3f2ef', 'Karte': '#ffffff', 'Zeile in der Karte': '#f6f5f2', 'Eingabe, Spur': '#e7e6e1',
}
TEXT = {'Text': '#1c1c1e', 'Text zweitrangig': '#5e5e68'}
AKZENT, AKZENT_SCHRIFT, AKZENT_FLAECHE = '#5e5ce6', '#5654e5', '#ecebfd'
STEIGT, STEIGT_SCHRIFT, STEIGT_FLAECHE = '#00b85b', '#00734a', '#dcf5e8'
FAELLT, FAELLT_SCHRIFT, FAELLT_FLAECHE = '#f2b441', '#965800', '#fbefd6'
GEFAHR_SCHRIFT, GEFAHR_FLAECHE = '#c8183a', '#ffe6ea'
BUEHNE = '#14152a'
BUEHNE_TEXT, BUEHNE_TEXT2, BUEHNE_AKZENT = '#f5f4fa', '#b0aec0', '#a39dff'
BUEHNE_STEIGT, BUEHNE_HAELT, BUEHNE_FAELLT = '#3ddc8c', '#bfefd6', '#f2b441'
GRIFF = '#8a8a94'
REKORD_FLAECHE = '#eaf8f0'  # --state-up-surface, Richtwert des Entwurfs
UMRISS = ueber(rgb('#ffffff'), rgb(AKZENT), 0.35)  # --accent-edge auf Weiss
MUSKEL = {
    'Brust': '#d9654e', 'Rücken': '#2e6fb7', 'Schultern (heute)': '#e8a33d', 'Schultern (B)': '#e07606',
    'Bizeps (heute)': '#7b5ac9', 'Bizeps (B)': '#a443c2', 'Trizeps': '#c45d9e', 'Rumpf (heute)': '#c9a227',
    'Rumpf (B)': '#a89f1c', 'Quadrizeps': '#1f9e94', 'Beinbeuger und Gesäss': '#8c6239', 'Waden': '#4fb3e8',
    'Unterarme': '#6e7b8b',
}


def zeile(name, vorn, hinten, soll):
    k = kontrast(rgb(vorn) if isinstance(vorn, str) else vorn, rgb(hinten) if isinstance(hinten, str) else hinten)
    v = vorn if isinstance(vorn, str) else hexa(vorn)
    h = hinten if isinstance(hinten, str) else hexa(hinten)
    urteil = 'hält' if k >= soll else 'HÄLT NICHT'
    # Knapp darunter wird mit drei Stellen gedruckt, damit «4,50» nicht neben «HÄLT NICHT» steht.
    zahl = f'{k:.3f}' if k < soll <= round(k, 2) else f'{k:.2f}'
    print(f'| {name} | `{v}` auf `{h}` | {zahl}'.replace('.', ',') + f' | {soll}'.replace('.', ',') + f' | {urteil} |')


print('## Text auf Hell (Soll 4,5)\n\n| Paar | Werte | Kontrast | Soll | |\n|---|---|---|---|---|')
for tn, t in TEXT.items():
    for gn, g in HELL.items():
        zeile(f'{tn} auf {gn}', t, g, 4.5)
zeile('Weiss auf Akzent (Hauptknopf)', '#ffffff', AKZENT, 4.5)
for gn in ('Grund', 'Karte', 'Zeile in der Karte'):
    zeile(f'Akzent-Schrift auf {gn}', AKZENT_SCHRIFT, HELL[gn], 4.5)
zeile('Akzent-Schrift auf Akzent-Fläche', AKZENT_SCHRIFT, AKZENT_FLAECHE, 4.5)
for gn in ('Grund', 'Karte', 'Zeile in der Karte'):
    zeile(f'«steigt», Schrift auf {gn}', STEIGT_SCHRIFT, HELL[gn], 4.5)
zeile('«steigt», Schrift auf ihrer Fläche (Chip)', STEIGT_SCHRIFT, STEIGT_FLAECHE, 4.5)
for gn in ('Grund', 'Karte', 'Zeile in der Karte'):
    zeile(f'«fällt», Schrift auf {gn}', FAELLT_SCHRIFT, HELL[gn], 4.5)
zeile('«fällt», Schrift auf ihrer Fläche (Chip)', FAELLT_SCHRIFT, FAELLT_FLAECHE, 4.5)
for gn in ('Grund', 'Karte', 'Zeile in der Karte'):
    zeile(f'«fällt», Richtwert des Entwurfs auf {gn}', '#a05e00', HELL[gn], 4.5)
zeile('«fällt», Richtwert des Entwurfs auf der vorgeschlagenen Chip-Fläche', '#a05e00', FAELLT_FLAECHE, 4.5)
for gn in ('Grund', 'Karte'):
    zeile(f'Gefahr, Schrift auf {gn}', GEFAHR_SCHRIFT, HELL[gn], 4.5)
zeile('Gefahr, Schrift auf ihrer Fläche', GEFAHR_SCHRIFT, GEFAHR_FLAECHE, 4.5)
zeile('Text auf Grün (Häkchen eines Rekords)', TEXT['Text'], STEIGT, 4.5)
zeile('Weiss auf Akzent, gedrückt', '#ffffff', '#4a48cf', 4.5)
zeile('«Rückgängig» auf dem Toast', '#b4b3ff', '#1c1c1e', 4.5)
for tn, t in TEXT.items():
    zeile(f'{tn} auf der Fläche eines Rekords', t, REKORD_FLAECHE, 4.5)
zeile('«steigt», Schrift auf der Fläche eines Rekords', STEIGT_SCHRIFT, REKORD_FLAECHE, 4.5)
zeile('Weiss auf Grün (nicht verwendet)', '#ffffff', STEIGT, 4.5)

print('\n## Marken auf Hell (Soll 3)\n\n| Paar | Werte | Kontrast | Soll | |\n|---|---|---|---|---|')
for gn in ('Grund', 'Karte'):
    zeile(f'Akzent als Marke auf {gn}', AKZENT, HELL[gn], 3)
zeile('Akzent als Marke auf der Spur (Wochenbalken)', AKZENT, HELL['Eingabe, Spur'], 3)
for gn in ('Grund', 'Karte'):
    zeile(f'Greifer und Ziehgriff auf {gn}', GRIFF, HELL[gn], 3)
zeile('Grün als Fläche auf Karte (Rahmen, Endpunkt)', STEIGT, HELL['Karte'], 3)
zeile('Amber als Fläche auf Karte (Endpunkt)', FAELLT, HELL['Karte'], 3)
for n, m in MUSKEL.items():
    zeile(f'Muskelfarbe {n} auf Karte', m, HELL['Karte'], 3)
zeile('Grün als Rahmen auf der Fläche eines Rekords', STEIGT, REKORD_FLAECHE, 3)
zeile('Spur als leere Marke auf Karte (Wochenbalken auf Hell)', HELL['Eingabe, Spur'], HELL['Karte'], 3)
zeile('Spur auf Zeile in der Karte (Schalter, Segment)', HELL['Eingabe, Spur'], HELL['Zeile in der Karte'], 3)
zeile('Rand des Umriss-Knopfs auf Karte (die Schrift trägt)', UMRISS, HELL['Karte'], 3)

b = rgb(BUEHNE)
glas = ueber(b, (255, 255, 255), 0.14)
schimmer = ueber(b, rgb(AKZENT), 0.42)
print('\n## Auf der Bühne (Text Soll 4,5, Marken Soll 3)\n\n| Paar | Werte | Kontrast | Soll | |\n|---|---|---|---|---|')
for n, g in (('der Bühne', b), ('dem Glas, hellste Stelle', glas), ('dem Schimmer, Mitte', schimmer)):
    zeile(f'Text auf {n}', BUEHNE_TEXT, g, 4.5)
    zeile(f'Text zweitrangig auf {n}', BUEHNE_TEXT2, g, 4.5)
    zeile(f'Akzent auf {n}', BUEHNE_AKZENT, g, 4.5)
zeile('Bühne auf Bühnentext (gewähltes Segment)', BUEHNE, BUEHNE_TEXT, 4.5)
for n, c in (('«steigt»', BUEHNE_STEIGT), ('«hält»', BUEHNE_HAELT), ('«fällt»', BUEHNE_FAELLT)):
    zeile(f'{n} als Zahl auf der Bühne', c, b, 4.5)
    zeile(f'{n} als Zahl auf dem Glas', c, glas, 4.5)
spur = ueber(b, (255, 255, 255), 0.2)
zeile('Akzent der Bühne auf der Spur (Wochenbalken)', BUEHNE_AKZENT, spur, 3)
zeile('Spur auf der Bühne (leere Marke)', spur, b, 3)
for n, c in (('«steigt»', BUEHNE_STEIGT), ('«hält»', BUEHNE_HAELT), ('«fällt»', BUEHNE_FAELLT)):
    zeile(f'{n} als Zahl im Schimmer, Mitte', c, schimmer, 4.5)
glas_fest = ueber(b, (255, 255, 255), 0.09)
zeile('Text auf dem deckenden Glas (--stage-glass-solid)', BUEHNE_TEXT, glas_fest, 4.5)
for n, m in MUSKEL.items():
    zeile(f'Muskelfarbe {n} auf der blanken Bühne', m, b, 3)
    zeile(f'Muskelfarbe {n} im Schimmer, Mitte (der Name trägt)', m, schimmer, 3)
