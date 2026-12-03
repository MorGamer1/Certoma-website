"""Confirma que a home gerada a partir do CMS é igual à gerada com os dados fixos.

Precisa do CMS a correr (cd cms && npm run dev) e do seed feito (npm run seed).
A única diferença aceite é o contador do slider de destaques em ecrãs pequenos ("/4" no original, copiado nos
dados fixos; com o CMS é o número real de destaques).

    python3 verify/cmsparity.py [http://127.0.0.1:3000]
"""
import os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "..", "build.py")
cms = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000"
tmp = tempfile.mkdtemp()
fixed, from_cms = os.path.join(tmp, "fixed.html"), os.path.join(tmp, "cms.html")
subprocess.run([sys.executable, BUILD, "--out", fixed], check=True, capture_output=True)
subprocess.run([sys.executable, BUILD, "--cms", cms, "--out", from_cms], check=True, capture_output=True)

norm = lambda t: re.sub(r'(<span class="c-gray">)/\d+(</span>)', r"\1/N\2", t)
a, b = norm(open(fixed, encoding="utf-8").read()), norm(open(from_cms, encoding="utf-8").read())
if a == b:
    print(f"OK: igual ({len(a)} caracteres, ignorando o contador do slider)")
else:
    i = next((k for k, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
    print("DIFERENTE a partir do caractere", i)
    print("  fixo:", a[max(0, i - 80):i + 120].replace("\n", "\\n"))
    print("  CMS :", b[max(0, i - 80):i + 120].replace("\n", "\\n"))
    sys.exit(1)
