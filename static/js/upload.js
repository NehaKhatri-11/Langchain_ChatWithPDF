// ==========================================
// ChatWithPDF - Multiple PDF Support
// ==========================================


// ==========================================
// 1. HTML Elements
// ==========================================

const pdfFile = document.getElementById("pdfFile");
const pdfList = document.getElementById("pdfList");
const selectedFile = document.getElementById("selectedFile");

const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");

const uploadScreen = document.getElementById("uploadScreen");
const chatScreen = document.getElementById("chatScreen");

const pdfViewer = document.getElementById("pdfViewer");
const pdfName = document.getElementById("pdfName");

const chatMessages = document.getElementById("chatMessages");
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");


// ==========================================
// 2. Global Variables
// ==========================================

let selectedFiles = [];
let currentSessionId = null;
let currentPdfUrls = [];


// ==========================================
// 3. Select and Add PDF Files
// ==========================================

pdfFile.addEventListener("change", () => {

    const newFiles = Array.from(pdfFile.files);

    for (const file of newFiles) {

        // Validate PDF
        if (
            file.type !== "application/pdf" &&
            !file.name.toLowerCase().endsWith(".pdf")
        ) {

            alert(`${file.name} is not a valid PDF.`);
            continue;

        }

        // Prevent duplicate files
        const alreadyExists = selectedFiles.some(existingFile =>

            existingFile.name === file.name &&
            existingFile.size === file.size &&
            existingFile.lastModified === file.lastModified

        );

        if (!alreadyExists) {

            selectedFiles.push(file);

        }

    }

    // Clear input to allow selecting the same file again
    pdfFile.value = "";

    // Refresh selected PDF list
    updateSelectedFiles();

});


// ==========================================
// 4. Display Selected PDFs with Remove Button
// ==========================================

function updateSelectedFiles() {

    // Clear previous list
    selectedFile.innerHTML = "";

    if (selectedFiles.length === 0) {

        selectedFile.textContent = "No files selected";
        return;

    }

    selectedFiles.forEach((file, index) => {

        // Create file row
        const fileRow = document.createElement("div");

        fileRow.className =
            "flex items-center justify-between gap-3 bg-white border rounded-lg p-3 mb-2";

        // PDF filename
        const fileName = document.createElement("span");

        fileName.className =
            "text-sm text-slate-700 truncate flex-1";

        fileName.textContent = `📄 ${file.name}`;

        // Remove button
        const removeBtn = document.createElement("button");

        removeBtn.type = "button";
        removeBtn.textContent = "×";

        removeBtn.title = "Remove PDF";

        removeBtn.className =
            "text-red-500 hover:text-white hover:bg-red-500 border border-red-300 rounded-full w-7 h-7 flex items-center justify-center font-bold text-lg transition flex-shrink-0";

        // Remove selected PDF
        removeBtn.addEventListener("click", (event) => {

            event.preventDefault();
            event.stopPropagation();

            selectedFiles.splice(index, 1);

            updateSelectedFiles();

        });

        fileRow.appendChild(fileName);
        fileRow.appendChild(removeBtn);

        selectedFile.appendChild(fileRow);

    });

}


// ==========================================
// 5. Upload All Selected PDFs
// ==========================================

uploadBtn.addEventListener("click", async () => {

    if (selectedFiles.length === 0) {

        uploadStatus.textContent =
            "Please select at least one PDF.";

        uploadStatus.className =
            "mt-4 text-sm text-red-600";

        return;

    }

    uploadBtn.disabled = true;
    uploadBtn.textContent = "Uploading...";

    uploadStatus.textContent =
        "Processing your PDFs...";

    uploadStatus.className =
        "mt-4 text-sm text-blue-600";


    try {

        // Create FormData
        const formData = new FormData();

        // Append remaining selected PDFs
        for (const file of selectedFiles) {

            formData.append("files", file);

        }

        // Send PDFs to FastAPI
        const response = await fetch("/upload/", {

            method: "POST",
            body: formData

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "PDF upload failed."
            );

        }

        // Store session ID
        currentSessionId = data.session_id;


        // Display uploaded PDF names
        pdfName.textContent = data.documents
            .map(document => document.filename)
            .join(", ");


        // ==================================
        // Create PDF List and Previews
        // ==================================

        // Revoke old preview URLs
        currentPdfUrls.forEach(url => {

            URL.revokeObjectURL(url);

        });

        currentPdfUrls = [];

        pdfList.innerHTML = "";


        selectedFiles.forEach((file, index) => {

            // Create PDF preview URL
            const pdfUrl = URL.createObjectURL(file);

            currentPdfUrls.push(pdfUrl);

            // Create PDF button
            const button = document.createElement("button");

            button.type = "button";

            button.className =
                "w-full text-left p-3 rounded-lg bg-white border hover:bg-blue-50 transition text-sm font-medium";

            button.textContent = `📄 ${file.name}`;


            // Open selected PDF
            button.addEventListener("click", () => {

                pdfViewer.src = pdfUrl;

                pdfName.textContent = file.name;

                // Remove previous selection styling
                pdfList.querySelectorAll("button").forEach(btn => {

                    btn.classList.remove(
                        "border-blue-500",
                        "bg-blue-50"
                    );

                });

                // Highlight selected PDF
                button.classList.add(
                    "border-blue-500",
                    "bg-blue-50"
                );

            });


            pdfList.appendChild(button);


            // Open first PDF by default
            if (index === 0) {

                pdfViewer.src = pdfUrl;

                pdfName.textContent = file.name;

                button.classList.add(
                    "border-blue-500",
                    "bg-blue-50"
                );

            }

        });


        // ==================================
        // Switch to Chat Workspace
        // ==================================

        uploadScreen.style.display = "none";

        chatScreen.classList.remove("hidden");
        chatScreen.style.display = "flex";


        // Log upload information
        console.log("PDFs uploaded successfully!");

        console.log("Session ID:", currentSessionId);

        console.log("Documents:", data.documents);


    } catch (error) {

        uploadStatus.textContent = error.message;

        uploadStatus.className =
            "mt-4 text-sm text-red-600";

    } finally {

        uploadBtn.disabled = false;

        uploadBtn.textContent = "Upload and Chat";

    }

});
