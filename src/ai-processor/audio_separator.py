"""
AI-powered audio source separation module
Handles audio processing and source separation using various AI models
"""

import os
import numpy as np
import librosa
import soundfile as sf
from typing import Dict, List, Optional, Tuple
import logging
from pathlib import Path
import tensorflow as tf
from spleeter.separator import Separator
import tempfile
import uuid

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class AudioSeparator:
    """
    AI-powered audio source separation class
    Supports multiple separation models including Spleeter
    """
    
    def __init__(self, model_type: str = 'spleeter:2stems-16kHz'):
        """
        Initialize the audio separator
        
        Args:
            model_type: Type of separation model to use
                       Options: 'spleeter:2stems-16kHz', 'spleeter:4stems-16kHz', 'spleeter:5stems-16kHz'
        """
        self.model_type = model_type
        self.separator = None
        self.is_initialized = False
        self.supported_formats = ['.mp3', '.wav', '.flac', '.m4a', '.aac']
        
    async def initialize(self) -> bool:
        """
        Initialize the AI models for audio separation
        
        Returns:
            bool: True if initialization successful, False otherwise
        """
        try:
            logger.info(f"Initializing AI models with {self.model_type}...")
            
            # Initialize Spleeter separator
            self.separator = Separator(self.model_type)
            
            self.is_initialized = True
            logger.info("AI models initialized successfully")
            return True
            
        except Exception as e:
            logger.error(f"Failed to initialize AI models: {str(e)}")
            return False
    
    def validate_audio_file(self, file_path: str) -> bool:
        """
        Validate if the audio file is supported
        
        Args:
            file_path: Path to the audio file
            
        Returns:
            bool: True if file is valid, False otherwise
        """
        if not os.path.exists(file_path):
            logger.error(f"File not found: {file_path}")
            return False
            
        file_ext = Path(file_path).suffix.lower()
        if file_ext not in self.supported_formats:
            logger.error(f"Unsupported file format: {file_ext}")
            return False
            
        try:
            # Try to load audio metadata
            info = sf.info(file_path)
            logger.info(f"Audio file info - Duration: {info.duration:.2f}s, Sample rate: {info.samplerate}Hz, Channels: {info.channels}")
            return True
        except Exception as e:
            logger.error(f"Invalid audio file: {str(e)}")
            return False
    
    def load_audio(self, file_path: str, sr: int = 22050) -> Tuple[np.ndarray, int]:
        """
        Load audio file
        
        Args:
            file_path: Path to the audio file
            sr: Target sample rate
            
        Returns:
            Tuple of (audio_data, sample_rate)
        """
        try:
            audio, sample_rate = librosa.load(file_path, sr=sr, mono=False)
            
            # Ensure stereo format for Spleeter
            if audio.ndim == 1:
                audio = np.stack([audio, audio])
            elif audio.shape[0] > 2:
                # Take first two channels if more than stereo
                audio = audio[:2]
                
            return audio.T, sample_rate  # Transpose for Spleeter format (time, channels)
            
        except Exception as e:
            logger.error(f"Failed to load audio: {str(e)}")
            raise
    
    async def separate_audio(self, file_path: str, output_dir: str, 
                           quality: str = 'high') -> Dict[str, str]:
        """
        Separate audio into different sources
        
        Args:
            file_path: Path to input audio file
            output_dir: Directory to save separated tracks
            quality: Quality setting ('low', 'medium', 'high')
            
        Returns:
            Dictionary mapping source names to output file paths
        """
        if not self.is_initialized:
            raise RuntimeError("AudioSeparator not initialized. Call initialize() first.")
            
        if not self.validate_audio_file(file_path):
            raise ValueError(f"Invalid audio file: {file_path}")
        
        try:
            logger.info(f"Starting audio separation for: {file_path}")
            
            # Create output directory
            os.makedirs(output_dir, exist_ok=True)
            
            # Load audio
            audio, sr = self.load_audio(file_path)
            
            # Perform separation
            logger.info("Performing AI source separation...")
            separated_sources = self.separator.separate(audio)
            
            # Save separated tracks
            output_files = {}
            base_name = Path(file_path).stem
            
            for source_name, source_audio in separated_sources.items():
                output_filename = f"{base_name}_{source_name}.wav"
                output_path = os.path.join(output_dir, output_filename)
                
                # Save audio file
                sf.write(output_path, source_audio, sr)
                output_files[source_name] = output_path
                
                logger.info(f"Saved {source_name} track: {output_path}")
            
            logger.info("Audio separation completed successfully")
            return output_files
            
        except Exception as e:
            logger.error(f"Audio separation failed: {str(e)}")
            raise
    
    async def separate_with_custom_model(self, file_path: str, output_dir: str,
                                       model_path: str) -> Dict[str, str]:
        """
        Separate audio using a custom trained model
        
        Args:
            file_path: Path to input audio file
            output_dir: Directory to save separated tracks
            model_path: Path to custom model
            
        Returns:
            Dictionary mapping source names to output file paths
        """
        # Placeholder for custom model implementation
        logger.warning("Custom model separation not yet implemented")
        return await self.separate_audio(file_path, output_dir)
    
    def get_audio_info(self, file_path: str) -> Dict[str, any]:
        """
        Get detailed information about an audio file
        
        Args:
            file_path: Path to the audio file
            
        Returns:
            Dictionary with audio file information
        """
        try:
            info = sf.info(file_path)
            audio, sr = librosa.load(file_path, sr=None)
            
            return {
                'duration': info.duration,
                'sample_rate': info.samplerate,
                'channels': info.channels,
                'frames': info.frames,
                'format': info.format,
                'subtype': info.subtype,
                'file_size': os.path.getsize(file_path),
                'rms_energy': float(np.sqrt(np.mean(audio**2))),
                'max_amplitude': float(np.max(np.abs(audio)))
            }
        except Exception as e:
            logger.error(f"Failed to get audio info: {str(e)}")
            return {}
    
    async def batch_separate(self, file_paths: List[str], output_dir: str) -> Dict[str, Dict[str, str]]:
        """
        Separate multiple audio files in batch
        
        Args:
            file_paths: List of audio file paths
            output_dir: Directory to save all separated tracks
            
        Returns:
            Dictionary mapping input files to their separated tracks
        """
        results = {}
        
        for file_path in file_paths:
            try:
                logger.info(f"Processing file {len(results) + 1}/{len(file_paths)}: {file_path}")
                
                # Create subdirectory for this file
                file_output_dir = os.path.join(output_dir, Path(file_path).stem)
                
                separated_tracks = await self.separate_audio(file_path, file_output_dir)
                results[file_path] = separated_tracks
                
            except Exception as e:
                logger.error(f"Failed to process {file_path}: {str(e)}")
                results[file_path] = {'error': str(e)}
        
        return results
    
    def cleanup(self):
        """Clean up resources"""
        if self.separator:
            # Spleeter doesn't need explicit cleanup
            pass
        self.is_initialized = False
        logger.info("AudioSeparator cleaned up")

# Utility functions
def get_supported_formats() -> List[str]:
    """Get list of supported audio formats"""
    return ['.mp3', '.wav', '.flac', '.m4a', '.aac']

def estimate_processing_time(file_path: str) -> float:
    """
    Estimate processing time for an audio file
    
    Args:
        file_path: Path to the audio file
        
    Returns:
        Estimated processing time in seconds
    """
    try:
        info = sf.info(file_path)
        # Rough estimate: 1 second of audio takes ~2-3 seconds to process
        return info.duration * 2.5
    except:
        return 60.0  # Default estimate

async def create_separator(model_type: str = 'spleeter:2stems-16kHz') -> AudioSeparator:
    """
    Factory function to create and initialize an AudioSeparator
    
    Args:
        model_type: Type of separation model to use
        
    Returns:
        Initialized AudioSeparator instance
    """
    separator = AudioSeparator(model_type)
    await separator.initialize()
    return separator
