// ==========================================
// ChatWithPDF - Chat Functionality
// ==========================================


// ==========================================
// 6. Add Chat Message
// ==========================================

function addMessage(message, sender) {

    const messageDiv = document.createElement("div");

    if (sender === "user") {

        messageDiv.className =
            "bg-blue-600 text-white p-4 rounded-xl max-w-[85%] ml-auto text-xs whitespace-pre-wrap break-words";

    } else {

        messageDiv.className =
            "bg-slate-100 text-slate-800 p-4 rounded-xl max-w-[85%] text-xs whitespace-pre-wrap break-words";

    }

    messageDiv.textContent = message;

    chatMessages.appendChild(messageDiv);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageDiv;

}


// ==========================================
// 7. Create Animated Thinking Indicator
// ==========================================

function showThinkingIndicator(container) {

    const wrapper = document.createElement("div");

    wrapper.className = "flex items-center gap-1";

    for (let i = 0; i < 3; i++) {

        const dot = document.createElement("span");

        dot.className =
            "w-2 h-2 bg-blue-500 rounded-full animate-bounce";

        dot.style.animationDelay = `${i * 0.2}s`;

        wrapper.appendChild(dot);

    }

    container.appendChild(wrapper);

    chatMessages.scrollTop = chatMessages.scrollHeight;

}


// ==========================================
// 8. Send Question to Backend
// ==========================================

function sendQuestion() {

    const question = questionInput.value.trim();

    if (!question) {
        return;
    }

    if (!currentSessionId) {
        alert("Please upload PDFs first.");
        return;
    }

    // Check WebSocket connection
    if (chatSocket.readyState !== WebSocket.OPEN) {
        alert("Connection is not ready. Please try again.");
        return;
    }

    // Display user question
    addMessage(question, "user");

    questionInput.value = "";

    // Create AI message container
    activeBotMessage = addMessage("", "bot");

    // Show thinking animation
    showThinkingIndicator(activeBotMessage);

    // Reset answer for new question
    currentAnswer = "";

    // Disable chat controls
    sendBtn.disabled = true;
    questionInput.disabled = true;
    sendBtn.textContent = "Thinking...";

    // Send question through WebSocket
    chatSocket.send(JSON.stringify({
        question: question,
        session_id: currentSessionId
    }));

}

// ==========================================
// 9. Send Button Click
// ==========================================

sendBtn.addEventListener("click", sendQuestion);


// ==========================================
// 10. Press Enter to Send
// ==========================================

questionInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendQuestion();

    }

});

// ==========================================
// WebSocket - Chat Communication
// ==========================================

const wsProtocol = window.location.protocol === "https:"
    ? "wss:"
    : "ws:";

const chatSocket = new WebSocket(
    `${wsProtocol}//${window.location.host}/chat/ws`
);



// Store the current AI message
let activeBotMessage = null;

// Store the complete generated answer
let currentAnswer = "";

// Handler for incoming voice assistant WebSocket messages
let voiceWebSocketHandler = null;


chatSocket.onopen = () => {

    console.log("WebSocket connected successfully!");

};


chatSocket.onmessage = (event) => {

    const data = JSON.parse(event.data);

    // Send incoming messages to the voice assistant when it is active.
    if (voiceWebSocketHandler) {
        voiceWebSocketHandler(data);
        return;
    }


    // Receive generated text from Qwen
    if (data.type === "token") {

        // Remove thinking animation on first token
        if (currentAnswer === "") {

            activeBotMessage.innerHTML = "";

        }

        // Append incoming text
        currentAnswer += data.content;

        // Display updated answer
        activeBotMessage.textContent = currentAnswer;

        chatMessages.scrollTop =
            chatMessages.scrollHeight;

    }


    // Qwen finished generating
    else if (data.type === "done") {

        // Render Markdown after generation is complete
        if (currentAnswer.trim()) {

            const formattedHTML = marked.parse(currentAnswer);

            activeBotMessage.innerHTML =
                DOMPurify.sanitize(formattedHTML);

            activeBotMessage.classList.add("markdown-content");    

        } else {

            activeBotMessage.textContent = "No response received.";

        }

        // Add speaker button
        if (currentAnswer.trim()) {

            addSpeechButton(
                activeBotMessage,
                currentAnswer.trim()
            );

        }

        console.log("Answer generation completed!");

        // Re-enable chat controls
        sendBtn.disabled = false;

        questionInput.disabled = false;

        sendBtn.textContent = "Send";

        questionInput.focus();

    }


    // Backend error
    else if (data.type === "error") {

        activeBotMessage.textContent =
            "Error: " + data.message;

        activeBotMessage.classList.add("text-red-600");

        sendBtn.disabled = false;

        questionInput.disabled = false;

        sendBtn.textContent = "Send";

        questionInput.focus();

    }

};


chatSocket.onerror = (error) => {

    console.error("WebSocket error:", error);

};


chatSocket.onclose = () => {

    console.log("WebSocket connection closed");

};