(function() { // Start of IIFE

// API Configuration
const API_BASE_URL = 'http://127.0.0.1:8001';


// DOM Elements
const form = document.getElementById('career-form');
const majorInput = document.getElementById('major');
const gpaSlider = document.getElementById('gpa');
const gpaValue = document.getElementById('gpa-value');
const keywordInput = document.getElementById('keyword-input');
const addKeywordBtn = document.getElementById('add-keyword');
const keywordsContainer = document.getElementById('keywords-container');
const jobRoleInput = document.getElementById('job-role');
const submitBtn = document.getElementById('submit-btn');
const placeholder = document.getElementById('placeholder');
const loading = document.getElementById('loading');
const results = document.getElementById('results');
const coursesGrid = document.getElementById('courses-grid');
const careerPathsList = document.getElementById('career-paths-list');
const resourcesList = document.getElementById('resources-list');
const totalMatches = document.getElementById('total-matches');
const avgMatch = document.getElementById('avg-match');
const aiAssistant = document.getElementById('ai-assistant');
const aiChat = document.getElementById('ai-chat');
const closeChat = document.getElementById('close-chat');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const chatSend = document.getElementById('chat-send');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeOptions = document.getElementById('theme-options');
const modeSwitcher = document.getElementById('mode-switcher');
const careerMode = document.getElementById('career-mode');
const studyMode = document.getElementById('study-mode');

// Study Planner Elements
const studyPlanForm = document.getElementById('study-plan-form');
const syllabusInput = document.getElementById('syllabus-input');
const daysInput = document.getElementById('days-input');

const studyPlanResultsContainer = document.getElementById('study-plan-results-container');

// Project keywords array
let projectKeywords = [];

// Chat session state
let chatSessionId = null;
let chatHistory = []; // {role: 'user'|'bot', text}

function ensureChatSession() {
    if (!chatSessionId) chatSessionId = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
}

// Event Listeners
gpaSlider.addEventListener('input', updateGpaValue);
addKeywordBtn.addEventListener('click', addKeyword);
// Allow pressing Enter inside the keyword input to add the keyword (and prevent form submit)
keywordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        addKeyword();
    }
});
form.addEventListener('submit', handleFormSubmit);
aiAssistant.addEventListener('click', toggleChat);
closeChat.addEventListener('click', toggleChat);
chatSend.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// --- Updated Theme Logic ---
themeToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation(); // Prevent the window click event from firing immediately
    themeOptions.classList.toggle('active');
});

window.addEventListener('click', () => {
    if (themeOptions.classList.contains('active')) {
        themeOptions.classList.remove('active');
    }
});

// Mode Switcher Logic
modeSwitcher.addEventListener('click', (e) => {
    if (e.target.classList.contains('mode-btn')) {
        const mode = e.target.dataset.mode;

        // Update button active state
        document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');

        // Toggle content visibility
        careerMode.style.display = mode === 'career' ? 'grid' : 'none';
        studyMode.style.display = mode === 'study' ? 'grid' : 'none';
    }
});


// Initialize
function init() {
    updateGpaValue();
    createAnimatedBackground();
    applySavedTheme();
}


// Theme Switching Logic
function setTheme(themeName) {
    localStorage.setItem('theme', themeName);
    document.body.classList.remove('light-theme', 'red-theme', 'green-theme'); // Reset all theme classes
    if (themeName !== 'dark') {
        document.body.classList.add(`${themeName}-theme`);
    }
}

function applySavedTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
}

themeOptions.addEventListener('click', (e) => {
    if (e.target.classList.contains('theme-option')) {
        const themeName = e.target.dataset.theme;
        setTheme(themeName);
    }
});

// Create animated background elements
function createAnimatedBackground() {
    const animatedBg = document.querySelector('.animated-bg');
    if (animatedBg.children.length === 0) { // Only create orbs if they don't exist
        for (let i = 1; i <= 3; i++) {
            const orb = document.createElement('div');
            orb.className = `bg-orb orb-${i}`;
            animatedBg.appendChild(orb);
            const style = document.createElement('style');
            style.textContent = `
            .bg-orb {
                position: fixed;
                border-radius: 50%;
                filter: blur(60px);
                opacity: 0.2;
                z-index: -1;
                animation: float 15s ease-in-out infinite;
            }
            .orb-1 {
                width: 300px;
                height: 300px;
                background: var(--neon-cyan);
                top: 10%;
                left: 10%;
                animation-delay: 0s;
            }
            .orb-2 {
                width: 400px;
                height: 400px;
                background: var(--neon-purple);
                top: 60%;
                right: 10%;
                animation-delay: 5s;
            }
            .orb-3 {
                width: 250px;
                height: 250px;
                background: var(--neon-blue);
                bottom: 20%;
                left: 20%;
                animation-delay: 10s;
            }
        `;
            document.head.appendChild(style);
        }
    }
}

