// JoinRoom.js
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const JoinRoom = ({ navigation }) => {
  const [roomId, setRoomId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [serverUrl, setServerUrl] = useState('ws://localhost:3000');

  const checkPermissions = async () => {
    try {
      // Check camera permission
      const cameraPermission = await check(
        Platform.OS === 'ios'
          ? PERMISSIONS.IOS.CAMERA
          : PERMISSIONS.ANDROID.CAMERA,
      );

      // Check microphone permission
      const micPermission = await check(
        Platform.OS === 'ios'
          ? PERMISSIONS.IOS.MICROPHONE
          : PERMISSIONS.ANDROID.RECORD_AUDIO,
      );

      const permissionsToRequest = [];

      if (cameraPermission !== RESULTS.GRANTED) {
        permissionsToRequest.push(
          Platform.OS === 'ios'
            ? PERMISSIONS.IOS.CAMERA
            : PERMISSIONS.ANDROID.CAMERA,
        );
      }

      if (micPermission !== RESULTS.GRANTED) {
        permissionsToRequest.push(
          Platform.OS === 'ios'
            ? PERMISSIONS.IOS.MICROPHONE
            : PERMISSIONS.ANDROID.RECORD_AUDIO,
        );
      }

      // Request permissions if needed
      if (permissionsToRequest.length > 0) {
        const results = await Promise.all(
          permissionsToRequest.map(permission => request(permission)),
        );

        const allGranted = results.every(result => result === RESULTS.GRANTED);

        if (!allGranted) {
          Alert.alert(
            'Permissions Required',
            'Camera and microphone permissions are required for video conferencing.',
            [{ text: 'OK' }],
          );
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Permission check error:', error);
      return false;
    }
  };

  const generateRandomRoomId = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setRoomId(result);
  };

  const joinRoom = async () => {
    if (!roomId.trim()) {
      Alert.alert('Error', 'Please enter a room ID');
      return;
    }

    if (!displayName.trim()) {
      Alert.alert('Error', 'Please enter your display name');
      return;
    }

    // Check permissions before joining
    const hasPermissions = await checkPermissions();
    if (!hasPermissions) {
      return;
    }

    navigation.navigate('Conference', {
      roomId: roomId.trim().toUpperCase(),
      displayName: displayName.trim(),
      serverUrl: serverUrl.trim(),
    });
  };

  const createNewRoom = async () => {
    if (!displayName.trim()) {
      Alert.alert('Error', 'Please enter your display name');
      return;
    }

    // Check permissions before creating room
    const hasPermissions = await checkPermissions();
    if (!hasPermissions) {
      return;
    }

    // Generate a new room ID
    const newRoomId = generateRandomRoomId();

    navigation.navigate('Conference', {
      roomId: newRoomId,
      displayName: displayName.trim(),
      serverUrl: serverUrl.trim(),
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <MaterialIcons name="video-call" size={64} color="#007AFF" />
          <Text style={styles.title}>Join Conference</Text>
          <Text style={styles.subtitle}>
            Connect with others via video call
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Display Name</Text>
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Enter your name"
              placeholderTextColor="#999"
              maxLength={50}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Room ID</Text>
            <View style={styles.roomInputContainer}>
              <TextInput
                style={[styles.input, styles.roomInput]}
                value={roomId}
                onChangeText={setRoomId}
                placeholder="Enter room ID"
                placeholderTextColor="#999"
                maxLength={20}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={styles.generateButton}
                onPress={generateRandomRoomId}
              >
                <MaterialIcons name="refresh" size={20} color="#007AFF" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Server URL (Optional)</Text>
            <TextInput
              style={styles.input}
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="ws://your-server.com:3000"
              placeholderTextColor="#999"
              keyboardType="url"
              autoCapitalize="none"
            />
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.joinButton]}
            onPress={joinRoom}
          >
            <MaterialIcons name="meeting-room" size={20} color="#fff" />
            <Text style={styles.buttonText}>Join Room</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.createButton]}
            onPress={createNewRoom}
          >
            <MaterialIcons name="add" size={20} color="#fff" />
            <Text style={styles.buttonText}>Create New Room</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Make sure you have a stable internet connection
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  form: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  roomInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roomInput: {
    flex: 1,
    marginRight: 8,
  },
  generateButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#007AFF',
    borderRadius: 8,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 12,
  },
  joinButton: {
    backgroundColor: '#007AFF',
  },
  createButton: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});

export default JoinRoom;
