"""Pack the viewer and geometry into a single offline HTML file."""

import base64
from pathlib import Path

output = Path(".artifacts/sculpt")
css = (output / "study.css").read_text()
bundle = (output / "study.js").read_text()
licence = (output / "three-license.txt").read_text()
data = base64.b64encode((output / "forma.glb").read_bytes()).decode("ascii")
assert "</script" not in bundle.lower()
html = (output / "index.html").read_text()
html = html.replace('<link rel="stylesheet" href="./study.css" />', f"<style>{css}</style>")
html = html.replace(
    '<script type="module" src="./study.js"></script>',
    f'<!-- Three.js\n{licence} -->\n<script type="application/octet-stream" id="geometry">{data}</script>\n'
    f'<script type="module">{bundle}</script>',
)
(output.parent / "Momentum-Studio.html").write_text(html)