// Update GPA value display
function updateGpaValue() {
    gpaValue.textContent = gpaSlider.value;
}

// Add keyword to the list
function addKeyword() {
    const keyword = keywordInput.value.trim();
    if (keyword && !projectKeywords.includes(keyword)) {
        projectKeywords.push(keyword);
        renderKeywords();
        keywordInput.value = '';
    }
}

// Remove keyword from the list
function removeKeyword(keyword) {
    projectKeywords = projectKeywords.filter(k => k !== keyword);
    renderKeywords(); // This was correct, but the event listener was missing in renderKeywords
}

// Render keywords in the container
function renderKeywords() {
    keywordsContainer.innerHTML = '';
    projectKeywords.forEach(keyword => {
        const keywordElement = document.createElement('div');
        keywordElement.className = 'keyword';
        keywordElement.innerHTML = `
            ${keyword}
            <span class="keyword-remove">&times;</span>
        `;

        keywordElement.querySelector('.keyword-remove').addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent any other clicks
            removeKeyword(keyword);
        });
        keywordsContainer.appendChild(keywordElement);
    });
}

// Handle form submission
async function handleFormSubmit(e) { // Make the function async
    e.preventDefault();

    createClickExplosion(submitBtn); // Trigger the new animation!
    
    const formData = {
        major: majorInput.value,
        gpa: parseFloat(gpaSlider.value),
        project_keywords: projectKeywords,
        desired_job: jobRoleInput.value
    };
    
    // Delay the rest of the logic slightly to let the animation start
    setTimeout(() => {
        // Show loading state
        placeholder.style.display = 'none';
        loading.style.display = 'flex'; // Use flex for centering
        results.style.display = 'none';

        // --- API Integration ---
        fetch(`${API_BASE_URL}/api/recommend`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData),
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`API Error: ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            displayResults(data);
            loading.style.display = 'none';
            results.style.display = 'grid';
            results.style.animation = 'lightning 0.5s ease-out';
            results.scrollIntoView({ behavior: 'smooth', block: 'start' });
        })
        .catch(error => {
            console.error('Error fetching recommendations:', error);
            loading.style.display = 'none';
            placeholder.style.display = 'flex';
            // Optionally show an error message in the placeholder
        });

    }, 300); // 300ms delay
}

// Display results in the UI
function displayResults(data) {
    const { recommended_courses, career_paths, university_resources, analysis } = data;

    // Update analysis summary
    totalMatches.textContent = analysis.total_matches;
    avgMatch.textContent = `${(analysis.average_match_score * 100).toFixed(1)}%`;
    
    // Display courses
    coursesGrid.innerHTML = '';
    recommended_courses.forEach(course => {
        const courseCard = document.createElement('div');
        courseCard.className = 'course-card';

        // FIX: Prioritize 'name' to match the courses_dataset.json structure.
        const courseName = course.name || course.course_name || 'Untitled Course';
        const matchPercent = (typeof course.match_percentage === 'number') ? course.match_percentage : '';
        const description = course.description || 'No description available.';
        const skillsHtml = (course.required_skills || []).map(skill => `<span class="skill-tag">${skill}</span>`).join('');
        const careerPathText = course.career_path || '';

        courseCard.innerHTML = `
            <div class="course-header">
                <h4 class="course-name">${courseName}</h4>
                <div class="match-badge">${matchPercent}% Match</div>
            </div>
            <p class="course-description">${description}</p>
            <div class="skills-container">
                ${skillsHtml}
            </div>
            <p class="career-path">Career Path: <span>${careerPathText}</span></p>
        `;
        coursesGrid.appendChild(courseCard);
    });
    
    // Display career paths
    careerPathsList.innerHTML = '';
    // FIX: Add a check to ensure career_paths is a valid array before iterating.
    if (Array.isArray(career_paths) && career_paths.length > 0) {
        career_paths.forEach(career => {
        const careerItem = document.createElement('div');
        careerItem.className = 'career-path-item';
        careerItem.innerHTML = `
            <span class="career-name">${career.name}</span>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${career.match_score}%"></div>
            </div>
        `;
        careerPathsList.appendChild(careerItem);
        });
    } else {
        careerPathsList.innerHTML = `<p class="placeholder-text" style="font-size: 1rem; color: #a0a0c0;">No specific career paths could be determined from your profile.</p>`;
    }
    
    // Display resources
    resourcesList.innerHTML = '';
    university_resources.forEach(resource => {
        const resourceItem = document.createElement('div');
        resourceItem.className = 'resource-item';
        resourceItem.innerHTML = `
            <div class="resource-dot"></div>
            <span>${resource}</span>
        `;
        resourcesList.appendChild(resourceItem);
    });
}

// New function for the click animation
function createClickExplosion(element) {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const particleCount = 30;
    const colors = ['var(--neon-cyan)', 'var(--neon-purple)', 'var(--neon-pink)', '#fff'];

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');
        document.body.appendChild(particle);

        const size = Math.random() * 12 + 5;
        const angle = Math.random() * 360;
        const distance = Math.random() * 150 + 100;

        const targetX = Math.cos(angle * Math.PI / 180) * distance;
        const targetY = Math.sin(angle * Math.PI / 180) * distance;

        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.background = colors[Math.floor(Math.random() * colors.length)];
        particle.style.left = `${x - size / 2}px`;
        particle.style.top = `${y - size / 2}px`;
        particle.style.setProperty('--x', `${targetX}px`);
        particle.style.setProperty('--y', `${targetY}px`);

        setTimeout(() => particle.remove(), 1000); // Remove particle after animation
    }
}

// Toggle AI chat
async function toggleChat() {
    if (aiChat.style.display === 'block') {
        aiChat.style.display = 'none';
    } else {
        aiChat.style.display = 'block';
        chatInput.focus();
        // If chat is opened for the first time or after a reset, send a welcome message
        if (chatMessages.children.length <= 1) { // Only the initial AI message
            const welcomeMessage = "Hello! I'm your Neon Path AI assistant. How can I help you with your career journey?";
            const aiMessageDiv = document.createElement('div');
            aiMessageDiv.className = 'message ai-message';
            aiMessageDiv.textContent = welcomeMessage;
            chatMessages.appendChild(aiMessageDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    }
}

// Send message in AI chat
async function sendMessage() { // Make the function async
    const message = chatInput.value.trim();
    if (message) {
        // Add user message
        const userMessageDiv = document.createElement('div');
        userMessageDiv.className = 'message user-message';
        userMessageDiv.textContent = message;
        chatMessages.appendChild(userMessageDiv);
        
        // Clear input
        chatInput.value = '';
        
        // Scroll to bottom
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Add a temporary loading message from AI
        const aiLoadingMessageDiv = document.createElement('div');
        aiLoadingMessageDiv.className = 'message ai-message';
        aiLoadingMessageDiv.textContent = 'AI is thinking...';
        chatMessages.appendChild(aiLoadingMessageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        try {
            ensureChatSession();
            // Append to local history
            chatHistory.push({ role: 'user', text: message });
            const response = await fetch(`${API_BASE_URL}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: message, session_id: chatSessionId, history: chatHistory }),
            });
            if (!response.ok) throw new Error('API request failed');
            const data = await response.json();
            aiLoadingMessageDiv.textContent = data.response;
            chatHistory.push({ role: 'bot', text: data.response });
            // show helpfulness buttons
            showFeedbackButtons(aiLoadingMessageDiv, message, data.response);
        } catch (error) {
            aiLoadingMessageDiv.textContent = "Error: Could not connect to the AI assistant.";
            console.error("Failed to get AI chat response:", error);
        }
        
        // Scroll to bottom again after AI response
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

