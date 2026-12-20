"""python tools/blv.py DE.xlsx EN.xlsx with openpyxl and BLV release 7.1.
The source specifies 100 g edible portion even for drinks. Non-numeric
values (including traces) are deliberately left unquantified.
"""
import json
import sys
from openpyxl import load_workbook


def rows(path):
    for sheet in load_workbook(path, read_only=True, data_only=True).worksheets[:2]:
        assert '7.1' in sheet['A1'].value
        for r in sheet.iter_rows(min_row=4, values_only=True):
            if r[0]:
                yield r


en = {r[0]: r for r in rows(sys.argv[2])}
keys = dict(kcal=11, fat=14, sat=17, mono=20, poly=23, carbs=41, sugar=44,
            starch=47, fibre=50, protein=53, a=65, b6=86, b12=89, folate=98,
            c=104, d=107, e=110, potassium=113, calcium=122, magnesium=125,
            iron=131, iodine=134, zinc=137, selenium=140)
result = []
for r in rows(sys.argv[1]):
    assert r[7] == 'pro 100g essbarer Anteil'
    t = en[r[0]]
    values = {k: r[i] for k, i in keys.items() if isinstance(r[i], (int, float)) and r[i] >= 0}
    assert 'kcal' in values
    result.append([r[0], r[3], t[3], ' '.join(filter(None, [r[4], t[4]])), values])
assert len(result) == len(en) == 1246
with open('src/core/food/blv.json','w') as output:
    json.dump(result,output,ensure_ascii=False,separators=(',',':'))
