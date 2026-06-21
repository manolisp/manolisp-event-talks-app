// Global application state
let allUpdates = [];
let currentFilter = 'all';
let searchText = '';
let selectedUpdate = null;

// DOM Elements
const refreshButton = document.getElementById('refresh-button');
const refreshIcon = document.getElementById('refresh-icon');
const statusTimestamp = document.getElementById('status-timestamp');
const searchInput = document.getElementById('search-input');
const filterContainer = document.getElementById('filter-container');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const retryButton = document.getElementById('retry-button');
const notesContainer = document.getElementById('notes-container');
const noResultsState = document.getElementById('no-results');
const clearSearchBtn = document.getElementById('clear-search-btn');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
const sendTweetBtn = document.getElementById('send-tweet-btn');
const tweetTextarea = document.getElementById('tweet-textarea');
const tweetUpdateTag = document.getElementById('tweet-update-tag');
const tweetUpdateDate = document.getElementById('tweet-update-date');
const tweetUpdateTextPreview = document.getElementById('tweet-update-text-preview');
const tweetLivePreviewContent = document.getElementById('tweet-live-preview-content');
const charCountText = document.getElementById('char-count-text');
const progressRingBar = document.getElementById('progress-ring-bar');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    // Initial fetch
    fetchReleaseNotes();
    
    // Refresh Event
    refreshButton.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });
    
    // Search Event (with simple input listener)
    searchInput.addEventListener('input', (e) => {
        searchText = e.target.value.toLowerCase().trim();
        renderUpdates();
    });
    
    // Filter Event
    filterContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-btn')) {
            // Remove active from all
            document.querySelectorAll('.filter-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            // Add active to current
            e.target.classList.add('active');
            
            // Set current filter and render
            currentFilter = e.target.dataset.filter.toLowerCase();
            renderUpdates();
        }
    });
    
    // Retry button on error
    retryButton.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });
    
    // Clear search and filters
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchText = '';
        currentFilter = 'all';
        document.querySelectorAll('.filter-btn').forEach(btn => {
            if (btn.dataset.filter === 'all') {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        renderUpdates();
    });
    
    // Modal Close Events
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    
    // Close modal on overlay click
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });
    
    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
            closeTweetModal();
        }
    });
    
    // Tweet Textarea Event for live preview & character counting
    tweetTextarea.addEventListener('input', updateTweetPreview);
    
    // Add Tag Helpers Click Handler
    document.querySelectorAll('.helper-tag').forEach(tagBtn => {
        tagBtn.addEventListener('click', () => {
            const tag = tagBtn.dataset.tag;
            const currentText = tweetTextarea.value;
            // Append with a space
            tweetTextarea.value = currentText.trim() + ' ' + tag;
            tweetTextarea.focus();
            updateTweetPreview();
        });
    });
    
    // Send Tweet Event
    sendTweetBtn.addEventListener('click', sendTweet);
});

