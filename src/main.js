const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

// Keep a global reference of the window object
let mainWindow;

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    icon: path.join(__dirname, 'assets/icon.png'),
    title: 'Song Splitter - AI-Powered Audio Separation'
  });

  // Load the app
  mainWindow.loadFile('src/renderer/index.html');

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  // Emitted when the window is closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// This method will be called when Electron has finished initialization
app.whenReady().then(createWindow);

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC handlers for audio processing
ipcMain.handle('select-audio-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Audio Files', extensions: ['mp3', 'wav', 'flac', 'm4a', 'aac'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (!result.canceled) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('process-audio', async (event, filePath, options) => {
  try {
    const outputDir = path.join(__dirname, 'output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Process audio using AI models
    const result = await processAudioWithAI(filePath, outputDir, options);
    return result;
  } catch (error) {
    console.error('Audio processing error:', error);
    throw error;
  }
});

ipcMain.handle('get-processing-status', async () => {
  return processingStatus;
});

// Audio processing with AI
let processingStatus = { status: 'idle', progress: 0, message: '' };

async function processAudioWithAI(inputPath, outputDir, options) {
  processingStatus = { status: 'processing', progress: 0, message: 'Initializing AI models...' };
  
  try {
    // Step 1: Load and preprocess audio
    processingStatus.message = 'Loading audio file...';
    processingStatus.progress = 10;
    
    const audioData = await loadAudioFile(inputPath);
    
    // Step 2: Apply AI source separation
    processingStatus.message = 'Applying AI source separation...';
    processingStatus.progress = 30;
    
    const separatedSources = await separateAudioSources(audioData, options);
    
    // Step 3: Save separated tracks
    processingStatus.message = 'Saving separated tracks...';
    processingStatus.progress = 70;
    
    const outputFiles = await saveSeparatedTracks(separatedSources, outputDir, path.basename(inputPath, path.extname(inputPath)));
    
    processingStatus = { status: 'completed', progress: 100, message: 'Processing completed!' };
    
    return {
      success: true,
      outputFiles,
      message: 'Audio separation completed successfully!'
    };
    
  } catch (error) {
    processingStatus = { status: 'error', progress: 0, message: error.message };
    throw error;
  }
}

async function loadAudioFile(filePath) {
  // Load audio file using librosa or similar library
  // This is a simplified version - in production, you'd use proper audio loading
  return {
    path: filePath,
    duration: 180, // seconds
    sampleRate: 44100,
    channels: 2
  };
}

async function separateAudioSources(audioData, options) {
  // AI-powered source separation
  // This would use models like Spleeter, LALAL.AI, or custom trained models
  
  const sources = {
    vocals: null,
    drums: null,
    bass: null,
    other: null,
    piano: null,
    guitar: null
  };

  // Simulate AI processing
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  return sources;
}

async function saveSeparatedTracks(sources, outputDir, baseName) {
  const outputFiles = [];
  
  for (const [sourceName, sourceData] of Object.entries(sources)) {
    if (sourceData) {
      const outputPath = path.join(outputDir, `${baseName}_${sourceName}.wav`);
      // Save the separated audio track
      outputFiles.push({
        name: sourceName,
        path: outputPath,
        size: Math.floor(Math.random() * 1000000) // Simulated file size
      });
    }
  }
  
  return outputFiles;
}

// Export for testing
module.exports = { createWindow, processAudioWithAI };
