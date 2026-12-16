
// ==========================================
// Inline Voice Assistant
// ==========================================

const voiceAssistantBtn =
    document.getElementById("voiceAssistantBtn");

const voiceModeStatus =
    document.getElementById("voiceModeStatus");

const voiceAnimation =
    document.getElementById("voiceAnimation");


let voiceRecognition = null;
let voiceModeActive = false;
let voiceIsProcessing = false;
let voiceIsSpeaking = false;

let liveVoiceMessage = null;
let liveVoiceBotMessage = null;


if (voiceAssistantBtn && voiceModeStatus && SpeechRecognition) {

    // Create a separate recognition instance.
    // This does not interfere with the normal microphone button.
    voiceRecognition = new SpeechRecognition();

    voiceRecognition.lang = "en-IN";
    voiceRecognition.continuous = false;
    voiceRecognition.interimResults = true;


    // Show voice assistant status
    function updateVoiceStatus(message) {

        voiceModeStatus.textContent = "";
        voiceModeStatus.classList.add("hidden");

    }


    // Start listening for the next question
    function startVoiceListening() {

        if (
            !voiceModeActive ||
            voiceIsProcessing ||
            voiceIsSpeaking
        ) {
            return;
        }

        try {

            voiceRecognition.start();

        } catch (error) {

            console.log(
                "Voice recognition start:",
                error.message
            );

        }

    }


    // Stop the voice assistant
    function stopVoiceAssistant() {

        voiceModeActive = false;
        voiceIsProcessing = false;
        voiceIsSpeaking = false;

        questionInput.disabled = false;
        sendBtn.disabled = false;
        micBtn.disabled = false;

        if (voiceRecognition) {

            voiceRecognition.abort();

        }

        // Stop browser Text-to-Speech
        speechSynthesis.cancel();

        currentUtterance = null;
        currentAudioButton = null;

        // Keep the already displayed AI response
        liveVoiceBotMessage = null;


        voiceAssistantBtn.classList.remove(
            "text-blue-600"
        );

        voiceAssistantBtn.classList.add(
            "text-slate-500"
        );

        voiceAssistantBtn.title = "Start Voice Assistant";

        voiceModeStatus.textContent = "";
        voiceModeStatus.classList.add("hidden");

        voiceAnimation.classList.add("hidden");
        voiceAnimation.classList.remove("flex");

    }


    // Process a recognized voice question
    async function processVoiceQuestion(
        question,
        messageAlreadyDisplayed = false
    ) {

        if (!question || !currentSessionId) {

            voiceIsProcessing = false;

            updateVoiceStatus("Please upload PDFs first.");

            if (voiceModeActive) {

                startVoiceListening();

            }

            return;

        }


        // Display user's spoken question only if not already displayed
        if (!messageAlreadyDisplayed) {

            addMessage(question, "user");

        }


        // Create one AI response bubble
        const botMessage = addMessage("", "bot");

        liveVoiceBotMessage = botMessage;

        // Show animated blue dots in the same bubble
        showThinkingIndicator(botMessage);


        let answer = "";
        let firstChunkReceived = false;

        // Buffer for incomplete sentences
        let sentenceBuffer = "";

        // Queue TTS requests so sentences play in order
        let speechQueue = Promise.resolve();


        // Displayed text so far
        let displayedAnswer = "";


        // ==========================================
        // Text-to-Speech - Progressive Text Display
        // ==========================================

        // Remove Markdown formatting before speaking
        function cleanTextForSpeech(text) {

            return text
                // Remove bold and italic markers
                .replace(/\*{1,3}/g, "")
                .replace(/_{1,3}/g, "")

                // Remove headings and blockquotes
                .replace(/^\s{0,3}#{1,6}\s+/gm, "")
                .replace(/^\s*>\s?/gm, "")

                // Remove list markers
                .replace(/^\s*[-+]\s+/gm, "")
                .replace(/^\s*\d+[.)]\s+/gm, "")

                // Remove inline and code block markers
                .replace(/`{1,3}/g, "")

                // Convert Markdown links to readable text
                .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")

                .trim();
        }

        function queueSpeechSentence(sentence) {

            if (!sentence.trim()) return;

            speechQueue = speechQueue.then(async () => {

                if (!voiceModeActive) return;

                try {

                    const textToSpeak = cleanTextForSpeech(sentence);

                    if (!textToSpeak) return;

                    const utterance =
                        new SpeechSynthesisUtterance(textToSpeak);

                    utterance.lang = "en-IN";
                    utterance.rate = 1;
                    utterance.pitch = 1;
                    utterance.volume = 1;

                    voiceIsSpeaking = true;

                    await new Promise(resolve => {

                        // Display words progressively as the voice speaks
                        utterance.onboundary = (event) => {

                            if (event.name !== "word") return;

                            const start = event.charIndex;

                            // Find the end of the current word
                            let end = start;

                            while (
                                end < textToSpeak.length &&
                                !/\s/.test(textToSpeak[end])
                            ) {
                                end++;
                            }

                            // Display previously spoken sentences
                            // along with the current spoken word
                            botMessage.textContent =
                                displayedAnswer +
                                textToSpeak.slice(0, end);

                            chatMessages.scrollTop =
                                chatMessages.scrollHeight;

                        };


                        // When the sentence finishes speaking
                        utterance.onend = () => {

                            // Save the completed sentence
                            displayedAnswer += textToSpeak + " ";

                            botMessage.textContent =
                                displayedAnswer.trimEnd();

                            chatMessages.scrollTop =
                                chatMessages.scrollHeight;

                            resolve();

                        };


                        // Handle speech errors
                        utterance.onerror = () => {

                            resolve();

                        };


                        speechSynthesis.speak(utterance);

                    });

                    voiceIsSpeaking = false;

                } catch (error) {

                    console.error("Voice TTS Error:", error);

                    voiceIsSpeaking = false;

                }

            });

        }



        // ==========================================
        // Extract Complete Sentences
        // ==========================================

        function extractCompleteSentences() {

            const sentenceEndPattern = /[.!?]["')\]]*\s+/g;

            let match;
            let lastIndex = 0;

            while (
                (match = sentenceEndPattern.exec(sentenceBuffer)) !== null
            ) {

                const endIndex = match.index + match[0].length;

                const sentence = sentenceBuffer
                    .slice(lastIndex, endIndex)
                    .trim();

                if (sentence) {
                    queueSpeechSentence(sentence);
                }

                lastIndex = endIndex;

            }


            // If no complete sentence is available but enough text
            // has arrived, speak a smaller text segment.
            if (lastIndex === 0 && sentenceBuffer.length >= 80) {

                const breakIndex = sentenceBuffer.lastIndexOf(" ", 80);

                if (breakIndex > 0) {

                    queueSpeechSentence(
                        sentenceBuffer.slice(0, breakIndex).trim()
                    );

                    lastIndex = breakIndex;

                }

            }

            sentenceBuffer = sentenceBuffer.slice(lastIndex);

        }


        // ==========================================
        // WebSocket - Voice Assistant Communication
        // ==========================================

        try {

            // Check whether the shared WebSocket is connected.
            if (chatSocket.readyState !== WebSocket.OPEN) {

                throw new Error(
                    "WebSocket is not connected. Please refresh the page."
                );

            }


            // Wait for the WebSocket response
            await new Promise((resolve, reject) => {

                voiceWebSocketHandler = (data) => {

                    // Receive streamed answer text
                    if (data.type === "token") {

                        // Remove dots when the first text arrives
                        if (!firstChunkReceived) {

                            botMessage.innerHTML = "";

                            firstChunkReceived = true;

                        }


                        // Collect the complete answer in the background
                        answer += data.content;


                        // Collect incoming text for speech
                        sentenceBuffer += data.content;

                        // Queue each completed sentence immediately
                        extractCompleteSentences();

                    }


                    // Backend has completed answer generation
                    else if (data.type === "done") {

                        voiceWebSocketHandler = null;

                        if (!answer.trim()) {
                            botMessage.textContent = "No response received.";
                        }

                        if (!answer.trim()) {

                            reject(
                                new Error("No response received.")
                            );

                            return;

                        }


                        // Speak the final sentence if incomplete
                        if (sentenceBuffer.trim()) {

                            queueSpeechSentence(
                                sentenceBuffer.trim()
                            );

                            sentenceBuffer = "";

                        }

                        // Wait until all queued sentences finish
                        speechQueue.then(() => {

                            // Format the final response using Markdown
                            const formattedHTML = marked.parse(answer.trim());

                            botMessage.innerHTML =
                                DOMPurify.sanitize(formattedHTML);

                            botMessage.classList.add("markdown-content");

                            // Add speaker button for replaying the response
                            addSpeechButton(
                                botMessage,
                                answer.trim()
                            );

                            resolve();

                        }).catch(reject);

                    }


                    // Backend returned an error
                    else if (data.type === "error") {

                        voiceWebSocketHandler = null;

                        reject(
                            new Error(data.message)
                        );

                    }

                };


                // Send voice question through the shared WebSocket
                try {

                    chatSocket.send(JSON.stringify({

                        question: question,
                        session_id: currentSessionId

                    }));

                } catch (error) {

                    voiceWebSocketHandler = null;

                    reject(error);

                }

            });


        } catch (error) {

            console.error("Voice Assistant Error:", error);

            botMessage.textContent =
                "Error: " + error.message;

            botMessage.classList.add("text-red-600");

        } finally {

            voiceIsProcessing = false;
            voiceIsSpeaking = false;

            // Listen for the next question after speech finishes
            if (voiceModeActive) {

                startVoiceListening();

            }

        }

    }


    // ==========================================
    // Speech Recognition - User Voice
    // ==========================================

    // When the browser recognizes the user's speech
    voiceRecognition.onresult = (event) => {

        let finalTranscript = "";
        let interimTranscript = "";


        for (
            let i = event.resultIndex;
            i < event.results.length;
            i++
        ) {

            const transcript =
                event.results[i][0].transcript;

            if (event.results[i].isFinal) {

                finalTranscript += transcript;

            } else {

                interimTranscript += transcript;

            }

        }


        const currentTranscript =
            (finalTranscript + interimTranscript).trim();


        // Create a user chat bubble as soon as speech is detected
        if (currentTranscript && !liveVoiceMessage) {

            liveVoiceMessage = addMessage("", "user");

        }


        // Update the same bubble while the user speaks
        if (currentTranscript && liveVoiceMessage) {

            liveVoiceMessage.textContent = currentTranscript;

            chatMessages.scrollTop =
                chatMessages.scrollHeight;

        }


        // Send the completed question to the AI
        if (finalTranscript.trim() && !voiceIsProcessing) {

            const question = finalTranscript.trim();

            voiceIsProcessing = true;

            liveVoiceMessage = null;

            processVoiceQuestion(question, true);

        }

    };


    // Automatically listen for the next question
    voiceRecognition.onend = () => {

        if (
            voiceModeActive &&
            !voiceIsProcessing &&
            !voiceIsSpeaking
        ) {

            startVoiceListening();

        }

    };


    // ==========================================
    // Speech Recognition Error Handling
    // ==========================================

    voiceRecognition.onerror = (event) => {

        console.error(
            "Voice Assistant Recognition Error:",
            event.error
        );

        if (
            event.error === "not-allowed" ||
            event.error === "service-not-allowed"
        ) {

            alert(
                "Microphone permission denied. Please allow microphone access."
            );

            stopVoiceAssistant();

        } else if (event.error === "no-speech") {

            console.log(
                "No speech detected. Waiting to listen again."
            );

        } else if (event.error === "audio-capture") {

            console.error("No microphone detected.");

            stopVoiceAssistant();

        } else {

            console.error(
                "Speech recognition failed:",
                event.error
            );

        }

    };


    // ==========================================
    // Voice Assistant Button
    // ==========================================

    // Waveform button starts or ends voice conversation
    voiceAssistantBtn.addEventListener("click", () => {

        if (voiceModeActive) {

            stopVoiceAssistant();

            return;

        }


        if (!currentSessionId) {

            alert("Please upload PDFs first.");

            return;

        }


        // Stop normal microphone recording if it is active
        if (isListening && recognition) {

            recognition.stop();

        }


        // Stop any existing manual browser speech
        speechSynthesis.cancel();

        currentUtterance = null;
        currentAudioButton = null;


        voiceModeActive = true;

        questionInput.disabled = true;
        sendBtn.disabled = true;
        micBtn.disabled = true;

        voiceAnimation.classList.remove("hidden");
        voiceAnimation.classList.add("flex");


        voiceAssistantBtn.classList.remove(
            "text-slate-500"
        );

        voiceAssistantBtn.classList.add(
            "text-blue-600"
        );

        voiceAssistantBtn.title = "End Voice Assistant";


        startVoiceListening();

    });


    console.log("Inline Voice Assistant connected!");


} else {

    console.error(
        "Voice Assistant requires voiceAssistantBtn, voiceModeStatus and browser speech recognition."
    );

}
