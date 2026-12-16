// ==========================================
// Text-to-Speech (TTS) - Frontend
// ==========================================

let currentUtterance = null;
let currentAudioButton = null;

// Speaker SVG icon
const speakerIcon = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="19" height="19"
     viewBox="0 0 24 24"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round"
     stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
</svg>`;

// Pause SVG icon
const pauseIcon = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="19" height="19"
     viewBox="0 0 24 24"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round">
    <rect x="6" y="4" width="4" height="16" rx="1"/>
    <rect x="14" y="4" width="4" height="16" rx="1"/>
</svg>`;


// Reset speaker button
function resetAudioButton(button) {

    if (!button) return;

    button.innerHTML = speakerIcon;
    button.title = "Listen to response";

}


// Speak text using browser Speech Synthesis
function speakText(text, button) {

    if (!("speechSynthesis" in window)) {

        alert("Text-to-Speech is not supported in this browser.");
        return;

    }

    // Pause or resume current speech
    if (currentUtterance && currentAudioButton === button) {

        if (speechSynthesis.paused) {

            speechSynthesis.resume();

            button.innerHTML = pauseIcon;
            button.title = "Pause audio";

        } else if (speechSynthesis.speaking) {

            speechSynthesis.pause();

            button.innerHTML = speakerIcon;
            button.title = "Resume audio";

        }

        return;

    }

    // Stop previous speech
    speechSynthesis.cancel();

    resetAudioButton(currentAudioButton);

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    currentUtterance = utterance;
    currentAudioButton = button;

    utterance.onstart = () => {

        button.innerHTML = pauseIcon;
        button.title = "Pause audio";

    };

    utterance.onend = () => {

        resetAudioButton(button);

        currentUtterance = null;
        currentAudioButton = null;

    };

    utterance.onerror = (event) => {

        console.error("Speech Synthesis Error:", event.error);

        resetAudioButton(button);

        currentUtterance = null;
        currentAudioButton = null;

    };

    speechSynthesis.speak(utterance);

}

// Add speaker button below AI response
function addSpeechButton(messageDiv, messageText) {

    const speakerBtn = document.createElement("button");

    speakerBtn.type = "button";
    speakerBtn.innerHTML = speakerIcon;
    speakerBtn.title = "Listen to response";

    speakerBtn.className =
        "mt-1 ml-2 p-1 text-slate-500 hover:text-blue-600 transition cursor-pointer";

    speakerBtn.addEventListener("click", () => {

        speakText(messageText, speakerBtn);

    });

    messageDiv.insertAdjacentElement("afterend", speakerBtn);

}
