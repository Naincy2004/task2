const { useState, useEffect } = React;

function SongSplitter() {
    const [selectedFile, setSelectedFile] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [processingProgress, setProcessingProgress] = useState(0);
    const [processingStatus, setProcessingStatus] = useState('');
    const [separatedTracks, setSeparatedTracks] = useState(null);
    const [dragOver, setDragOver] = useState(false);
    const [jobId, setJobId] = useState(null);
    const [showOptions, setShowOptions] = useState(false);
    const [separationOptions, setSeparationOptions] = useState({
        removeVocals: false,
        removeInstruments: false,
        isolateVocals: false,
        isolateInstruments: false
    });
    const [playingTrack, setPlayingTrack] = useState(null);

    const supportedFormats = ['.mp3', '.wav', '.flac', '.m4a'];

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            validateAndSetFile(file);
        }
    };

    const validateAndSetFile = (file) => {
        const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
        
        if (!supportedFormats.includes(fileExtension)) {
            alert(`Unsupported file format. Please use: ${supportedFormats.join(', ')}`);
            return;
        }

        if (file.size > 50 * 1024 * 1024) { // 50MB limit
            alert('File size too large. Please use files smaller than 50MB.');
            return;
        }

        setSelectedFile(file);
        setSeparatedTracks(null);
        setProcessingProgress(0);
        setProcessingStatus('');
        setShowOptions(true); // Show options after file selection
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            validateAndSetFile(files[0]);
        }
    };

    const handleOptionChange = (option) => {
        setSeparationOptions(prev => {
            const newOptions = { ...prev };
            
            // Handle mutually exclusive options
            if (option === 'removeVocals') {
                newOptions.removeVocals = !prev.removeVocals;
                if (newOptions.removeVocals) {
                    newOptions.isolateVocals = false;
                }
            } else if (option === 'removeInstruments') {
                newOptions.removeInstruments = !prev.removeInstruments;
                if (newOptions.removeInstruments) {
                    newOptions.isolateInstruments = false;
                }
            } else if (option === 'isolateVocals') {
                newOptions.isolateVocals = !prev.isolateVocals;
                if (newOptions.isolateVocals) {
                    newOptions.removeVocals = false;
                }
            } else if (option === 'isolateInstruments') {
                newOptions.isolateInstruments = !prev.isolateInstruments;
                if (newOptions.isolateInstruments) {
                    newOptions.removeInstruments = false;
                }
            }
            
            return newOptions;
        });
    };

    const uploadFile = async (file) => {
        const formData = new FormData();
        formData.append('audio_file', file);

        try {
            const response = await fetch('http://localhost:3000/api/audio/upload', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`Upload failed: ${response.statusText}`);
            }

            const result = await response.json();
            return result.file_path;
        } catch (error) {
            console.error('Upload failed:', error);
            throw error;
        }
    };

    const startProcessing = async () => {
        if (!selectedFile) {
            alert('Please select an audio file first');
            return;
        }

        // Check if at least one option is selected
        const hasSelection = Object.values(separationOptions).some(option => option);
        if (!hasSelection) {
            alert('Please select at least one separation option');
            return;
        }

        setProcessing(true);
        setProcessingProgress(0);
        setProcessingStatus('Uploading file...');

        try {
            // Upload file
            setProcessingProgress(20);
            const filePath = await uploadFile(selectedFile);
            
            setProcessingStatus('Starting AI separation...');
            setProcessingProgress(40);

            // Start processing with selected options
            console.log('Sending processing request with options:', separationOptions);
            const processResponse = await API.processAudio({
                file_path: filePath,
                quality: 'high',
                model_type: 'spleeter:2stems-16kHz',
                options: separationOptions
            });

            console.log('Processing response:', processResponse);

            if (processResponse.success) {
                setProcessingStatus('Processing completed!');
                setProcessingProgress(100);
                setSeparatedTracks(processResponse.output_files);
                setShowOptions(false); // Hide options after processing
                console.log('Separated tracks:', processResponse.output_files);
            } else {
                throw new Error(processResponse.message || 'Processing failed');
            }

        } catch (error) {
            console.error('Processing failed:', error);
            setProcessingStatus('Processing failed: ' + error.message);
            alert('Processing failed: ' + error.message);
        } finally {
            setProcessing(false);
        }
    };

    const downloadTrack = (trackName, filePath) => {
        // Create download link
        const link = document.createElement('a');
        link.href = `http://localhost:3000/api/audio/download/${encodeURIComponent(filePath)}`;
        link.download = `${selectedFile.name.split('.')[0]}_${trackName}.wav`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const resetUpload = () => {
        // Stop any playing audio
        document.querySelectorAll('audio').forEach(audio => {
            audio.pause();
            audio.currentTime = 0;
        });
        
        setSelectedFile(null);
        setSeparatedTracks(null);
        setProcessingProgress(0);
        setProcessingStatus('');
        setJobId(null);
        setShowOptions(false);
        setPlayingTrack(null);
        setSeparationOptions({
            removeVocals: false,
            removeInstruments: false,
            isolateVocals: false,
            isolateInstruments: false
        });
    };

    return (
        <div>
            {/* Header */}
            <div className="text-center mb-8">
                <h1 style={{fontSize: '3rem', fontWeight: '700', marginBottom: 'var(--space-4)', background: 'linear-gradient(135deg, var(--primary), var(--primary-light))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'}}>
                    🎵 AI Song Splitter
                </h1>
                <p style={{fontSize: '1.25rem', color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto'}}>
                    Upload your favorite songs, choose separation options, listen to previews, and download high-quality separated tracks
                </p>
            </div>

            {/* Upload Section */}
            <div className="card mb-6">
                <div className="card-header">
                    <h2 className="card-title">Upload Your Song</h2>
                    <p className="card-subtitle">
                        Supported formats: MP3, WAV, FLAC, M4A • Max size: 50MB
                    </p>
                </div>

                {!selectedFile ? (
                    <div 
                        className={`upload-area ${dragOver ? 'dragover' : ''}`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => document.getElementById('fileInput').click()}
                    >
                        <div className="upload-icon">
                            <i className="fas fa-cloud-upload-alt"></i>
                        </div>
                        
                        <h3 style={{marginBottom: 'var(--space-2)', fontSize: '1.5rem'}}>
                            Drop your song here
                        </h3>
                        <p className="upload-text" style={{fontSize: '1.1rem', marginBottom: 'var(--space-4)'}}>
                            or click to browse files
                        </p>
                        
                        <div style={{display: 'flex', gap: 'var(--space-2)', justifyContent: 'center', flexWrap: 'wrap', fontSize: '0.875rem', color: 'var(--text-muted)'}}>
                            {supportedFormats.map(format => (
                                <span key={format} style={{
                                    padding: 'var(--space-1) var(--space-2)',
                                    background: 'var(--gray-100)',
                                    borderRadius: 'var(--radius-sm)',
                                    fontWeight: '500'
                                }}>
                                    {format.toUpperCase()}
                                </span>
                            ))}
                        </div>

                        <input
                            id="fileInput"
                            type="file"
                            accept={supportedFormats.join(',')}
                            onChange={handleFileSelect}
                            style={{display: 'none'}}
                        />
                    </div>
                ) : (
                    <div>
                        {/* File Info */}
                        <div style={{
                            background: 'var(--gray-50)',
                            borderRadius: 'var(--radius-lg)',
                            padding: 'var(--space-6)',
                            marginBottom: 'var(--space-6)'
                        }}>
                            <div className="flex items-center gap-4">
                                <div style={{
                                    width: '60px',
                                    height: '60px',
                                    background: 'linear-gradient(135deg, var(--primary), var(--primary-light))',
                                    borderRadius: 'var(--radius-lg)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                    fontSize: '1.5rem'
                                }}>
                                    <i className="fas fa-music"></i>
                                </div>
                                <div style={{flex: 1}}>
                                    <h3 style={{fontWeight: '600', marginBottom: 'var(--space-1)'}}>{selectedFile.name}</h3>
                                    <p style={{color: 'var(--text-secondary)', fontSize: '0.875rem'}}>
                                        Size: {formatFileSize(selectedFile.size)} • 
                                        Type: {selectedFile.type || 'Audio file'}
                                    </p>
                                </div>
                                <button 
                                    className="btn btn-secondary btn-sm"
                                    onClick={resetUpload}
                                    disabled={processing}
                                >
                                    <i className="fas fa-times"></i> Remove
                                </button>
                            </div>
                        </div>

                        {/* Separation Options */}
                        {showOptions && (
                            <div style={{
                                background: 'linear-gradient(135deg, var(--primary)10, var(--secondary)05)',
                                borderRadius: 'var(--radius-lg)',
                                padding: 'var(--space-6)',
                                marginBottom: 'var(--space-6)',
                                border: '2px solid var(--primary)20'
                            }}>
                                <h3 style={{
                                    fontWeight: '600', 
                                    marginBottom: 'var(--space-4)',
                                    color: 'var(--text-primary)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 'var(--space-2)'
                                }}>
                                    <i className="fas fa-sliders-h" style={{color: 'var(--primary)'}}></i>
                                    Choose Separation Options
                                </h3>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Remove Options */}
                                    <div>
                                        <h4 style={{
                                            fontWeight: '500', 
                                            marginBottom: 'var(--space-3)',
                                            color: 'var(--danger)',
                                            fontSize: '0.875rem',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>
                                            Remove Audio
                                        </h4>
                                        
                                        <div style={{display: 'flex', flexDirection: 'column', gap: 'var(--space-3)'}}>
                                            <label style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-3)',
                                                cursor: 'pointer',
                                                padding: 'var(--space-3)',
                                                borderRadius: 'var(--radius-md)',
                                                background: separationOptions.removeVocals ? 'var(--danger)15' : 'var(--gray-50)',
                                                border: `2px solid ${separationOptions.removeVocals ? 'var(--danger)' : 'var(--gray-200)'}`,
                                                transition: 'all 0.2s ease'
                                            }}>
                                                <input
                                                    type="checkbox"
                                                    checked={separationOptions.removeVocals}
                                                    onChange={() => handleOptionChange('removeVocals')}
                                                    style={{display: 'none'}}
                                                />
                                                <div style={{
                                                    width: '20px',
                                                    height: '20px',
                                                    borderRadius: '4px',
                                                    background: separationOptions.removeVocals ? 'var(--danger)' : 'transparent',
                                                    border: `2px solid ${separationOptions.removeVocals ? 'var(--danger)' : 'var(--gray-400)'}`,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: 'white',
                                                    fontSize: '0.75rem'
                                                }}>
                                                    {separationOptions.removeVocals && <i className="fas fa-check"></i>}
                                                </div>
                                                <div>
                                                    <div style={{fontWeight: '500', marginBottom: 'var(--space-1)'}}>
                                                        <i className="fas fa-microphone-slash" style={{marginRight: 'var(--space-2)', color: 'var(--danger)'}}></i>
                                                        Remove Vocals
                                                    </div>
                                                    <div style={{fontSize: '0.75rem', color: 'var(--text-secondary)'}}>
                                                        Get instrumental track only
                                                    </div>
                                                </div>
                                            </label>
                                            
                                            <label style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-3)',
                                                cursor: 'pointer',
                                                padding: 'var(--space-3)',
                                                borderRadius: 'var(--radius-md)',
                                                background: separationOptions.removeInstruments ? 'var(--danger)15' : 'var(--gray-50)',
                                                border: `2px solid ${separationOptions.removeInstruments ? 'var(--danger)' : 'var(--gray-200)'}`,
                                                transition: 'all 0.2s ease'
                                            }}>
                                                <input
                                                    type="checkbox"
                                                    checked={separationOptions.removeInstruments}
                                                    onChange={() => handleOptionChange('removeInstruments')}
                                                    style={{display: 'none'}}
                                                />
                                                <div style={{
                                                    width: '20px',
                                                    height: '20px',
                                                    borderRadius: '4px',
                                                    background: separationOptions.removeInstruments ? 'var(--danger)' : 'transparent',
                                                    border: `2px solid ${separationOptions.removeInstruments ? 'var(--danger)' : 'var(--gray-400)'}`,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: 'white',
                                                    fontSize: '0.75rem'
                                                }}>
                                                    {separationOptions.removeInstruments && <i className="fas fa-check"></i>}
                                                </div>
                                                <div>
                                                    <div style={{fontWeight: '500', marginBottom: 'var(--space-1)'}}>
                                                        <i className="fas fa-music" style={{marginRight: 'var(--space-2)', color: 'var(--danger)', textDecoration: 'line-through'}}></i>
                                                        Remove Instruments
                                                    </div>
                                                    <div style={{fontSize: '0.75rem', color: 'var(--text-secondary)'}}>
                                                        Get vocals track only
                                                    </div>
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                    
                                    {/* Isolate Options */}
                                    <div>
                                        <h4 style={{
                                            fontWeight: '500', 
                                            marginBottom: 'var(--space-3)',
                                            color: 'var(--secondary)',
                                            fontSize: '0.875rem',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>
                                            Isolate Audio
                                        </h4>
                                        
                                        <div style={{display: 'flex', flexDirection: 'column', gap: 'var(--space-3)'}}>
                                            <label style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-3)',
                                                cursor: 'pointer',
                                                padding: 'var(--space-3)',
                                                borderRadius: 'var(--radius-md)',
                                                background: separationOptions.isolateVocals ? 'var(--secondary)15' : 'var(--gray-50)',
                                                border: `2px solid ${separationOptions.isolateVocals ? 'var(--secondary)' : 'var(--gray-200)'}`,
                                                transition: 'all 0.2s ease'
                                            }}>
                                                <input
                                                    type="checkbox"
                                                    checked={separationOptions.isolateVocals}
                                                    onChange={() => handleOptionChange('isolateVocals')}
                                                    style={{display: 'none'}}
                                                />
                                                <div style={{
                                                    width: '20px',
                                                    height: '20px',
                                                    borderRadius: '4px',
                                                    background: separationOptions.isolateVocals ? 'var(--secondary)' : 'transparent',
                                                    border: `2px solid ${separationOptions.isolateVocals ? 'var(--secondary)' : 'var(--gray-400)'}`,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: 'white',
                                                    fontSize: '0.75rem'
                                                }}>
                                                    {separationOptions.isolateVocals && <i className="fas fa-check"></i>}
                                                </div>
                                                <div>
                                                    <div style={{fontWeight: '500', marginBottom: 'var(--space-1)'}}>
                                                        <i className="fas fa-microphone" style={{marginRight: 'var(--space-2)', color: 'var(--secondary)'}}></i>
                                                        Isolate Vocals
                                                    </div>
                                                    <div style={{fontSize: '0.75rem', color: 'var(--text-secondary)'}}>
                                                        Extract clean vocal track
                                                    </div>
                                                </div>
                                            </label>
                                            
                                            <label style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-3)',
                                                cursor: 'pointer',
                                                padding: 'var(--space-3)',
                                                borderRadius: 'var(--radius-md)',
                                                background: separationOptions.isolateInstruments ? 'var(--secondary)15' : 'var(--gray-50)',
                                                border: `2px solid ${separationOptions.isolateInstruments ? 'var(--secondary)' : 'var(--gray-200)'}`,
                                                transition: 'all 0.2s ease'
                                            }}>
                                                <input
                                                    type="checkbox"
                                                    checked={separationOptions.isolateInstruments}
                                                    onChange={() => handleOptionChange('isolateInstruments')}
                                                    style={{display: 'none'}}
                                                />
                                                <div style={{
                                                    width: '20px',
                                                    height: '20px',
                                                    borderRadius: '4px',
                                                    background: separationOptions.isolateInstruments ? 'var(--secondary)' : 'transparent',
                                                    border: `2px solid ${separationOptions.isolateInstruments ? 'var(--secondary)' : 'var(--gray-400)'}`,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: 'white',
                                                    fontSize: '0.75rem'
                                                }}>
                                                    {separationOptions.isolateInstruments && <i className="fas fa-check"></i>}
                                                </div>
                                                <div>
                                                    <div style={{fontWeight: '500', marginBottom: 'var(--space-1)'}}>
                                                        <i className="fas fa-guitar" style={{marginRight: 'var(--space-2)', color: 'var(--secondary)'}}></i>
                                                        Isolate Instruments
                                                    </div>
                                                    <div style={{fontSize: '0.75rem', color: 'var(--text-secondary)'}}>
                                                        Extract instrumental track
                                                    </div>
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                                
                                <div style={{
                                    marginTop: 'var(--space-4)',
                                    padding: 'var(--space-3)',
                                    background: 'var(--gray-100)',
                                    borderRadius: 'var(--radius-md)',
                                    fontSize: '0.75rem',
                                    color: 'var(--text-secondary)'
                                }}>
                                    <i className="fas fa-info-circle" style={{marginRight: 'var(--space-2)', color: 'var(--primary)'}}></i>
                                    <strong>Tip:</strong> You can select multiple options to get different versions of your song. 
                                    Remove options create karaoke-style tracks, while isolate options extract clean separated audio.
                                </div>
                            </div>
                        )}

                        {/* Processing Status */}
                        {processing && (
                            <div style={{marginBottom: 'var(--space-6)'}}>
                                <div className="flex justify-between items-center mb-2">
                                    <span style={{fontWeight: '500'}}>{processingStatus}</span>
                                    <span style={{fontWeight: '600'}}>{processingProgress}%</span>
                                </div>
                                <div className="progress-bar">
                                    <div 
                                        className="progress-fill" 
                                        style={{width: `${processingProgress}%`}}
                                    ></div>
                                </div>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex gap-3">
                            <button 
                                className="btn btn-primary btn-lg"
                                onClick={startProcessing}
                                disabled={processing}
                                style={{flex: 1}}
                            >
                                {processing ? (
                                    <>
                                        <span className="loading"></span>
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-magic"></i>
                                        Split Song with AI
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Results Section */}
            {separatedTracks && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">✨ Separated Tracks</h2>
                        <p className="card-subtitle">Your song has been successfully separated!</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.entries(separatedTracks).map(([trackName, filePath]) => {
                            const getTrackInfo = (name) => {
                                switch(name) {
                                    case 'instrumental':
                                        return {
                                            icon: 'fa-music',
                                            color: 'var(--secondary)',
                                            title: 'Instrumental Track',
                                            description: 'Vocals removed - perfect for karaoke'
                                        };
                                    case 'vocals_only':
                                        return {
                                            icon: 'fa-microphone',
                                            color: 'var(--primary)',
                                            title: 'Vocals Only',
                                            description: 'Instruments removed - pure vocals'
                                        };
                                    case 'vocals_isolated':
                                        return {
                                            icon: 'fa-microphone',
                                            color: 'var(--primary)',
                                            title: 'Isolated Vocals',
                                            description: 'Clean vocal extraction'
                                        };
                                    case 'instruments_isolated':
                                        return {
                                            icon: 'fa-guitar',
                                            color: 'var(--accent)',
                                            title: 'Isolated Instruments',
                                            description: 'Clean instrumental extraction'
                                        };
                                    case 'vocals':
                                        return {
                                            icon: 'fa-microphone',
                                            color: 'var(--primary)',
                                            title: 'Vocals',
                                            description: 'Vocal track'
                                        };
                                    case 'accompaniment':
                                        return {
                                            icon: 'fa-music',
                                            color: 'var(--secondary)',
                                            title: 'Accompaniment',
                                            description: 'Instrumental backing'
                                        };
                                    default:
                                        return {
                                            icon: 'fa-file-audio',
                                            color: 'var(--gray-500)',
                                            title: name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
                                            description: 'Audio track'
                                        };
                                }
                            };
                            
                            const trackInfo = getTrackInfo(trackName);
                            
                            return (
                                <div key={trackName} style={{
                                    background: 'var(--gray-50)',
                                    borderRadius: 'var(--radius-lg)',
                                    padding: 'var(--space-4)',
                                    border: `2px solid ${trackInfo.color}30`,
                                    transition: 'all 0.2s ease'
                                }}>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div style={{
                                                width: '40px',
                                                height: '40px',
                                                background: trackInfo.color,
                                                borderRadius: 'var(--radius-md)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'white'
                                            }}>
                                                <i className={`fas ${trackInfo.icon}`}></i>
                                            </div>
                                            <div>
                                                <h4 style={{fontWeight: '600', marginBottom: 'var(--space-1)'}}>
                                                    {trackInfo.title}
                                                </h4>
                                                <p style={{fontSize: '0.75rem', color: 'var(--text-secondary)'}}>
                                                    {trackInfo.description}
                                                </p>
                                            </div>
                                        </div>
                                        <div style={{display: 'flex', gap: 'var(--space-2)'}}>
                                            <button 
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => {
                                                    const audioId = `audio-${trackName}`;
                                                    const audio = document.getElementById(audioId);
                                                    
                                                    if (playingTrack === trackName) {
                                                        // Currently playing, pause it
                                                        audio.pause();
                                                        setPlayingTrack(null);
                                                    } else {
                                                        // Pause all other audio players
                                                        document.querySelectorAll('audio').forEach(a => {
                                                            a.pause();
                                                        });
                                                        // Play this track
                                                        audio.play();
                                                        setPlayingTrack(trackName);
                                                    }
                                                }}
                                                style={{minWidth: '80px'}}
                                            >
                                                <i className={`fas ${playingTrack === trackName ? 'fa-pause' : 'fa-play'}`}></i> 
                                                {playingTrack === trackName ? 'Pause' : 'Play'}
                                            </button>
                                            <button 
                                                className="btn btn-primary btn-sm"
                                                onClick={() => downloadTrack(trackName, filePath)}
                                                style={{background: trackInfo.color}}
                                            >
                                                <i className="fas fa-download"></i> Download
                                            </button>
                                        </div>
                                    </div>
                                    
                                    {/* Audio Player */}
                                    <div style={{marginTop: 'var(--space-3)', padding: 'var(--space-3)', background: 'var(--gray-100)', borderRadius: 'var(--radius-md)'}}>
                                        <audio 
                                            id={`audio-${trackName}`}
                                            controls 
                                            preload="none"
                                            style={{width: '100%', height: '40px'}}
                                            onPlay={() => setPlayingTrack(trackName)}
                                            onPause={() => setPlayingTrack(null)}
                                            onEnded={() => setPlayingTrack(null)}
                                        >
                                            <source src={`http://localhost:3000/api/audio/download/${encodeURIComponent(filePath)}`} type="audio/wav" />
                                            Your browser does not support the audio element.
                                        </audio>
                                        <div style={{
                                            fontSize: '0.75rem', 
                                            color: 'var(--text-secondary)', 
                                            marginTop: 'var(--space-2)',
                                            textAlign: 'center'
                                        }}>
                                            <i className="fas fa-headphones" style={{marginRight: 'var(--space-1)'}}></i>
                                            Use headphones for best audio quality
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{marginTop: 'var(--space-6)', textAlign: 'center'}}>
                        <button 
                            className="btn btn-secondary"
                            onClick={resetUpload}
                        >
                            <i className="fas fa-plus"></i> Process Another Song
                        </button>
                    </div>
                </div>
            )}

            {/* Features Section */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">🎯 Separation Options</h2>
                    <p className="card-subtitle">Choose exactly what you want from your songs</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="text-center">
                        <div style={{color: 'var(--danger)', fontSize: '2.5rem', marginBottom: 'var(--space-3)'}}>
                            <i className="fas fa-microphone-slash"></i>
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)'}}>Remove Vocals</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Create karaoke tracks by removing vocals and keeping instruments
                        </p>
                    </div>
                    
                    <div className="text-center">
                        <div style={{color: 'var(--danger)', fontSize: '2.5rem', marginBottom: 'var(--space-3)'}}>
                            <i className="fas fa-music" style={{textDecoration: 'line-through'}}></i>
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)'}}>Remove Instruments</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Get acapella tracks by removing instruments and keeping vocals
                        </p>
                    </div>
                    
                    <div className="text-center">
                        <div style={{color: 'var(--secondary)', fontSize: '2.5rem', marginBottom: 'var(--space-3)'}}>
                            <i className="fas fa-microphone"></i>
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)'}}>Isolate Vocals</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Extract clean, isolated vocal tracks for remixing or analysis
                        </p>
                    </div>
                    
                    <div className="text-center">
                        <div style={{color: 'var(--accent)', fontSize: '2.5rem', marginBottom: 'var(--space-3)'}}>
                            <i className="fas fa-guitar"></i>
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)'}}>Isolate Instruments</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Extract clean instrumental tracks perfect for covers or backing tracks
                        </p>
                    </div>
                </div>
                
                <div style={{
                    marginTop: 'var(--space-6)',
                    padding: 'var(--space-4)',
                    background: 'linear-gradient(135deg, var(--primary)10, var(--secondary)05)',
                    borderRadius: 'var(--radius-lg)',
                    textAlign: 'center'
                }}>
                    <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--primary)'}}>
                        <i className="fas fa-magic" style={{marginRight: 'var(--space-2)'}}></i>
                        Mix & Match Options
                    </h4>
                    <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                        Select multiple options to get different versions of your song in one go. 
                        Perfect for musicians, DJs, and content creators who need various track versions.
                    </p>
                </div>
            </div>

            {/* Workflow Section */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">🎯 How It Works</h2>
                    <p className="card-subtitle">Simple 4-step process to get your separated tracks</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="text-center">
                        <div style={{
                            width: '60px',
                            height: '60px',
                            background: 'linear-gradient(135deg, var(--primary), var(--primary-light))',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '1.5rem',
                            margin: '0 auto var(--space-3) auto',
                            fontWeight: '700'
                        }}>
                            1
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--primary)'}}>Upload</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Drag & drop your audio file or click to browse
                        </p>
                    </div>
                    
                    <div className="text-center">
                        <div style={{
                            width: '60px',
                            height: '60px',
                            background: 'linear-gradient(135deg, var(--secondary), var(--accent))',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '1.5rem',
                            margin: '0 auto var(--space-3) auto',
                            fontWeight: '700'
                        }}>
                            2
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--secondary)'}}>Choose Options</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Select what you want: remove vocals, isolate instruments, etc.
                        </p>
                    </div>
                    
                    <div className="text-center">
                        <div style={{
                            width: '60px',
                            height: '60px',
                            background: 'linear-gradient(135deg, var(--accent), var(--danger))',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '1.5rem',
                            margin: '0 auto var(--space-3) auto',
                            fontWeight: '700'
                        }}>
                            3
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--accent)'}}>Listen</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Preview each separated track with built-in audio players
                        </p>
                    </div>
                    
                    <div className="text-center">
                        <div style={{
                            width: '60px',
                            height: '60px',
                            background: 'linear-gradient(135deg, var(--success), var(--secondary))',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '1.5rem',
                            margin: '0 auto var(--space-3) auto',
                            fontWeight: '700'
                        }}>
                            4
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)', color: 'var(--success)'}}>Download</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Download high-quality WAV files of your separated tracks
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