// Show helpfulness feedback buttons and wire feedback endpoint
function showFeedbackButtons(container, userMessage, botResponse) {
    // remove existing feedback area
    const existing = container.querySelector('.feedback-area');
    if (existing) existing.remove();

    const fb = document.createElement('div');
    fb.className = 'feedback-area';
    fb.innerHTML = `
        <span>Was this helpful?</span>
        <button class="fb-yes">Yes</button>
        <button class="fb-no">No</button>
    `;
    container.appendChild(fb);

    fb.querySelector('.fb-yes').addEventListener('click', async () => {
        fb.innerHTML = '<span style="color:var(--neon-cyan);">Thanks for the feedback!</span>';
        try {
            await fetch(`${API_BASE_URL}/api/feedback`, {
                method: 'POST', headers: {'Content-Type':'application/json'},
                body: JSON.stringify({ session_id: chatSessionId, user_message: userMessage, bot_response: botResponse, helpful: true })
            });
        } catch (e) { console.error('feedback failed', e); }
    });

    fb.querySelector('.fb-no').addEventListener('click', async () => {
        fb.innerHTML = '<span style="color:var(--neon-red);">Sorry — show me how to respond:</span>';
        // show teach UI inline
        const teachInput = document.createElement('input');
        teachInput.className = 'teach-input';
        teachInput.placeholder = 'Write a better response for the bot...';
        const teachBtn = document.createElement('button');
        teachBtn.className = 'teach-btn';
        teachBtn.textContent = 'Teach Bot';
        fb.appendChild(teachInput);
        fb.appendChild(teachBtn);
        teachBtn.addEventListener('click', async () => {
            const example = teachInput.value.trim();
            if (!example) return;
            teachBtn.disabled = true; teachBtn.textContent = 'Teaching...';
            try {
                await fetch(`${API_BASE_URL}/api/train`, {
                    method: 'POST', headers: {'Content-Type':'application/json'},
                    body: JSON.stringify({ prompt: userMessage, response: example, variants: true })
                });
                fb.innerHTML = '<span style="color:var(--neon-cyan);">Thanks — I learned that response!</span>';
            } catch (e) {
                teachBtn.disabled = false; teachBtn.textContent = 'Teach Bot';
                const err = document.createElement('div'); err.className = 'teach-error'; err.textContent = 'Failed to teach.'; fb.appendChild(err);
            }
        });
        // send negative feedback too
        try { fetch(`${API_BASE_URL}/api/feedback`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ session_id: chatSessionId, user_message: userMessage, bot_response: botResponse, helpful: false }) }); } catch (e) { }
    });
}

