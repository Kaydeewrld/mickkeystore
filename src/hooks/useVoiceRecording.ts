import { useState, useRef, useCallback } from "react";

interface UseVoiceRecordingReturn {
  isRecording: boolean;
  audioBlob: Blob | null;
  audioUrl: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  cancelRecording: () => void;
  discardRecording: () => void;
  duration: number;
}

export function useVoiceRecording(): UseVoiceRecordingReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  const startRecording = useCallback(async () => {
    console.log("🎤 startRecording hook called");
    try {
      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          "Your browser does not support audio recording. Please use a modern browser like Chrome, Firefox, or Edge."
        );
      }
      console.log("✅ getUserMedia is available");

      // Check if we're on HTTPS or localhost (required for getUserMedia)
      if (
        window.location.protocol !== "https:" &&
        window.location.hostname !== "localhost" &&
        window.location.hostname !== "127.0.0.1"
      ) {
        throw new Error(
          "Audio recording requires a secure connection (HTTPS). Please use HTTPS or localhost."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Determine best mime type
      let mimeType = "audio/webm";
      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        mimeType = "audio/webm;codecs=opus";
      } else if (MediaRecorder.isTypeSupported("audio/webm")) {
        mimeType = "audio/webm";
      } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
        mimeType = "audio/mp4";
      } else if (MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")) {
        mimeType = "audio/ogg;codecs=opus";
      } else if (MediaRecorder.isTypeSupported("audio/ogg")) {
        mimeType = "audio/ogg";
      }

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType,
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        console.log("🛑 MediaRecorder onstop event fired");
        console.log("Audio chunks count:", audioChunksRef.current.length);
        
        // Clean up stream first
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }

        // Clear duration interval
        if (durationIntervalRef.current) {
          clearInterval(durationIntervalRef.current);
          durationIntervalRef.current = null;
        }

        if (audioChunksRef.current.length === 0) {
          console.warn("⚠️ No audio chunks recorded");
          setIsRecording(false);
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, {
          type: mediaRecorder.mimeType || "audio/webm",
        });
        
        console.log("✅ Audio blob created:", { 
          size: audioBlob.size, 
          type: audioBlob.type 
        });
        
        // Verify blob has data
        if (audioBlob.size === 0) {
          console.warn("⚠️ Audio blob is empty");
          setIsRecording(false);
          return;
        }

        // Set blob and URL first, then set isRecording to false
        // This ensures the UI condition (audioBlob && !isRecording) is met
        const url = URL.createObjectURL(audioBlob);
        setAudioBlob(audioBlob);
        setAudioUrl(url);
        setIsRecording(false); // Set to false AFTER blob is set
        console.log("✅ Audio blob, URL, and recording state updated. Blob URL:", url);
      };

      mediaRecorder.onerror = (event) => {
        console.error("MediaRecorder error:", event);
        throw new Error("An error occurred while recording audio.");
      };

      // Start with timeslice to ensure data is captured
      mediaRecorder.start(100); // Capture data every 100ms
      console.log("✅ MediaRecorder started");
      setIsRecording(true);
      setDuration(0);
      startTimeRef.current = Date.now();

      // Update duration every second
      durationIntervalRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 1000);
      console.log("✅ Recording state set to true, duration interval started");
    } catch (error) {
      console.error("Error starting recording:", error);
      
      // Provide more specific error messages
      if (error instanceof Error) {
        // If it's already a user-friendly error, throw it as is
        if (
          error.message.includes("browser does not support") ||
          error.message.includes("secure connection")
        ) {
          throw error;
        }

        // Handle specific permission errors
        if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
          throw new Error(
            "Microphone permission denied. Please allow microphone access in your browser settings and try again."
          );
        }
        
        if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
          throw new Error(
            "No microphone found. Please connect a microphone and try again."
          );
        }
        
        if (error.name === "NotReadableError" || error.name === "TrackStartError") {
          throw new Error(
            "Microphone is already in use by another application. Please close other applications using the microphone and try again."
          );
        }
        
        if (error.name === "OverconstrainedError" || error.name === "ConstraintNotSatisfiedError") {
          throw new Error(
            "Your microphone does not meet the required specifications. Please try a different microphone."
          );
        }
      }
      
      // Generic fallback
      throw new Error(
        "Failed to start recording. Please check microphone permissions and try again."
      );
    }
  }, []);

  const stopRecording = useCallback(() => {
    console.log("⏹️ stopRecording hook called", { 
      hasMediaRecorder: !!mediaRecorderRef.current, 
      isRecording 
    });
    if (mediaRecorderRef.current && isRecording) {
      console.log("✅ Stopping MediaRecorder...");
      // Just stop the recorder - onstop will handle state updates
      mediaRecorderRef.current.stop();
      console.log("✅ MediaRecorder.stop() called - waiting for onstop event");
    } else {
      console.warn("⚠️ Cannot stop: mediaRecorder or isRecording is false");
    }
  }, [isRecording]);

  const cancelRecording = useCallback(() => {
    // Stop recording if in progress
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    
    // Clear all state
    audioChunksRef.current = [];
    setAudioBlob(null);
    setDuration(0);

    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
  }, [isRecording, audioUrl]);

  // Add function to discard recorded audio (when not recording)
  const discardRecording = useCallback(() => {
    if (!isRecording && audioBlob) {
      audioChunksRef.current = [];
      setAudioBlob(null);
      setDuration(0);

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }
    }
  }, [isRecording, audioBlob, audioUrl]);

  return {
    isRecording,
    audioBlob,
    audioUrl,
    startRecording,
    stopRecording,
    cancelRecording,
    discardRecording,
    duration,
  };
}

