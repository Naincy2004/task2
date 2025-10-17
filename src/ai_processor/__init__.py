"""
AI Processor Module
Handles audio processing and source separation
"""

from .audio_separator import AudioSeparator, create_separator, get_supported_formats

__all__ = ['AudioSeparator', 'create_separator', 'get_supported_formats']
