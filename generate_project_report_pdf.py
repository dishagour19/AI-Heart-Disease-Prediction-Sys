import re
import textwrap
import unicodedata
from pathlib import Path


PAGE_WIDTH = 612
PAGE_HEIGHT = 792
TOP_MARGIN = 744
BOTTOM_MARGIN = 52
LEFT_MARGIN = 46


def sanitize(value):
    normalized = unicodedata.normalize("NFKD", value)
    return normalized.encode("ascii", "ignore").decode("ascii")


def escape_pdf_text(value):
    return sanitize(value).replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def create_pdf_document(page_streams, page_width=PAGE_WIDTH, page_height=PAGE_HEIGHT):
    objects = []

    def add_object(value):
        objects.append(value)
        return len(objects)

    catalog_id = add_object(None)
    pages_id = add_object(None)
    page_ids = []
    content_ids = []

    for stream in page_streams:
        page_ids.append(add_object(None))
        content_ids.append(add_object(None))

    font_regular_id = add_object(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    font_bold_id = add_object(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

    for index, stream in enumerate(page_streams):
        content_id = content_ids[index]
        objects[content_id - 1] = (
            f"<< /Length {len(stream)} >>\nstream\n".encode("latin-1")
            + stream
            + b"\nendstream"
        )
        objects[page_ids[index] - 1] = (
            f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 {page_width} {page_height}] "
            f"/Contents {content_id} 0 R /Resources << /Font << /F1 {font_regular_id} 0 R /F2 {font_bold_id} 0 R >> >> >>"
        ).encode("latin-1")

    kid_refs = " ".join(f"{page_id} 0 R" for page_id in page_ids)
    objects[pages_id - 1] = f"<< /Type /Pages /Kids [{kid_refs}] /Count {len(page_ids)} >>".encode("latin-1")
    objects[catalog_id - 1] = f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("latin-1")

    output = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]

    for object_index, value in enumerate(objects, start=1):
        offsets.append(len(output))
        output.extend(f"{object_index} 0 obj\n".encode("latin-1"))
        output.extend(value)
        output.extend(b"\nendobj\n")

    xref_start = len(output)
    output.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    output.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        output.extend(f"{offset:010d} 00000 n \n".encode("latin-1"))
    output.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\n"
            f"startxref\n{xref_start}\n%%EOF"
        ).encode("latin-1")
    )
    return bytes(output)


def wrap_line(text, width):
    if not text:
        return [""]
    return textwrap.wrap(text, width=width) or [text]


def render_markdown_to_pdf(markdown_text, output_path):
    lines = []
    in_code_block = False

    for raw_line in markdown_text.splitlines():
        line = sanitize(raw_line.rstrip())

        if line.startswith("```"):
            in_code_block = not in_code_block
            lines.append(("F1", 9, LEFT_MARGIN + 8, "", 8))
            continue

        if in_code_block:
            rendered = line if line else " "
            lines.append(("F1", 9, LEFT_MARGIN + 12, rendered, 11))
            continue

        if not line.strip():
            lines.append(("F1", 10, LEFT_MARGIN, "", 8))
            continue

        if line.startswith("# "):
            lines.append(("F2", 18, LEFT_MARGIN, line[2:].strip(), 24))
            continue

        if line.startswith("## "):
            lines.append(("F2", 14, LEFT_MARGIN, line[3:].strip(), 20))
            continue

        if line.startswith("### "):
            lines.append(("F2", 12, LEFT_MARGIN, line[4:].strip(), 18))
            continue

        if line.startswith("- "):
            bullet_text = f"- {line[2:].strip()}"
            lines.append(("F1", 10, LEFT_MARGIN + 12, bullet_text, 14))
            continue

        if re.match(r"^\d+\.\s", line):
            lines.append(("F1", 10, LEFT_MARGIN + 12, line, 14))
            continue

        lines.append(("F1", 10, LEFT_MARGIN, line, 14))

    pages = [[]]
    current_y = TOP_MARGIN
    page_number = 1

    def add_footer(page_lines, page_no):
        footer_text = f"AI Heart Disease Prediction System - Project Report - Page {page_no}"
        page_lines.append(("F1", 9, LEFT_MARGIN, 30, footer_text))

    for font_name, font_size, indent, text, line_height in lines:
        wrap_width = max(24, int((PAGE_WIDTH - indent - 48) / max(font_size * 0.52, 1)))
        for wrapped in wrap_line(text, wrap_width):
            if current_y < BOTTOM_MARGIN:
                add_footer(pages[-1], page_number)
                pages.append([])
                page_number += 1
                current_y = TOP_MARGIN
            pages[-1].append((font_name, font_size, indent, current_y, wrapped))
            current_y -= line_height

    add_footer(pages[-1], page_number)

    page_streams = []
    for page in pages:
        commands = []
        for font_name, font_size, indent, y_position, text in page:
            commands.append(
                f"BT /{font_name} {font_size} Tf 1 0 0 1 {indent} {y_position} Tm ({escape_pdf_text(text)}) Tj ET"
            )
        page_streams.append("\n".join(commands).encode("latin-1"))

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_bytes(create_pdf_document(page_streams))


def main():
    readme_path = Path("README.md")
    pdf_path = Path("docs") / "AI_Heart_Disease_Project_Report.pdf"
    markdown_text = readme_path.read_text(encoding="utf-8")
    render_markdown_to_pdf(markdown_text, pdf_path)
    print(pdf_path.resolve())


if __name__ == "__main__":
    main()