// --- Study Planner Logic (Now uses Backend API) ---
studyPlanForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const syllabus = syllabusInput.value;
    const days = parseInt(daysInput.value);

    if (!syllabus.trim() || isNaN(days) || days < 1) {
        studyPlanResultsContainer.innerHTML = `<div class="placeholder glass-effect"><p class="placeholder-text">Please provide a valid syllabus and number of days.</p></div>`;
        return;
    }

    studyPlanResultsContainer.innerHTML = `
        <div class="loading glass-effect" id="study-plan-loading">
            <i class="fas fa-brain loading-icon"></i>
            <h3 class="neon-text" style="color: var(--neon-cyan); margin-bottom: 10px;">Crafting Your Study Plan</h3>
            <p style="color: #a0a0c0; margin-bottom: 20px;">Our AI is organizing your syllabus into a daily schedule...</p>
            <div class="loading-bar">
                <div class="loading-progress"></div>
            </div>
        </div>
    `;

    try {
        // Quick connectivity check before making the request
        const health = await fetch(`${API_BASE_URL}/health`).then(r => r.json()).catch(() => null);
        if (!health || health.status !== 'healthy') {
            throw new Error('Backend is not running or unreachable. Please start the server and try again.');
        }

        const response = await fetch(`${API_BASE_URL}/api/study-plan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ syllabus: syllabus, days: days }),
        });

        if (!response.ok) {
            let errorMsg = `API request failed with status ${response.status}`;
            try {
                const errorData = await response.json();
                errorMsg = errorData.detail || errorMsg;
            } catch {}
            throw new Error(errorMsg);
        }

        const studyPlanData = await response.json();
        if (!studyPlanData.plan || !Array.isArray(studyPlanData.plan)) {
            throw new Error('Invalid response from backend.');
        }
        displayStudyPlan(studyPlanData);

    } catch (error) {
        console.error('Error generating study plan:', error);
        studyPlanResultsContainer.innerHTML = `
            <div class="placeholder glass-effect">
                <i class="fas fa-exclamation-triangle placeholder-icon" style="color: var(--neon-red);"></i>
                <p class="placeholder-text" style="color: var(--neon-red);">Error: ${error.message}</p>
            </div>
        `;
    }
});

function displayStudyPlan(data) {
    const { plan, revision_strategy } = data;
    let planHTML = '';

    plan.forEach(dayPlan => {
        planHTML += `
            <div class="study-day glass-effect">
                <h3 class="study-day-header">📅 Day ${dayPlan.day}</h3>
                <div class="study-day-content">
                    <p><strong>Topics:</strong> ${dayPlan.topics.join(', ')}</p>
                    <p><strong>Focus:</strong> ${dayPlan.focus_points.join(' ')}</p>
                </div>
            </div>
        `;
    });

    planHTML += `
        <div class="revision-strategy glass-effect">
            <h3>🧠 ${revision_strategy.title}</h3>
            ${revision_strategy.points.map(point => `<p>${point}</p>`).join('')}
        </div>
    `;

    studyPlanResultsContainer.innerHTML = planHTML;
}


// Initialize the application
init();
})(); // End of IIFE