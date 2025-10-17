const { useState, useEffect } = React;

function AudioProcessor({ user }) {
    const [selectedFile, setSelectedFile] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [processingJobs, setProcessingJobs] = useState([]);
    const [supportedFormats, setSupportedFormats] = useState([]);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [dragOver, setDragOver] = useState(false);

    useEffect(() => {
        loadProcessingJobs();
        loadSupportedFormats();
    }, []);

    const loadProcessingJobs = async () => {
        try {
            const response = await API.getProcessingJobs();
            setProcessingJobs(Object.values(response.jobs));
        } catch (error) {
            console.error('Failed to load processing jobs:', error);
        }
    };

    const loadSupportedFormats = async () => {
        try {
            const response = await API.getSupportedFormats();
            setSupportedFormats(response.supported_formats);
        } catch (error) {
            console.error('Failed to load supported formats:', error);
            setSupportedFormats(['.mp3', '.wav', '.flac', '.m4a', '.aac']);
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
        }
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
            setSelectedFile(files[0]);
        }
    };

    const handleProcessAudio = async () => {
        if (!selectedFile) {
            alert('Please select an audio file first');
            return;
        }

        setProcessing(true);
        setUploadProgress(0);

        try {
            // Simulate upload progress
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => {
                    if (prev >= 90) {
                        clearInterval(progressInterval);
                        return 90;
                    }
                    return prev + 10;
                });
            }, 200);

            // In a real implementation, you would upload the file first
            // For now, we'll simulate with a file path
            const mockFilePath = `/uploads/${selectedFile.name}`;
            
            const response = await API.processAudio({
                file_path: mockFilePath,
                quality: 'high',
                model_type: 'spleeter:2stems-16kHz'
            });

            setUploadProgress(100);
            clearInterval(progressInterval);
            
            // Refresh jobs list
            await loadProcessingJobs();
            
            // Reset form
            setSelectedFile(null);
            setUploadProgress(0);
            
            alert('Audio processing started! Check the jobs section for progress.');
            
        } catch (error) {
            console.error('Failed to process audio:', error);
            alert('Failed to process audio: ' + error.message);
        } finally {
            setProcessing(false);
        }
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const getJobStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'var(--secondary)';
            case 'processing': return 'var(--accent)';
            case 'failed': return 'var(--danger)';
            default: return 'var(--gray-400)';
        }
    };

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2">Audio Processor</h1>
                <p className="text-secondary">Upload and process audio files using AI-powered source separation</p>
            </div>

            {/* Upload Section */}
            <div className="card mb-6">
                <div className="card-header">
                    <h2 className="card-title">Upload Audio File</h2>
                    <p className="card-subtitle">
                        Supported formats: {supportedFormats.join(', ')}
                    </p>
                </div>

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
                    
                    {selectedFile ? (
                        <div>
                            <h3 style={{marginBottom: 'var(--space-2)'}}>{selectedFile.name}</h3>
                            <p className="upload-text">
                                Size: {formatFileSize(selectedFile.size)} • 
                                Type: {selectedFile.type || 'Unknown'}
                            </p>
                        </div>
                    ) : (
                        <div>
                            <h3 style={{marginBottom: 'var(--space-2)'}}>Drop your audio file here</h3>
                            <p className="upload-text">or click to browse files</p>
                        </div>
                    )}

                    <input
                        id="fileInput"
                        type="file"
                        accept={supportedFormats.join(',')}
                        onChange={handleFileSelect}
                        style={{display: 'none'}}
                    />
                </div>

                {processing && (
                    <div className="mt-4">
                        <div className="flex justify-between items-center mb-2">
                            <span>Processing...</span>
                            <span>{uploadProgress}%</span>
                        </div>
                        <div className="progress-bar">
                            <div 
                                className="progress-fill" 
                                style={{width: `${uploadProgress}%`}}
                            ></div>
                        </div>
                    </div>
                )}

                <div className="flex gap-3 mt-6">
                    <button 
                        className="btn btn-primary"
                        onClick={handleProcessAudio}
                        disabled={!selectedFile || processing}
                    >
                        {processing ? (
                            <>
                                <span className="loading"></span>
                                Processing...
                            </>
                        ) : (
                            <>
                                <i className="fas fa-magic"></i>
                                Start AI Processing
                            </>
                        )}
                    </button>
                    
                    {selectedFile && (
                        <button 
                            className="btn btn-secondary"
                            onClick={() => setSelectedFile(null)}
                        >
                            <i className="fas fa-times"></i>
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {/* Processing Jobs */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Processing Jobs</h2>
                    <p className="card-subtitle">Track your audio processing tasks</p>
                </div>

                {processingJobs.length > 0 ? (
                    <div className="space-y-4">
                        {processingJobs.map((job, index) => (
                            <div key={index} className="game-item">
                                <div className="game-info">
                                    <h3>{job.file_path ? job.file_path.split('/').pop() : `Job ${index + 1}`}</h3>
                                    <div className="game-meta">
                                        <span 
                                            className="game-status"
                                            style={{backgroundColor: getJobStatusColor(job.status)}}
                                        >
                                            {job.status}
                                        </span>
                                        <span style={{margin: '0 var(--space-3)'}}>
                                            <i className="fas fa-clock"></i> 
                                            {job.started_at ? new Date(job.started_at).toLocaleString() : 'Unknown'}
                                        </span>
                                        {job.processing_time && (
                                            <span>
                                                <i className="fas fa-stopwatch"></i> 
                                                {job.processing_time.toFixed(2)}s
                                            </span>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="flex gap-2">
                                    {job.status === 'completed' && job.output_files && (
                                        <button className="btn btn-success btn-sm">
                                            <i className="fas fa-download"></i> 
                                            Download ({Object.keys(job.output_files).length} files)
                                        </button>
                                    )}
                                    
                                    {job.status === 'processing' && (
                                        <button className="btn btn-secondary btn-sm" disabled>
                                            <span className="loading"></span>
                                            Processing...
                                        </button>
                                    )}
                                    
                                    {job.status === 'failed' && (
                                        <button className="btn btn-danger btn-sm">
                                            <i className="fas fa-exclamation-triangle"></i>
                                            Error
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center" style={{padding: 'var(--space-8)'}}>
                        <i className="fas fa-waveform-lines" style={{fontSize: '3rem', color: 'var(--gray-400)', marginBottom: 'var(--space-4)'}}></i>
                        <h3 style={{marginBottom: 'var(--space-2)'}}>No Processing Jobs</h3>
                        <p className="text-secondary">Upload an audio file to start your first processing job</p>
                    </div>
                )}
            </div>

            {/* Features Info */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">AI Audio Processing Features</h2>
                    <p className="card-subtitle">What our AI can do with your audio files</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="text-center">
                        <div style={{color: 'var(--primary)', fontSize: '2.5rem', marginBottom: 'var(--space-3)'}}>
                            <i className="fas fa-microphone"></i>
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)'}}>Vocal Separation</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Extract clean vocal tracks from any song with high accuracy
                        </p>
                    </div>
                    
                    <div className="text-center">
                        <div style={{color: 'var(--secondary)', fontSize: '2.5rem', marginBottom: 'var(--space-3)'}}>
                            <i className="fas fa-drum"></i>
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)'}}>Instrument Isolation</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Separate drums, bass, piano, and other instruments individually
                        </p>
                    </div>
                    
                    <div className="text-center">
                        <div style={{color: 'var(--accent)', fontSize: '2.5rem', marginBottom: 'var(--space-3)'}}>
                            <i className="fas fa-magic"></i>
                        </div>
                        <h4 style={{fontWeight: '600', marginBottom: 'var(--space-2)'}}>AI Enhancement</h4>
                        <p style={{fontSize: '0.875rem', color: 'var(--text-secondary)'}}>
                            Improve audio quality and remove noise using machine learning
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
