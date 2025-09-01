import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { RTCView } from 'react-native-webrtc';
import WebRTCService from './WebRTCService';
import {MaterialIcons} from '@react-native-vector-icons/material-icons';

const { width, height } = Dimensions.get('window');

const Conference = ({ route, navigation }) => {
  const { roomId, serverUrl = 'ws://localhost:3000' } = route.params || {};
  
  // State management
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isConnecting, setIsConnecting] = useState(true);
  const [participantCount, setParticipantCount] = useState(1);
  
  // Refs
  const webRTCService = useRef(WebRTCService);

  useEffect(() => {
    initializeConference();
    
    return () => {
      webRTCService.current.cleanup();
    };
  }, []);

  const initializeConference = async () => {
    try {
      // Initialize socket connection
      await webRTCService.current.initializeSocket(serverUrl);
      
      // Get user media
      const stream = await webRTCService.current.getUserMedia({
        video: true,
        audio: true,
      });
      setLocalStream(stream);
      
      // Set up event callbacks
      webRTCService.current.onRemoteStreamAdded = (userId, stream) => {
        setRemoteStreams(prev => new Map(prev.set(userId, stream)));
        setParticipantCount(prev => prev + 1);
      };
      
      webRTCService.current.onRemoteStreamRemoved = (userId) => {
        setRemoteStreams(prev => {
          const newMap = new Map(prev);
          newMap.delete(userId);
          return newMap;
        });
        setParticipantCount(prev => Math.max(1, prev - 1));
      };
      
      // Join room
      if (roomId) {
        webRTCService.current.joinRoom(roomId);
      }
      
      setIsConnecting(false);
    } catch (error) {
      console.error('Failed to initialize conference:', error);
      Alert.alert('Error', 'Failed to start conference. Please check your camera and microphone permissions.');
      navigation.goBack();
    }
  };

  const toggleVideo = () => {
    const enabled = webRTCService.current.toggleCamera();
    setIsVideoEnabled(enabled);
  };

  const toggleAudio = () => {
    const enabled = webRTCService.current.toggleMicrophone();
    setIsAudioEnabled(enabled);
  };

  const switchCamera = () => {
    webRTCService.current.switchCamera();
  };

  const endCall = () => {
    Alert.alert(
      'End Conference',
      'Are you sure you want to leave the conference?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => {
            webRTCService.current.leaveRoom();
            navigation.goBack();
          },
        },
      ]
    );
  };

  const renderRemoteVideos = () => {
    const streams = Array.from(remoteStreams.entries());
    
    if (streams.length === 0) {
      return (
        <View style={styles.waitingContainer}>
          <Text style={styles.waitingText}>Waiting for participants to join...</Text>
        </View>
      );
    }

    // Grid layout for multiple participants
    const gridSize = Math.ceil(Math.sqrt(streams.length));
    const videoWidth = width / gridSize;
    const videoHeight = (height - 200) / gridSize; // Reserve space for controls

    return (
      <View style={styles.remoteVideosContainer}>
        {streams.map(([userId, stream], index) => (
          <RTCView
            key={userId}
            streamURL={stream.toURL()}
            style={[
              styles.remoteVideo,
              {
                width: videoWidth,
                height: videoHeight,
              }
            ]}
            objectFit="cover"
          />
        ))}
      </View>
    );
  };

  if (isConnecting) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Connecting to conference...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.roomTitle}>Room: {roomId}</Text>
        <Text style={styles.participantCount}>{participantCount} participants</Text>
      </View>

      {/* Remote videos */}
      <View style={styles.videoContainer}>
        {renderRemoteVideos()}
      </View>

      {/* Local video (picture-in-picture) */}
      <View style={styles.localVideoContainer}>
        {localStream && (
          <RTCView
            streamURL={localStream.toURL()}
            style={styles.localVideo}
            objectFit="cover"
            mirror={true}
          />
        )}
        {!isVideoEnabled && (
          <View style={styles.videoOffOverlay}>
            <MaterialIcons name="videocam-off" size={30} color="#fff" />
          </View>
        )}
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[styles.controlButton, !isAudioEnabled && styles.controlButtonOff]}
          onPress={toggleAudio}
        >
          <MaterialIcons 
            name={isAudioEnabled ? 'mic' : 'mic-off'} 
            size={24} 
            color="#fff" 
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, !isVideoEnabled && styles.controlButtonOff]}
          onPress={toggleVideo}
        >
          <MaterialIcons 
            name={isVideoEnabled ? 'videocam' : 'videocam-off'} 
            size={24} 
            color="#fff" 
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlButton}
          onPress={switchCamera}
        >
          <MaterialIcons name="flip-camera-ios" size={24} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, styles.endCallButton]}
          onPress={endCall}
        >
          <MaterialIcons name="call-end" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
  },
  header: {
    padding: 16,
    alignItems: 'center',
  },
  roomTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  participantCount: {
    color: '#ccc',
    fontSize: 14,
    marginTop: 4,
  },
  videoContainer: {
    flex: 1,
  },
  waitingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waitingText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
  },
  remoteVideosContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  remoteVideo: {
    backgroundColor: '#333',
  },
  localVideoContainer: {
    position: 'absolute',
    top: 100,
    right: 16,
    width: 120,
    height: 160,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  localVideo: {
    width: '100%',
    height: '100%',
  },
  videoOffOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#2a2a2a',
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  controlButtonOff: {
    backgroundColor: '#FF3B30',
  },
  endCallButton: {
    backgroundColor: '#FF3B30',
  },
});

export default Conference;