// Fetch release notes from API
async function fetchReleaseNotes(force = false) {
    // Show loading state
    loadingState.classList.remove('hidden');
    notesContainer.classList.add('hidden');
    errorState.classList.add('hidden');
    noResultsState.classList.add('hidden');
    
    refreshIcon.classList.add('spinning');
    refreshButton.disabled = true;
    
    const indicator = document.querySelector('.status-indicator');
    indicator.classList.add('loading');
    statusTimestamp.textContent = 'Fetching feed...';
    
    try {
        const url = `/api/release-notes${force ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.error || 'Server returned an error');
        }
        
        allUpdates = data.updates;
        
        // Show success status
        const relativeAge = data.cache_age_seconds;
        let ageStr = 'Just updated';
        if (relativeAge > 60) {
            const mins = Math.floor(relativeAge / 60);
            ageStr = `Updated ${mins}m ago`;
        } else if (relativeAge > 5) {
            ageStr = `Updated ${relativeAge}s ago`;
        }
        
        statusTimestamp.textContent = `Last Checked: ${data.last_fetched} (${ageStr})`;
        indicator.classList.remove('loading');
        
        renderUpdates();
        
    } catch (err) {
        console.error('Error fetching release notes:', err);
        errorMessage.textContent = err.message || 'Could not parse the BigQuery release notes RSS feed.';
        errorState.classList.remove('hidden');
        loadingState.classList.add('hidden');
        indicator.classList.remove('loading');
        statusTimestamp.textContent = 'Error loading feed';
    } finally {
        refreshIcon.classList.remove('spinning');
        refreshButton.disabled = false;
        loadingState.classList.add('hidden');
    }
}

// Render filtered updates to the DOM
function renderUpdates() {
    notesContainer.innerHTML = '';
    
    // Filter updates
    const filtered = allUpdates.filter(update => {
        // Filter by type tag
        const matchFilter = currentFilter === 'all' || update.type.toLowerCase() === currentFilter;
        
        // Filter by search text (checks title/date, raw text content, and type)
        const searchPool = `${update.type} ${update.date_raw} ${update.text}`.toLowerCase();
        const matchSearch = !searchText || searchPool.includes(searchText);
        
        return matchFilter && matchSearch;
    });
    
    // Toggle state containers
    if (filtered.length === 0) {
        notesContainer.classList.add('hidden');
        noResultsState.classList.remove('hidden');
        return;
    }
    
    noResultsState.classList.add('hidden');
    notesContainer.classList.remove('hidden');
    
    // Create card items
    filtered.forEach((update, index) => {
        const card = document.createElement('article');
        
        // Match specific class types for accent colors
        const typeClass = `card-type-${update.type.toLowerCase()}`;
        card.className = `release-card ${typeClass}`;
        
        // Render card
        card.innerHTML = `
            <div class="card-header">
                <div class="card-meta">
                    <span class="update-tag">${update.type}</span>
                    <time class="update-date" datetime="${update.date_iso}">${update.date_display}</time>
                </div>
                <button class="btn btn-secondary btn-card-action" data-index="${index}" aria-label="Tweet about this update">
                    <svg class="icon-twitter" viewBox="0 0 24 24" fill="currentColor" style="width: 14px; height: 14px; margin-right: 4px;">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    Share
                </button>
            </div>
            <div class="card-body">
                ${update.html}
            </div>
        `;
        
        // Add tweet select event
        const shareBtn = card.querySelector('.btn-card-action');
        shareBtn.addEventListener('click', () => {
            openTweetModal(update);
        });
        
        notesContainer.appendChild(card);
    });
}

// Open modal and draft tweet
function openTweetModal(update) {
    selectedUpdate = update;
    
    // Set preview details
    tweetUpdateTag.textContent = update.type;
    tweetUpdateTag.className = `update-tag`;
    
    // Clean styling class on tag
    const parentCardType = `card-type-${update.type.toLowerCase()}`;
    const dummyCard = document.createElement('div');
    dummyCard.className = parentCardType;
    document.body.appendChild(dummyCard);
    const typeColor = getComputedStyle(dummyCard).getPropertyValue('--type-color');
    const typeGlow = getComputedStyle(dummyCard).getPropertyValue('--type-glow');
    document.body.removeChild(dummyCard);
    
    tweetUpdateTag.style.setProperty('color', typeColor);
    tweetUpdateTag.style.setProperty('background-color', typeGlow);
    
    tweetUpdateDate.textContent = update.date_display;
    tweetUpdateTextPreview.textContent = update.text;
    
    // Draft tweet text
    // E.g.: "🚀 New #BigQuery update: [headline] \n\n[link]"
    const cleanHeadline = update.headline.replace(/\.\.\.$/, '').trim();
    const draftText = `🚀 New #BigQuery update: ${cleanHeadline}\n\nRead more details here:\n${update.link}`;
    
    tweetTextarea.value = draftText;
    
    // Show modal
    tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Lock background scroll
    
    // Update live preview & counters
    updateTweetPreview();
}

// Close modal
function closeTweetModal() {
    tweetModal.classList.add('hidden');
    document.body.style.overflow = ''; // Unlock background scroll
    selectedUpdate = null;
}

// Live character counting & preview rendering
function updateTweetPreview() {
    const text = tweetTextarea.value;
    const length = text.length;
    const maxChars = 280;
    const remaining = maxChars - length;
    
    // Render text in live X mock card (handling newlines)
    // Replace hashtags with blue colored spans
    const formattedText = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/(#[a-zA-Z0-9_]+)/g, '<span style="color: var(--accent-tweet); cursor: pointer;">$1</span>')
        .replace(/(https?:\/\/[^\s]+)/g, '<span style="color: var(--accent-tweet); cursor: pointer;">$1</span>');
        
    tweetLivePreviewContent.innerHTML = formattedText || '<span style="color: var(--text-muted); font-style: italic;">Draft details will appear here...</span>';
    
    // Update character counter text
    charCountText.textContent = remaining;
    
    // Character Progress Ring logic
    const radius = 10;
    const circumference = 2 * Math.PI * radius; // 62.83
    
    // Calculate progress
    const pct = Math.min(1, length / maxChars);
    const strokeDashoffset = circumference * (1 - pct);
    
    progressRingBar.style.strokeDashoffset = strokeDashoffset;
    
    // Colors and statuses depending on limit
    if (remaining < 0) {
        // Exceeded
        progressRingBar.style.stroke = 'var(--color-issue)';
        charCountText.className = 'char-count-text danger';
        sendTweetBtn.disabled = true;
        sendTweetBtn.style.opacity = '0.5';
    } else if (remaining <= 20) {
        // Warning
        progressRingBar.style.stroke = 'var(--color-changed)';
        charCountText.className = 'char-count-text warn';
        sendTweetBtn.disabled = false;
        sendTweetBtn.style.opacity = '1';
    } else {
        // Normal
        progressRingBar.style.stroke = 'var(--accent-tweet)';
        charCountText.className = 'char-count-text';
        sendTweetBtn.disabled = length === 0;
        sendTweetBtn.style.opacity = length === 0 ? '0.5' : '1';
    }
}

// Open Twitter Web Intent URL to send tweet
function sendTweet() {
    const text = tweetTextarea.value.trim();
    if (!text || text.length > 280) return;
    
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(intentUrl, '_blank', 'width=550,height=420');
    
    closeTweetModal();
}
