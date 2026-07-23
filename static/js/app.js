/**
 * Quick-Summarize Web Application Logic
 * Supports Real-Time SSE Streaming, Theme Switcher (Dark / Light Mode), and Interactive UI Controls.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Theme Switcher Elements
    const htmlEl = document.documentElement;
    const themeToggleBtn = document.getElementById('theme-toggle');
    const sunIcon = themeToggleBtn.querySelector('.sun-icon');
    const moonIcon = themeToggleBtn.querySelector('.moon-icon');
    const themeLabel = document.getElementById('theme-label');

    // UI Input Elements
    const inputText = document.getElementById('input-text');
    const charCountEl = document.getElementById('char-count');
    const wordCountEl = document.getElementById('word-count');
    const summarizeBtn = document.getElementById('summarize-btn');
    const btnContent = summarizeBtn.querySelector('.btn-content');
    const btnLoader = summarizeBtn.querySelector('.btn-loader');
    const clearBtn = document.getElementById('clear-btn');
    
    // Preset Buttons
    const sampleTechBtn = document.getElementById('sample-tech');
    const sampleAiBtn = document.getElementById('sample-ai');

    // Segmented Mode Buttons
    const segmentBtns = document.querySelectorAll('.segment-btn');
    let currentMode = 'concise';

    // Output Elements
    const placeholderView = document.getElementById('placeholder-view');
    const summaryContent = document.getElementById('summary-content');
    const streamingCursor = document.getElementById('streaming-cursor');
    const statusBadge = document.getElementById('status-badge');
    const copyBtn = document.getElementById('copy-btn');
    const summaryWordCountEl = document.getElementById('summary-word-count');
    const errorBanner = document.getElementById('error-banner');
    const errorMessage = document.getElementById('error-message');
    const backendTag = document.getElementById('backend-tag');
    const toast = document.getElementById('toast');

    // Preset Sample Texts
    const SAMPLES = {
        tech: `Cloud-native architecture has transformed modern software development by enabling unprecedented scalability, resilience, and deployment velocity. Containers, microservices, and serverless compute paradigms allow engineering teams to break monolithic applications into loosely coupled, independently deployable services. Continuous Integration and Continuous Deployment (CI/CD) pipelines automate testing and deployment, reducing time-to-market from months to minutes. Furthermore, infrastructure-as-code (IaC) tools such as Terraform and AWS CloudFormation enable automated provisioning and declarative environment management. As organizations migrate away from legacy on-premises datacenters, adopting cloud-native principles remains paramount for maintaining competitive advantage and operational reliability.`,
        ai: `The rapid emergence of Large Language Models (LLMs) and generative artificial intelligence marks a pivotal shift in human-computer interaction. Modern foundation models, trained on vast web-scale datasets, exhibit remarkable capabilities in natural language understanding, code generation, creative reasoning, and multi-modal task execution. However, scaling these architectures introduces critical challenges, including high inference latency, substantial hardware compute costs, hallucination mitigation, and data privacy concerns. Researchers and developers are actively addressing these bottlenecks through techniques such as Retrieval-Augmented Generation (RAG), parameter-efficient fine-tuning (PEFT), model quantization, and low-latency token streaming algorithms. As open-source and proprietary models continue to evolve, integrating safety guardrails and robust API infrastructure will be essential for responsible enterprise deployment.`
    };

    // 1. Initialize Theme Switcher
    initTheme();

    function initTheme() {
        const savedTheme = localStorage.getItem('quick_summarize_theme');
        if (savedTheme) {
            setTheme(savedTheme);
        } else {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            setTheme(prefersDark ? 'dark' : 'light');
        }
    }

    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = htmlEl.getAttribute('data-theme') || 'dark';
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        setTheme(nextTheme);
    });

    function setTheme(theme) {
        htmlEl.setAttribute('data-theme', theme);
        localStorage.setItem('quick_summarize_theme', theme);

        if (theme === 'light') {
            sunIcon.classList.remove('hidden');
            moonIcon.classList.add('hidden');
            themeLabel.textContent = 'Light Mode';
        } else {
            sunIcon.classList.add('hidden');
            moonIcon.classList.remove('hidden');
            themeLabel.textContent = 'Dark Mode';
        }
    }

    // 2. Initialize Health Check
    checkBackendHealth();

    // 3. Text Input Counter Listener
    inputText.addEventListener('input', updateInputStats);

    function updateInputStats() {
        const text = inputText.value;
        const charCount = text.length;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        charCountEl.textContent = charCount.toLocaleString();
        wordCountEl.textContent = words.toLocaleString();
    }

    // 4. Preset Samples Inserter
    sampleTechBtn.addEventListener('click', () => {
        inputText.value = SAMPLES.tech;
        updateInputStats();
        hideError();
    });

    sampleAiBtn.addEventListener('click', () => {
        inputText.value = SAMPLES.ai;
        updateInputStats();
        hideError();
    });

    // 5. Clear Button Listener
    clearBtn.addEventListener('click', () => {
        inputText.value = '';
        updateInputStats();
        resetSummaryOutput();
        hideError();
    });

    // 6. Segmented Mode Selection Listener
    segmentBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            segmentBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMode = btn.getAttribute('data-mode');
        });
    });

    // 7. Summarize Button Click Handler
    summarizeBtn.addEventListener('click', handleSummarizeClick);

    async function handleSummarizeClick() {
        const text = inputText.value.trim();

        if (!text) {
            showError("Please paste or enter text content to summarize.");
            return;
        }

        if (text.length < 10) {
            showError("Please enter a longer text sample (at least 10 characters).");
            return;
        }

        // Prepare UI for Streaming
        hideError();
        setLoadingState(true);
        prepareStreamView();

        let accumulatedText = "";

        try {
            const response = await fetch('/api/summarize', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: text,
                    mode: currentMode
                })
            });

            if (!response.ok) {
                let errData;
                try {
                    errData = await response.json();
                } catch (e) {
                    errData = { detail: `HTTP Server Error (${response.status})` };
                }
                throw new Error(errData.detail || `Server returned status ${response.status}`);
            }

            // Stream Reader Setup
            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let buffer = "";

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n\n");
                buffer = lines.pop() || "";

                for (const line of lines) {
                    if (line.startsWith("data: ")) {
                        const jsonStr = line.replace("data: ", "").trim();
                        if (!jsonStr) continue;

                        try {
                            const parsed = JSON.parse(jsonStr);
                            if (parsed.content) {
                                accumulatedText += parsed.content;
                                renderStreamToken(accumulatedText);
                            }
                            if (parsed.done) {
                                break;
                            }
                        } catch (err) {
                            console.warn("Failed to parse SSE JSON chunk:", line, err);
                        }
                    }
                }
            }

        } catch (err) {
            console.error("Streaming error:", err);
            showError(err.message || "Failed to establish stream connection with FastAPI server.");
        } finally {
            setLoadingState(false);
            finishStreamView(accumulatedText);
        }
    }

    // --- Helper UI Functions ---

    function prepareStreamView() {
        placeholderView.classList.add('hidden');
        summaryContent.classList.remove('hidden');
        summaryContent.textContent = '';
        streamingCursor.classList.remove('hidden');
        statusBadge.classList.remove('hidden');
        copyBtn.disabled = true;
        summaryWordCountEl.textContent = '0';
    }

    function renderStreamToken(fullText) {
        summaryContent.textContent = fullText;
        
        // Auto scroll to bottom as text streams in
        const container = document.getElementById('output-container');
        container.scrollTop = container.scrollHeight;

        // Update word count live
        const words = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
        summaryWordCountEl.textContent = words.toLocaleString();
    }

    function finishStreamView(finalText) {
        streamingCursor.classList.add('hidden');
        statusBadge.classList.add('hidden');
        if (finalText && finalText.trim().length > 0) {
            copyBtn.disabled = false;
        }
    }

    function resetSummaryOutput() {
        summaryContent.textContent = '';
        summaryContent.classList.add('hidden');
        placeholderView.classList.remove('hidden');
        streamingCursor.classList.add('hidden');
        statusBadge.classList.add('hidden');
        copyBtn.disabled = true;
        summaryWordCountEl.textContent = '0';
    }

    function setLoadingState(isLoading) {
        summarizeBtn.disabled = isLoading;
        if (isLoading) {
            btnContent.classList.add('hidden');
            btnLoader.classList.remove('hidden');
        } else {
            btnContent.classList.remove('hidden');
            btnLoader.classList.add('hidden');
        }
    }

    function showError(msg) {
        errorMessage.textContent = msg;
        errorBanner.classList.remove('hidden');
    }

    function hideError() {
        errorBanner.classList.add('hidden');
    }

    // 8. Copy to Clipboard
    copyBtn.addEventListener('click', () => {
        const textToCopy = summaryContent.textContent;
        if (!textToCopy) return;

        navigator.clipboard.writeText(textToCopy).then(() => {
            showToast("Summary copied to clipboard!");
        }).catch(err => {
            console.error("Clipboard copy failed:", err);
            showToast("Copy failed. Please copy manually.");
        });
    });

    function showToast(message) {
        const toastMsg = document.getElementById('toast-message');
        toastMsg.textContent = message;
        toast.classList.remove('hidden');
        
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }

    // 9. Backend Health Check
    async function checkBackendHealth() {
        try {
            const res = await fetch('/api/health');
            if (res.ok) {
                const data = await res.json();
                backendTag.textContent = `${data.llm_mode} (${data.model})`;
            } else {
                backendTag.textContent = "API Connected";
            }
        } catch (e) {
            backendTag.textContent = "Local Server";
        }
    }
});
