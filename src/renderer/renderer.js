const { ipcRenderer } = require('electron');
const path = require('path');

// DOM Elements
const uploadArea = document.getElementById('uploadArea');
const browseBtn = document.getElementById('browseBtn');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const removeFile = document.getElementById('removeFile');
const processBtn = document.getElementById('processBtn');
const processingSection = document.getElementById('processingSection');
const resultsSection = document.getElementById('resultsSection');
const resultsGrid = document.getElementById('resultsGrid');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const processAnotherBtn = document.getElementById('processAnotherBtn');
const aboutModal = document.getElementById('aboutModal');
const aboutBtn = document.getElementById('aboutBtn');
const closeAboutBtn = document.getElementById('closeAboutBtn');

// State
let selectedFile = null;
let processingInterval = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    updateUI();
});

function initializeEventListeners() {
    // File upload
    uploadArea.addEventListener('click', () => browseBtn.click());
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    browseBtn.addEventListener('click', handleFileSelect);
    removeFile.addEventListener('click', clearSelectedFile);
    
    // Processing
    processBtn.addEventListener('click', startProcessing);
    
    // Results
    downloadAllBtn.addEventListener('click', downloadAllResults);
    processAnotherBtn.addEventListener('click', resetApp);
    
    // Modal
    aboutBtn.addEventListener('click', () => showModal(aboutModal));
    closeAboutBtn.addEventListener('click', () => hideModal(aboutModal));
    
    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === aboutModal) {
            hideModal(aboutModal);
        }
    });
}

function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
}

async function handleFileSelect() {
    try {
        const filePath = await ipcRenderer.invoke('select-audio-file');
        if (filePath) {
            const file = { path: filePath, name: path.basename(filePath) };
            handleFile(file);
        }
    } catch (error) {
        showError('Failed to select file: ' + error.message);
    }
}

function handleFile(file) {
    selectedFile = file;
    updateUI();
    
    // Show file info
    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size || 0);
    fileInfo.style.display = 'block';
    
    // Enable process button
    processBtn.disabled = false;
}

function clearSelectedFile() {
    selectedFile = null;
    updateUI();
    fileInfo.style.display = 'none';
    processBtn.disabled = true;
}

function updateUI() {
    // Update process button state
    processBtn.disabled = !selectedFile;
    
    // Update button text
    if (selectedFile) {
        processBtn.innerHTML = '<i class="fas fa-magic"></i> Start AI Separation';
    } else {
        processBtn.innerHTML = '<i class="fas fa-magic"></i> Select a file first';
    }
}

async function startProcessing() {
    if (!selectedFile) return;
    
    try {
        // Get selected options
        const options = getSelectedOptions();
        
        // Show processing section
        processingSection.style.display = 'block';
        resultsSection.style.display = 'none';
        processBtn.disabled = true;
        
        // Start processing
        const result = await ipcRenderer.invoke('process-audio', selectedFile.path, options);
        
        // Show results
        showResults(result.outputFiles);
        
    } catch (error) {
        showError('Processing failed: ' + error.message);
        resetProcessing();
    }
}

function getSelectedOptions() {
    const options = {};
    const checkboxes = document.querySelectorAll('.option-card input[type="checkbox"]');
    
    checkboxes.forEach(checkbox => {
        options[checkbox.id] = checkbox.checked;
    });
    
    return options;
}

function showResults(outputFiles) {
    resultsGrid.innerHTML = '';
    
    outputFiles.forEach(file => {
        const resultCard = createResultCard(file);
        resultsGrid.appendChild(resultCard);
    });
    
    resultsSection.style.display = 'block';
    processingSection.style.display = 'none';
    processBtn.disabled = false;
}

function createResultCard(file) {
    const card = document.createElement('div');
    card.className = 'result-card fade-in';
    
    const icon = getIconForSource(file.name);
    const size = formatFileSize(file.size);
    
    card.innerHTML = `
        <i class="${icon}"></i>
        <h4>${capitalizeFirst(file.name)}</h4>
        <p>Size: ${size}</p>
        <button class="download-btn" onclick="downloadFile('${file.path}')">
            <i class="fas fa-download"></i> Download
        </button>
    `;
    
    return card;
}

function getIconForSource(sourceName) {
    const icons = {
        vocals: 'fas fa-microphone',
        drums: 'fas fa-drum',
        bass: 'fas fa-guitar',
        piano: 'fas fa-piano',
        guitar: 'fas fa-guitar',
        other: 'fas fa-music'
    };
    
    return icons[sourceName] || 'fas fa-music';
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function downloadFile(filePath) {
    // In a real app, this would trigger the download
    console.log('Downloading:', filePath);
    showNotification('Download started for ' + path.basename(filePath));
}

function downloadAllResults() {
    const downloadBtns = document.querySelectorAll('.download-btn');
    downloadBtns.forEach(btn => btn.click());
    showNotification('All downloads started');
}

function resetApp() {
    clearSelectedFile();
    resultsSection.style.display = 'none';
    processingSection.style.display = 'none';
    updateUI();
}

function resetProcessing() {
    processingSection.style.display = 'none';
    processBtn.disabled = false;
    updateUI();
}

function showModal(modal) {
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function hideModal(modal) {
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function showError(message) {
    // Create error notification
    const notification = document.createElement('div');
    notification.className = 'error-notification';
    notification.innerHTML = `
        <i class="fas fa-exclamation-triangle"></i>
        <span>${message}</span>
    `;
    
    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff4757;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(255, 71, 87, 0.3);
        z-index: 1000;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 5 seconds
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

function showNotification(message) {
    // Create success notification
    const notification = document.createElement('div');
    notification.className = 'success-notification';
    notification.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    
    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #2ed573;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(46, 213, 115, 0.3);
        z-index: 1000;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
`;
document.head.appendChild(style);

// Make functions globally available
window.downloadFile = downloadFile;
