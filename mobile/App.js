import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [results, setResults] = useState([]);
  const [selectedSources, setSelectedSources] = useState({
    vocals: true,
    drums: true,
    bass: true,
    piano: true,
    guitar: true,
    other: true,
  });

  useEffect(() => {
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please grant media library access to save files.');
    }
  };

  const selectAudioFile = async () => {
    try {
      // In a real app, you would use a file picker
      Alert.alert(
        'Select Audio File',
        'Choose an audio file to process',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Select File', onPress: () => {
            // Simulate file selection
            const mockFile = {
              name: 'sample_song.mp3',
              uri: 'file:///path/to/sample_song.mp3',
              size: 5242880, // 5MB
            };
            setSelectedFile(mockFile);
          }}
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to select file: ' + error.message);
    }
  };

  const processAudio = async () => {
    if (!selectedFile) {
      Alert.alert('No File Selected', 'Please select an audio file first.');
      return;
    }

    setIsProcessing(true);
    setProcessingProgress(0);

    try {
      // Simulate AI processing
      const progressInterval = setInterval(() => {
        setProcessingProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + 10;
        });
      }, 500);

      // Simulate processing time
      setTimeout(() => {
        clearInterval(progressInterval);
        const mockResults = [
          { name: 'vocals', size: 1024000, uri: 'file:///path/to/vocals.wav' },
          { name: 'drums', size: 2048000, uri: 'file:///path/to/drums.wav' },
          { name: 'bass', size: 1536000, uri: 'file:///path/to/bass.wav' },
          { name: 'piano', size: 1792000, uri: 'file:///path/to/piano.wav' },
          { name: 'guitar', size: 1280000, uri: 'file:///path/to/guitar.wav' },
          { name: 'other', size: 2560000, uri: 'file:///path/to/other.wav' },
        ].filter(result => selectedSources[result.name]);

        setResults(mockResults);
        setIsProcessing(false);
        setProcessingProgress(0);
      }, 5000);

    } catch (error) {
      Alert.alert('Processing Error', 'Failed to process audio: ' + error.message);
      setIsProcessing(false);
      setProcessingProgress(0);
    }
  };

  const downloadFile = async (file) => {
    try {
      if (Platform.OS === 'ios') {
        await Sharing.shareAsync(file.uri);
      } else {
        const asset = await MediaLibrary.createAssetAsync(file.uri);
        await MediaLibrary.createAlbumAsync('Song Splitter', asset, false);
        Alert.alert('Success', 'File saved to gallery');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save file: ' + error.message);
    }
  };

  const toggleSource = (source) => {
    setSelectedSources(prev => ({
      ...prev,
      [source]: !prev[source]
    }));
  };

  const resetApp = () => {
    setSelectedFile(null);
    setResults([]);
    setIsProcessing(false);
    setProcessingProgress(0);
  };

  const getSourceIcon = (sourceName) => {
    const icons = {
      vocals: 'mic',
      drums: 'musical-notes',
      bass: 'guitar',
      piano: 'piano',
      guitar: 'guitar',
      other: 'musical-note'
    };
    return icons[sourceName] || 'musical-note';
  };

  const getSourceColor = (sourceName) => {
    const colors = {
      vocals: '#FF6B6B',
      drums: '#4ECDC4',
      bass: '#45B7D1',
      piano: '#96CEB4',
      guitar: '#FFEAA7',
      other: '#DDA0DD'
    };
    return colors[sourceName] || '#95A5A6';
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Song Splitter</Text>
        <Text style={styles.headerSubtitle}>AI-Powered Audio Separation</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* File Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Audio File</Text>
          
          {!selectedFile ? (
            <TouchableOpacity style={styles.uploadButton} onPress={selectAudioFile}>
              <Ionicons name="cloud-upload" size={40} color="#FFD700" />
              <Text style={styles.uploadText}>Tap to select audio file</Text>
              <Text style={styles.uploadSubtext}>MP3, WAV, FLAC supported</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.fileInfo}>
              <Ionicons name="musical-notes" size={30} color="#FFD700" />
              <View style={styles.fileDetails}>
                <Text style={styles.fileName}>{selectedFile.name}</Text>
                <Text style={styles.fileSize}>{(selectedFile.size / 1024 / 1024).toFixed(1)} MB</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedFile(null)}>
                <Ionicons name="close-circle" size={24} color="#FF6B6B" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Source Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Sources to Extract</Text>
          <View style={styles.sourcesGrid}>
            {Object.entries(selectedSources).map(([source, selected]) => (
              <TouchableOpacity
                key={source}
                style={[
                  styles.sourceCard,
                  { backgroundColor: selected ? getSourceColor(source) : '#2C3E50' }
                ]}
                onPress={() => toggleSource(source)}
              >
                <Ionicons 
                  name={getSourceIcon(source)} 
                  size={24} 
                  color={selected ? '#2C3E50' : '#95A5A6'} 
                />
                <Text style={[
                  styles.sourceText,
                  { color: selected ? '#2C3E50' : '#95A5A6' }
                ]}>
                  {source.charAt(0).toUpperCase() + source.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Processing */}
        {isProcessing && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Processing Audio</Text>
            <View style={styles.processingContainer}>
              <Ionicons name="cog" size={40} color="#FFD700" />
              <Text style={styles.processingText}>AI is separating your audio...</Text>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${processingProgress}%` }]} />
              </View>
              <Text style={styles.progressText}>{processingProgress}%</Text>
            </View>
          </View>
        )}

        {/* Results */}
        {results.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Separated Tracks</Text>
            {results.map((result, index) => (
              <View key={index} style={styles.resultCard}>
                <View style={styles.resultInfo}>
                  <Ionicons 
                    name={getSourceIcon(result.name)} 
                    size={24} 
                    color={getSourceColor(result.name)} 
                  />
                  <View style={styles.resultDetails}>
                    <Text style={styles.resultName}>
                      {result.name.charAt(0).toUpperCase() + result.name.slice(1)}
                    </Text>
                    <Text style={styles.resultSize}>
                      {(result.size / 1024 / 1024).toFixed(1)} MB
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.downloadButton, { backgroundColor: getSourceColor(result.name) }]}
                  onPress={() => downloadFile(result)}
                >
                  <Ionicons name="download" size={20} color="white" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionSection}>
          {!isProcessing && (
            <TouchableOpacity
              style={[
                styles.processButton,
                { opacity: selectedFile ? 1 : 0.5 }
              ]}
              onPress={processAudio}
              disabled={!selectedFile}
            >
              <Ionicons name="sparkles" size={24} color="white" />
              <Text style={styles.processButtonText}>Start AI Separation</Text>
            </TouchableOpacity>
          )}

          {results.length > 0 && (
            <TouchableOpacity style={styles.resetButton} onPress={resetApp}>
              <Ionicons name="refresh" size={20} color="#667eea" />
              <Text style={styles.resetButtonText}>Process Another File</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A1A',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
  },
  uploadButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 40,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 215, 0, 0.3)',
    borderStyle: 'dashed',
  },
  uploadText: {
    fontSize: 18,
    color: 'white',
    marginTop: 10,
    fontWeight: '600',
  },
  uploadSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 5,
  },
  fileInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  fileDetails: {
    flex: 1,
    marginLeft: 15,
  },
  fileName: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
  fileSize: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
  },
  sourcesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sourceCard: {
    width: (width - 60) / 2,
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    marginBottom: 15,
  },
  sourceText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 10,
  },
  processingContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 30,
    alignItems: 'center',
  },
  processingText: {
    fontSize: 16,
    color: 'white',
    marginTop: 15,
    marginBottom: 20,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFD700',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  resultInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultDetails: {
    marginLeft: 15,
  },
  resultName: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
  resultSize: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
  },
  downloadButton: {
    padding: 12,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionSection: {
    alignItems: 'center',
    marginTop: 20,
  },
  processButton: {
    backgroundColor: '#FFD700',
    borderRadius: 30,
    paddingHorizontal: 40,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  processButtonText: {
    color: '#2C3E50',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  resetButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    paddingHorizontal: 30,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#667eea',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
