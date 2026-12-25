"""Buat korpus sintetis di direktori kosong. Tidak menjalankan file hasil."""
import csv
import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

from PIL import Image
from docx import Document
from openpyxl import Workbook
from pptx import Presentation


def run(*args):
    subprocess.run(args, check=True)


out = Path(sys.argv[1]).resolve()
out.mkdir()
tools = Path(sys.argv[2]).resolve()
rows = []


def record(path, source, fmt=None, status="identified", comparison="match",
           double=False, finding="", valid=True):
    digest = hashlib.file_digest(path.open("rb"), "sha256").hexdigest()
    rows.append([path.name, source, path.stat().st_size, digest, int(valid),
                 fmt or path.suffix[1:], status, comparison, int(double), finding])


def archive(path, entries):
    with zipfile.ZipFile(path, "w") as z:
        for name, body in entries.items():
            z.writestr(zipfile.ZipInfo(name), body)


for i in range(40):
    fmt = ["jpeg", "png", "gif", "webp"][i % 4] if i < 30 else "pdf"
    path = out / f"img{i:02}.{fmt}"
    image = Image.new("RGB", (40+i, 55+i), (i*5, 100, 230))
    image.save(path, progressive=i % 8 == 0, lossless=i % 8 == 3)
    record(path, "Pillow")

with tempfile.TemporaryDirectory() as tmp:
    os.chdir(tmp)
    Path("Sample.java").write_text("public final class Sample {}")
    run("javac", "-source", "8", "-target", "8", "Sample.java")
    run(os.getenv("JAVA", "java"), "-cp", tools/"r8.jar", "com.android.tools.r8.D8", "Sample.class")
    Path("res/values").mkdir(parents=True)
    Path("res/values/strings.xml").write_text('<resources><string name="app">Kensa</string></resources>')
    run(tools/"aapt2", "compile", "--dir", "res", "-o", "res.zip")
    for i in range(15):
        path = out / f"android{i:02}.apk"
        code = i < 12
        Path("AndroidManifest.xml").write_text(
            '<manifest xmlns:android="http://schemas.android.com/apk/res/android" '
            f'package="test.kensa.sample{i}"><application android:hasCode="{str(code).lower()}" '
            'android:label="@string/app"/></manifest>')
        run(tools/"aapt2", "link", "-I", tools/"android.jar", "--manifest",
            "AndroidManifest.xml", "-o", path, "res.zip")
        if code:
            with zipfile.ZipFile(path, "a") as z:
                z.write("classes.dex")
        record(path, "AAPT2+D8" if code else "AAPT2", status="identified" if code else "probable",
               comparison="match" if code else "not_comparable")

    for i in range(5):
        Path("sample.c").write_text(f"int main(void){{return {i};}}")
        path = out / f"linux{i}.elf"
        run("clang", "sample.c", "-o", path)
        record(path, "Clang")
        path = out / f"windows{i}.exe"
        run("clang", "--target=x86_64-pc-windows-msvc", "-c", "sample.c", "-o", "sample.obj")
        run("lld-link", "/entry:main", "/subsystem:console", "/nodefaultlib", "sample.obj", f"/out:{path}")
        record(path, "Clang+LLD")

    for i in range(3):
        path = out / f"java{i}.jar"
        archive(path, {"META-INF/MANIFEST.MF": f"Manifest-Version: 1.0\r\nTitle: Uji{i}\r\n\r\n",
                       "Sample.class": Path("Sample.class").read_bytes()})
        record(path, "javac+zipfile")
        path = out / f"book{i}.epub"
        archive(path, {"mimetype": "application/epub+zip",
                       "META-INF/container.xml": '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
                       "book.opf": f'<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">kensa-{i}</dc:identifier><dc:title>Uji</dc:title><dc:language>id</dc:language><meta property="dcterms:modified">2026-12-25T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="nav"/></spine></package>',
                       "nav.xhtml": '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Uji</title></head><body><nav epub:type="toc"><ol><li><a href="nav.xhtml">Uji</a></li></ol></nav></body></html>'})
        record(path, "zipfile-EPUB")

    for i in range(4):
        path = out / f"word{i}.docx"
        doc = Document()
        doc.add_paragraph(str(i))
        doc.save(path)
        record(path, "python-docx")
        path = out / f"sheet{i}.xlsx"
        wb = Workbook()
        wb.active["A1"] = i
        wb.save(path)
        record(path, "openpyxl")
        path = out / f"slide{i}.pptx"
        deck = Presentation()
        deck.slides.add_slide(deck.slide_layouts[0]).shapes.title.text = str(i)
        deck.save(path)
        record(path, "python-pptx")

    for n in (1, 10000):
        path = out / f"zip{n}.zip"
        archive(path, {f"entry{i}": "data" for i in range(n)})
        record(path, "zipfile")

    for i in range(5):
        for fmt, signal, codec in [
            ("mp3", "anullsrc=r=44100:cl=mono", "libmp3lame"),
            ("mp4", f"color=c=blue:s={48+2*i}x48:r=10", "mpeg4")
        ]:
            path = out / f"media{i}.{fmt}"
            run("ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", signal,
                "-t", str(0.2+i/10), "-codec", codec, path)
            record(path, "FFmpeg")

    for i in range(10):
        path = out / f"other{i}.bin"
        path.write_bytes(bytes(range(i, 50+i)))
        record(path, "bytes", "unknown", "unknown", "not_comparable", valid=False)
    for i, data in enumerate([b"PK\x03\x04", b"PK\x05\x06", b"GIF89", b"%PDF-", b"ID3", b"RIFF",
                              b"\x89PNG\r\n\x1a\n", b"\x7fELF"]):
        path = out / f"short{i}.bin"
        path.write_bytes(data)
        record(path, "header", "unknown", "unknown" if i < 2 else "corrupted", "not_comparable", valid=False)
    path = out / "conflict.zip"
    archive(path, {"[Content_Types].xml": "", "word/a": "", "xl/a": ""})
    record(path, "zipfile", "unknown", "ambiguous", "not_comparable", valid=False)
    for name, original, fmt, finding in [
        ("undangan.pdf.apk", "android00.apk", "apk", ""),
        ("foto.jpg", "android01.apk", "apk", "suspicious"),
        ("gambar.png", "img00.jpeg", "jpeg", "informational"),
        ("nota.pdf.exe", "windows0.exe", "exe", "")
    ]:
        path = out/name
        shutil.copyfile(out/original, path)
        record(path, original, fmt, comparison="mismatch" if finding else "match",
               double=not finding, finding=finding)
    for size in (10_000_000, 100_000_000):
        path = out/f"zero{size}.bin"
        with path.open("wb") as f:
            f.truncate(size)
        record(path, "zeros", "unknown", "unknown", "not_comparable", valid=False)

assert len(rows) == 120
with (out/"reference.csv").open("w") as f:
    writer = csv.writer(f, lineterminator="\n")
    writer.writerow("id,source,bytes,sha256,valid,format,status,comparison,double,finding".split(","))
    writer.writerows(rows)
