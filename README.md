# 🎵 AI Song Splitter - Web-Based Audio Separation

A powerful web-based AI song splitter that separates vocals from instruments with professional quality. Upload your favorite songs, choose separation options, preview the results, and download high-quality separated tracks.

## ✨ Features

### 🎧 Audio Separation Options
- **Remove Vocals** - Create karaoke tracks (instrumental only)
- **Remove Instruments** - Get acapella versions (vocals only)
- **Isolate Vocals** - Extract clean vocal tracks for remixing
- **Isolate Instruments** - Extract pure instrumental tracks
- **Mix & Match** - Select multiple options for different versions

### 🎵 Audio Playback & Preview
- **Built-in Audio Players** - Preview separated tracks before downloading
- **Play/Pause Controls** - Smart playback with visual feedback
- **Quality Preview** - Listen to results before committing to download
- **Synchronized Playback** - Only one track plays at a time

### 📁 File Support & Upload
- **Multiple Formats** - MP3, WAV, FLAC, M4A support
- **Drag & Drop Interface** - Easy file upload with visual feedback
- **File Validation** - Automatic format and size checking
- **Large Files** - Support for files up to 50MB
- **Progress Tracking** - Real-time upload and processing progress

## 🛠️ Technology Stack

### Backend
- **FastAPI** - Modern Python web framework
- **Python 3.8+** - Core backend language
- **Spleeter** - AI-powered audio separation (with mock fallback)
- **librosa** - Audio processing library
- **uvicorn** - ASGI server
- **CORS Support** - Cross-origin resource sharing

### Frontend
- **React 18** - Modern UI framework
- **HTML5 Audio** - Built-in audio playback
- **CSS3** - Modern styling and animations
- **Babel** - JSX transformation
- **Font Awesome** - Professional icons
- **Responsive Design** - Works on desktop and mobile

### AI/ML Components
- **Spleeter** - Facebook's source separation model
- **Mock Separator** - Development fallback
- **Audio Streaming** - Optimized audio delivery
- **File Processing** - Multipart form data handling

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or higher
- Modern web browser

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/ai-song-splitter.git
   cd ai-song-splitter
   ```

2. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Start the backend server:**
   ```bash
   python src/app.py
   ```

4. **Start the frontend server:**
   ```bash
   python frontend/server.py
   ```

5. **Open your browser:**
   Navigate to `http://localhost:8081`

## 🎯 How to Use

### 1. 📁 Upload Your Song
- Drag and drop an audio file or click to browse
- Supported formats: MP3, WAV, FLAC, M4A
- Maximum file size: 50MB

### 2. ⚙️ Choose Separation Options
- **Remove Vocals**: Perfect for karaoke
- **Remove Instruments**: Great for acapella versions
- **Isolate Vocals**: Clean vocal extraction for remixing
- **Isolate Instruments**: Pure instrumental tracks

### 3. 🎧 Listen to Previews
- Use built-in audio players to preview each separated track
- Compare different separation results
- Ensure quality meets your needs

### 4. 💾 Download Your Tracks
- Download high-quality WAV files
- Individual downloads for each separated track
- Professional naming convention

## 🎛️ Configuration

### Processing Options
- **Quality Levels**: Low, Medium, High
- **Source Selection**: Choose specific instruments to extract
- **Output Format**: WAV, MP3, FLAC
- **Sample Rate**: 44.1kHz, 48kHz, 96kHz

### AI Model Settings
- **Model Type**: Spleeter, LALAL.AI, Custom
- **Confidence Threshold**: Adjust separation sensitivity
- **Processing Mode**: CPU, GPU acceleration
- **Batch Size**: For multiple file processing

## 🔧 Development

### Project Structure
```
my-project/
├── src/
│   ├── main.js                 # Electron main process
│   ├── renderer/               # Desktop UI
│   │   ├── index.html
│   │   ├── styles.css
│   │   └── renderer.js
│   └── ai-processor/           # AI processing modules
│       └── audio-separator.js
├── mobile/                     # React Native app
│   ├── App.js
│   ├── package.json
│   └── app.json
├── assets/                     # App assets
├── output/                     # Processed files
└── package.json
```

### Building for Production

#### Desktop App
```bash
# Build for current platform
npm run build:electron

# Build for specific platform
npm run build:electron -- --win
npm run build:electron -- --mac
npm run build:electron -- --linux
```

#### Mobile App
```bash
# Build for Android
npm run build:android

# Build for iOS
npm run build:ios
```

## 🤖 AI Models & Processing

### Supported Models
- **Spleeter** - Facebook's source separation model
- **LALAL.AI** - Commercial AI service
- **Custom Models** - User-trained models
- **Hybrid Processing** - Multiple model ensemble

### Processing Pipeline
1. **Audio Loading** - Load and validate input file
2. **Preprocessing** - Normalize and prepare audio
3. **AI Separation** - Apply machine learning models
4. **Post-processing** - Enhance and clean separated tracks
5. **Export** - Save in desired format

### Performance Optimization
- **GPU Acceleration** - CUDA/OpenCL support
- **Batch Processing** - Multiple files simultaneously
- **Memory Management** - Efficient audio buffer handling
- **Caching** - Model and result caching

## 📊 Supported Formats

### Input Formats
- MP3 (MPEG-1 Audio Layer 3)
- WAV (Waveform Audio File Format)
- FLAC (Free Lossless Audio Codec)
- M4A (MPEG-4 Audio)
- AAC (Advanced Audio Coding)

### Output Formats
- WAV (Uncompressed, highest quality)
- MP3 (Compressed, smaller file size)
- FLAC (Lossless compression)
- M4A (Apple format)

## 🔒 Privacy & Security

### Data Handling
- **Local Processing** - Audio processed on device
- **No Cloud Upload** - Files never leave your device
- **Temporary Files** - Automatic cleanup of processing files
- **Secure Storage** - Encrypted temporary storage

### Permissions
- **File Access** - Read audio files from device
- **Storage** - Save processed files
- **Microphone** - Record audio (mobile only)
- **Network** - Optional cloud processing

## 🐛 Troubleshooting

### Common Issues

#### Desktop App
- **Audio not loading**: Check file format and size
- **Processing fails**: Ensure FFmpeg is installed
- **Slow performance**: Close other applications
- **Memory errors**: Reduce file size or quality

#### Mobile App
- **File picker not working**: Check permissions
- **Processing crashes**: Restart the app
- **Storage full**: Clear app cache
- **Sharing fails**: Check sharing permissions

### Performance Tips
- **Use WAV format** for best quality
- **Close other apps** during processing
- **Ensure sufficient storage** space
- **Use high-quality source** audio

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Code Style
- Follow ESLint configuration
- Use TypeScript for type safety
- Write comprehensive tests
- Document new features

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Spleeter** - Facebook's source separation model
- **LALAL.AI** - Commercial AI service
- **TensorFlow.js** - Machine learning framework
- **Electron** - Desktop app framework
- **React Native** - Mobile app framework
- **Expo** - React Native development platform

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the troubleshooting guide
- Contact the development team

---

**Built with ❤️ for music lovers and audio enthusiasts**