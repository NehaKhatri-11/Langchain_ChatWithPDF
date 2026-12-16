// ==========================================
// Speech-to-Text (STT)
// ==========================================


// Get HTML elements
const micBtn = document.getElementById("micBtn");
const speechStatus = document.getElementById("speechStatus");


// Microphone SVG icon
const micIcon = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="22" height="22"
     viewBox="0 0 24 24"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round"
     stroke-linejoin="round">
    <rect x="9" y="2" width="6" height="12" rx="3"/>
    <path d="M5 10v2a7 7 0 0 0 14 0v-2"/>
    <line x1="12" y1="19" x2="12" y2="22"/>
    <line x1="8" y1="22" x2="16" y2="22"/>
</svg>`;


// Stop SVG icon
const stopIcon = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="22" height="22"
     viewBox="0 0 24 24"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round"
     stroke-linejoin="round">
    <rect x="6" y="6" width="12" height="12" rx="2"/>
</svg>`;


// Browser speech recognition support
const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;


let recognition = null;
let isListening = false;
let speechBaseText = "";


// Set initial microphone icon
micBtn.innerHTML = micIcon;


if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;


    // When microphone starts
    recognition.onstart = () => {

        isListening = true;

        // Show recording button
        micBtn.innerHTML = stopIcon;

        micBtn.classList.remove(
            "text-slate-500",
            "hover:text-blue-600"
        );

        micBtn.classList.add(
            "bg-slate-800",
            "text-white",
            "hover:bg-slate-700",
            "rounded-full",
            "p-2"
        );

        speechStatus.textContent = "Listening... Speak now.";

    };


    // When speech is recognized
    recognition.onresult = (event) => {

        let finalTranscript = "";
        let interimTranscript = "";

        for (
            let i = event.resultIndex;
            i < event.results.length;
            i++
        ) {

            const transcript = event.results[i][0].transcript;

            if (event.results[i].isFinal) {

                finalTranscript += transcript;

            } else {

                interimTranscript += transcript;

            }

        }

        questionInput.value =
            speechBaseText +
            finalTranscript +
            interimTranscript;

        if (finalTranscript) {

            speechBaseText =
                questionInput.value.trim() + " ";

        }

    };


    // When microphone stops
    recognition.onend = () => {

        isListening = false;

        // Restore original microphone icon
        micBtn.innerHTML = micIcon;

        // Restore original button styling
        micBtn.classList.remove(
            "bg-slate-800",
            "text-white",
            "hover:bg-slate-700",
            "rounded-full",
            "p-2"
        );

        micBtn.classList.add(
            "text-slate-500",
            "hover:text-blue-600"
        );

        // Hide status message when recording stops
        speechStatus.textContent = "";

    };


    // Handle errors
    recognition.onerror = (event) => {

        console.error("Speech Recognition Error:", event.error);

        if (event.error === "not-allowed") {

            speechStatus.textContent =
                "Microphone permission denied. Please allow microphone access.";

        } else if (event.error === "no-speech") {

            speechStatus.textContent =
                "No speech detected. Please try again.";

        } else {

            speechStatus.textContent =
                "Speech recognition error: " + event.error;

        }

    };


    // Microphone button click
    micBtn.addEventListener("click", () => {

        if (isListening) {

            recognition.stop();

        } else {

            speechBaseText = questionInput.value.trim();

            if (speechBaseText) {

                speechBaseText += " ";

            }

            try {

                recognition.start();

            } catch (error) {

                speechStatus.textContent =
                    "Unable to start microphone. Please try again.";

            }

        }

    });


} else {

    micBtn.disabled = true;

    micBtn.title = "Speech recognition is not supported";

    speechStatus.textContent =
        "Your browser does not support speech recognition. Try Chrome or Edge.";

}
