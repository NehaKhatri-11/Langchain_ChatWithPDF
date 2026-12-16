from pypdf import PdfReader

# --------------------------------
# 1. Extract text from PDF
# --------------------------------

def extract_text(pdf_path):

    reader = PdfReader(pdf_path)

    extracted_text = []

    for page_number, page in enumerate(reader.pages, start=1):

        page_text = page.extract_text()

        if page_text:
            extracted_text.append(page_text)

    return "\n".join(extracted_text)
