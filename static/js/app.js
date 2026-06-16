document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let allReleases = [];
    let filteredReleases = [];
    let selectedRelease = null;
    let currentFilterType = 'all';
    let searchQuery = '';

    // DOM Elements
    const releaseFeed = document.getElementById('releaseFeed');
    const skeletonLoader = document.getElementById('skeletonLoader');
    const refreshBtn = document.getElementById('refreshBtn');
    const spinner = document.getElementById('spinner');
    const resultsCount = document.getElementById('resultsCount');
    const searchInput = document.getElementById('searchInput');
    const filterContainer = document.getElementById('filterContainer');
    
    // Stats Elements
    const statTotal = document.getElementById('statTotal');
    const statFeatures = document.getElementById('statFeatures');
    const statBreaking = document.getElementById('statBreaking');

    // Composer Elements
    const composerEmptyState = document.getElementById('composerEmptyState');
    const composerActiveState = document.getElementById('composerActiveState');
    const composerBadge = document.getElementById('composerBadge');
    const composerDate = document.getElementById('composerDate');
    const composerLink = document.getElementById('composerLink');
    const composerTypeBadge = document.getElementById('composerTypeBadge');
    const composerTextPreview = document.getElementById('composerTextPreview');
    const tweetTextArea = document.getElementById('tweetTextArea');
    const charCount = document.getElementById('charCount');
    const progressRingCircle = document.querySelector('.progress-ring__circle');
    const tweetBtn = document.getElementById('tweetBtn');
    const resetTweetBtn = document.getElementById('resetTweetBtn');
    const toastContainer = document.getElementById('toastContainer');

    // Progress Ring configuration
    const radius = 11;
    const circumference = 2 * Math.PI * radius;
    progressRingCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    progressRingCircle.style.strokeDashoffset = circumference;

    /* ==========================================================================
       API FETCH
       ========================================================================== */
    async function fetchReleases(isRefresh = false) {
        showLoading(true);
        if (isRefresh) {
            spinner.classList.add('spinning');
        }
        
        try {
            const response = await fetch('/api/releases');
            if (!response.ok) throw new Error('Failed to fetch releases');
            
            allReleases = await response.json();
            
            showToast('Feed fetched successfully!', 'success');
            updateStats();
            applyFiltersAndSearch();
        } catch (error) {
            console.error('Error:', error);
            showToast('Failed to load release notes. Please try again.', 'error');
            releaseFeed.innerHTML = `
                <div class="composer-empty-state">
                    <div class="empty-icon-wrapper" style="color: var(--color-issue);">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                    </div>
                    <p>Error loading release notes. Ensure your Flask server is running correctly.</p>
                </div>
            `;
        } finally {
            showLoading(false);
            if (isRefresh) {
                spinner.classList.remove('spinning');
            }
        }
    }

    /* ==========================================================================
       UI CONTROLS
       ========================================================================== */
    function showLoading(isLoading) {
        if (isLoading) {
            skeletonLoader.classList.remove('hidden');
            releaseFeed.classList.add('hidden');
        } else {
            skeletonLoader.classList.add('hidden');
            releaseFeed.classList.remove('hidden');
        }
    }

    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'fa-info-circle';
        if (type === 'success') icon = 'fa-check-circle';
        if (type === 'error') icon = 'fa-circle-exclamation';
        
        toast.innerHTML = `
            <i class="fa-solid ${icon}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Remove toast after animation completes
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards';
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 3000);
    }

    /* ==========================================================================
       STATS & FILTERS
       ========================================================================== */
    function updateStats() {
        statTotal.textContent = allReleases.length;
        statFeatures.textContent = allReleases.filter(r => r.type === 'Feature').length;
        statBreaking.textContent = allReleases.filter(r => r.type === 'Breaking').length;
    }

    function applyFiltersAndSearch() {
        searchQuery = searchInput.value.toLowerCase().trim();
        
        filteredReleases = allReleases.filter(release => {
            const matchesFilter = currentFilterType === 'all' || release.type === currentFilterType;
            
            const rawText = release.content.toLowerCase();
            const typeText = release.type.toLowerCase();
            const dateText = release.date.toLowerCase();
            const matchesSearch = !searchQuery || 
                                  rawText.includes(searchQuery) || 
                                  typeText.includes(searchQuery) || 
                                  dateText.includes(searchQuery);
                                  
            return matchesFilter && matchesSearch;
        });

        renderFeed();
    }

    /* ==========================================================================
       RENDER FEED
       ========================================================================== */
    function renderFeed() {
        releaseFeed.innerHTML = '';
        
        if (filteredReleases.length === 0) {
            resultsCount.textContent = 'No matching releases found';
            releaseFeed.innerHTML = `
                <div class="composer-empty-state">
                    <div class="empty-icon-wrapper">
                        <i class="fa-regular fa-folder-open"></i>
                    </div>
                    <p>No release notes found matching your filters or search.</p>
                </div>
            `;
            return;
        }

        resultsCount.textContent = `Showing ${filteredReleases.length} update${filteredReleases.length === 1 ? '' : 's'}`;

        filteredReleases.forEach(release => {
            const card = document.createElement('article');
            card.className = `release-card ${release.type}`;
            if (selectedRelease && selectedRelease.id === release.id) {
                card.classList.add('selected');
            }

            const badgeClass = release.type.toLowerCase();

            card.innerHTML = `
                <div class="card-header">
                    <div class="card-meta">
                        <span class="type-badge ${badgeClass}">${release.type}</span>
                        <span class="card-date"><i class="fa-regular fa-calendar"></i> ${release.date}</span>
                    </div>
                    <span class="card-select-hint">Select</span>
                </div>
                <div class="card-body">
                    ${release.content}
                </div>
            `;

            card.addEventListener('click', () => {
                selectRelease(release, card);
            });

            releaseFeed.appendChild(card);
        });
    }

    /* ==========================================================================
       SELECTION & TWEET COMPOSER
       ========================================================================== */
    function selectRelease(release, cardElement) {
        // Remove selection from all cards
        document.querySelectorAll('.release-card').forEach(c => c.classList.remove('selected'));
        
        if (selectedRelease && selectedRelease.id === release.id) {
            // Toggle off selection if clicked again
            selectedRelease = null;
            composerActiveState.classList.add('hidden');
            composerEmptyState.classList.remove('hidden');
            composerBadge.textContent = 'No Selection';
            composerBadge.className = 'badge select-badge';
        } else {
            // Select new card
            selectedRelease = release;
            cardElement.classList.add('selected');
            
            // Setup Composer UI
            composerEmptyState.classList.add('hidden');
            composerActiveState.classList.remove('hidden');
            
            composerBadge.textContent = 'Selected';
            composerBadge.className = 'badge';
            composerBadge.style.backgroundColor = 'rgba(56, 189, 248, 0.15)';
            composerBadge.style.color = 'var(--primary)';
            
            composerDate.innerHTML = `<i class="fa-regular fa-calendar"></i> ${release.date}`;
            composerLink.href = release.link;
            
            // Badge design
            composerTypeBadge.textContent = release.type;
            composerTypeBadge.className = `type-badge ${release.type.toLowerCase()}`;
            
            // Clean text preview
            composerTextPreview.innerHTML = release.content;
            
            // Set up tweet content
            resetTweetToTemplate();
        }
    }

    function resetTweetToTemplate() {
        if (!selectedRelease) return;
        
        const tweetText = generateDefaultTweet(selectedRelease);
        tweetTextArea.value = tweetText;
        updateCharCounter();
        showToast('Tweet reset to template', 'info');
    }

    function htmlToPlainText(html) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        
        // Format inline elements
        tempDiv.querySelectorAll('code').forEach(el => {
            el.replaceWith('`' + el.textContent.trim() + '`');
        });
        
        tempDiv.querySelectorAll('a').forEach(el => {
            el.replaceWith(el.textContent.trim());
        });

        // Get plain text and remove excessive whitespace
        let text = tempDiv.textContent || tempDiv.innerText || "";
        text = text.replace(/\s+/g, ' ').trim();
        return text;
    }

    function generateDefaultTweet(release) {
        const emojis = {
            'Feature': '🚀 New #BigQuery Feature',
            'Issue': '⚠️ #BigQuery Issue Update',
            'Change': '⚙️ #BigQuery Change',
            'Announcement': '📢 #BigQuery Announcement',
            'Breaking': '🚨 #BigQuery Breaking Change',
            'General': '💡 #BigQuery Update'
        };
        
        const prefix = `${emojis[release.type] || emojis['General']} (${release.date}):\n\n`;
        const suffix = `\n\nRead details: ${release.link}`;
        
        const maxBodyLen = 280 - prefix.length - suffix.length;
        let bodyText = htmlToPlainText(release.content);
        
        if (bodyText.length > maxBodyLen) {
            // Cut down to maximum length allowed
            let truncated = bodyText.substring(0, maxBodyLen - 3);
            // Try to truncate at a word boundary
            const lastSpace = truncated.lastIndexOf(' ');
            if (lastSpace > maxBodyLen / 2) {
                truncated = truncated.substring(0, lastSpace);
            }
            bodyText = truncated + '...';
        }
        
        return `${prefix}${bodyText}${suffix}`;
    }

    function updateCharCounter() {
        const len = tweetTextArea.value.length;
        const remaining = 280 - len;
        
        charCount.textContent = remaining;
        
        // Update character counter colors
        if (remaining < 0) {
            charCount.className = 'char-count danger';
            tweetBtn.disabled = true;
            tweetBtn.style.opacity = '0.5';
            tweetBtn.style.cursor = 'not-allowed';
        } else if (remaining <= 20) {
            charCount.className = 'char-count warning';
            tweetBtn.disabled = false;
            tweetBtn.style.opacity = '1';
            tweetBtn.style.cursor = 'pointer';
        } else {
            charCount.className = 'char-count';
            tweetBtn.disabled = false;
            tweetBtn.style.opacity = '1';
            tweetBtn.style.cursor = 'pointer';
        }

        // Update progress ring
        const progress = Math.min(len / 280, 1);
        const offset = circumference - (progress * circumference);
        progressRingCircle.style.strokeDashoffset = offset;
        
        // Progress ring color
        if (remaining < 0) {
            progressRingCircle.style.stroke = 'var(--color-issue)';
        } else if (remaining <= 20) {
            progressRingCircle.style.stroke = 'var(--color-announce)';
        } else {
            progressRingCircle.style.stroke = '#1d9bf0';
        }
    }

    /* ==========================================================================
       EVENT LISTENERS
       ========================================================================== */
    refreshBtn.addEventListener('click', () => {
        fetchReleases(true);
    });

    searchInput.addEventListener('input', () => {
        applyFiltersAndSearch();
    });

    // Filtering Tabs
    filterContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        
        // Toggle Active
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        currentFilterType = btn.dataset.type;
        applyFiltersAndSearch();
    });

    // Textarea interaction
    tweetTextArea.addEventListener('input', updateCharCounter);

    // Reset button
    resetTweetBtn.addEventListener('click', resetTweetToTemplate);

    // Tweet button intent
    tweetBtn.addEventListener('click', () => {
        if (!selectedRelease) return;
        const text = tweetTextArea.value;
        if (text.length > 280) {
            showToast('Tweet exceeds 280 characters limit!', 'error');
            return;
        }
        
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterIntentUrl, '_blank');
        showToast('Redirected to X (Twitter) Web Intent!', 'success');
    });

    /* ==========================================================================
       INITIAL LOAD
       ========================================================================== */
    fetchReleases();
});
