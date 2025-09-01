import {
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  RTCView,
  MediaStream,
  MediaStreamTrack,
  mediaDevices,
} from 'react-native-webrtc';
import io from 'socket.io-client';

class WebRTCService {
  constructor() {
    this.localStream = null;
    this.remoteStreams = new Map();
    this.peerConnections = new Map();
    this.socket = null;
    this.roomId = null;
    this.userId = null;
    
    this.configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    };
  }

  initializeSocket(serverUrl) {
    this.socket = io(serverUrl);
    
    this.socket.on('user-joined', this.handleUserJoined.bind(this));
    this.socket.on('user-left', this.handleUserLeft.bind(this));
    this.socket.on('offer', this.handleOffer.bind(this));
    this.socket.on('answer', this.handleAnswer.bind(this));
    this.socket.on('ice-candidate', this.handleIceCandidate.bind(this));
    
    return new Promise((resolve) => {
      this.socket.on('connect', () => {
        this.userId = this.socket.id;
        resolve(this.userId);
      });
    });
  }

  // Get user media (camera and microphone)
  async getUserMedia(constraints = { video: true, audio: true }) {
    try {
      const stream = await mediaDevices.getUserMedia(constraints);
      this.localStream = stream;
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  }

  // Join a room
  joinRoom(roomId) {
    this.roomId = roomId;
    this.socket.emit('join-room', { roomId, userId: this.userId });
  }

  // Leave room
  leaveRoom() {
    if (this.socket && this.roomId) {
      this.socket.emit('leave-room', { roomId: this.roomId, userId: this.userId });
    }
    this.cleanup();
  }

  // Handle new user joining
  async handleUserJoined({ userId }) {
    if (userId === this.userId) return;
    
    console.log('User joined:', userId);
    await this.createPeerConnection(userId);
    await this.createOffer(userId);
  }

  // Handle user leaving
  handleUserLeft({ userId }) {
    console.log('User left:', userId);
    this.closePeerConnection(userId);
  }

  // Create peer connection
  async createPeerConnection(userId) {
    const peerConnection = new RTCPeerConnection(this.configuration);
    
    // Add local stream tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream);
      });
    }

    // Handle remote stream
    peerConnection.onaddstream = (event) => {
      console.log('Remote stream added:', userId);
      this.remoteStreams.set(userId, event.stream);
      this.onRemoteStreamAdded?.(userId, event.stream);
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.socket.emit('ice-candidate', {
          roomId: this.roomId,
          candidate: event.candidate,
          targetUserId: userId,
        });
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      console.log(`Connection state with ${userId}:`, peerConnection.connectionState);
    };

    this.peerConnections.set(userId, peerConnection);
    return peerConnection;
  }

  // Create offer
  async createOffer(userId) {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) return;

    try {
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);
      
      this.socket.emit('offer', {
        roomId: this.roomId,
        offer,
        targetUserId: userId,
      });
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  }

  // Handle incoming offer
  async handleOffer({ offer, fromUserId }) {
    if (!this.peerConnections.has(fromUserId)) {
      await this.createPeerConnection(fromUserId);
    }

    const peerConnection = this.peerConnections.get(fromUserId);
    
    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      
      this.socket.emit('answer', {
        roomId: this.roomId,
        answer,
        targetUserId: fromUserId,
      });
    } catch (error) {
      console.error('Error handling offer:', error);
    }
  }

  // Handle incoming answer
  async handleAnswer({ answer, fromUserId }) {
    const peerConnection = this.peerConnections.get(fromUserId);
    if (!peerConnection) return;

    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (error) {
      console.error('Error handling answer:', error);
    }
  }

  // Handle ICE candidate
  async handleIceCandidate({ candidate, fromUserId }) {
    const peerConnection = this.peerConnections.get(fromUserId);
    if (!peerConnection) return;

    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('Error adding ICE candidate:', error);
    }
  }

  // Toggle camera
  toggleCamera() {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        return videoTrack.enabled;
      }
    }
    return false;
  }

  // Toggle microphone
  toggleMicrophone() {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        return audioTrack.enabled;
      }
    }
    return false;
  }

  // Switch camera (front/back)
  async switchCamera() {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        await videoTrack._switchCamera();
      }
    }
  }

  // Close peer connection
  closePeerConnection(userId) {
    const peerConnection = this.peerConnections.get(userId);
    if (peerConnection) {
      peerConnection.close();
      this.peerConnections.delete(userId);
    }
    
    this.remoteStreams.delete(userId);
    this.onRemoteStreamRemoved?.(userId);
  }

  // Cleanup all connections
  cleanup() {
    // Close all peer connections
    this.peerConnections.forEach((pc, userId) => {
      pc.close();
    });
    this.peerConnections.clear();
    this.remoteStreams.clear();

    // Stop local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    // Disconnect socket
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Event callbacks (to be set by the component)
  onRemoteStreamAdded = null;
  onRemoteStreamRemoved = null;
}

export default new WebRTCService();