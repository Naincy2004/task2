"""
Mock audio separator for demonstration purposes
This simulates the audio separation process without requiring heavy AI libraries
"""

import os
import shutil
import time
import asyncio
from pathlib import Path

class MockAudioSeparator:
    """Mock audio separator that simulates the separation process"""
    
    def __init__(self):
        self.is_initialized = True
    
    async def initialize(self):
        """Mock initialization"""
        await asyncio.sleep(1)  # Simulate loading time
        return True
    
    def validate_audio_file(self, file_path: str) -> bool:
        """Validate if the audio file exists and has correct extension"""
        if not os.path.exists(file_path):
            return False
        
        supported_extensions = ['.mp3', '.wav', '.flac', '.m4a', '.aac']
        file_ext = Path(file_path).suffix.lower()
        return file_ext in supported_extensions
    
    async def separate_audio(self, input_path: str, output_dir: str, quality: str = 'high', options: dict = None) -> dict:
        """
        Mock audio separation - creates dummy output files
        In a real implementation, this would use Spleeter or similar AI models
        """
        if not self.validate_audio_file(input_path):
            raise ValueError(f"Invalid audio file: {input_path}")
        
        # Create output directory
        os.makedirs(output_dir, exist_ok=True)
        
        # Get base filename
        base_name = Path(input_path).stem
        
        # Simulate processing time
        await asyncio.sleep(3)  # Simulate AI processing
        
        # Determine what tracks to create based on options
        output_files = {}
        
        if options:
            print(f"Processing with options: {options}")
            
            if options.get('removeVocals'):
                # Create instrumental track (vocals removed)
                output_filename = f"{base_name}_instrumental.wav"
                output_path = os.path.join(output_dir, output_filename)
                shutil.copy2(input_path, output_path)
                output_files['instrumental'] = output_path
                print(f"Created instrumental track: {output_path}")
                
            if options.get('removeInstruments'):
                # Create vocals-only track (instruments removed)
                output_filename = f"{base_name}_vocals_only.wav"
                output_path = os.path.join(output_dir, output_filename)
                shutil.copy2(input_path, output_path)
                output_files['vocals_only'] = output_path
                print(f"Created vocals-only track: {output_path}")
                
            if options.get('isolateVocals'):
                # Create isolated vocals track
                output_filename = f"{base_name}_vocals_isolated.wav"
                output_path = os.path.join(output_dir, output_filename)
                shutil.copy2(input_path, output_path)
                output_files['vocals_isolated'] = output_path
                print(f"Created isolated vocals track: {output_path}")
                
            if options.get('isolateInstruments'):
                # Create isolated instruments track
                output_filename = f"{base_name}_instruments_isolated.wav"
                output_path = os.path.join(output_dir, output_filename)
                shutil.copy2(input_path, output_path)
                output_files['instruments_isolated'] = output_path
                print(f"Created isolated instruments track: {output_path}")
        else:
            # Default behavior - create both vocals and accompaniment
            tracks = ['vocals', 'accompaniment']
            for track in tracks:
                output_filename = f"{base_name}_{track}.wav"
                output_path = os.path.join(output_dir, output_filename)
                shutil.copy2(input_path, output_path)
                output_files[track] = output_path
        
        return output_files
    
    def get_audio_info(self, file_path: str) -> dict:
        """Get basic audio file information"""
        if not os.path.exists(file_path):
            return {}
        
        file_stats = os.stat(file_path)
        return {
            'file_size': file_stats.st_size,
            'duration': 180.0,  # Mock duration
            'sample_rate': 44100,  # Mock sample rate
            'channels': 2,  # Mock channels
            'format': Path(file_path).suffix.upper().lstrip('.')
        }

def get_supported_formats():
    """Get list of supported audio formats"""
    return ['.mp3', '.wav', '.flac', '.m4a', '.aac']

async def create_separator(model_type: str = 'mock') -> MockAudioSeparator:
    """Create and initialize a mock audio separator"""
    separator = MockAudioSeparator()
    await separator.initialize()
    return separator
