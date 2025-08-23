'use client';

import { useState, useRef, useEffect } from 'react';

interface AudioPlayerProps {
  bookKey: string;
  bookId: string;
  onAudioStateChange?: (state: {
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    progress: number;
    isLoading: boolean;
    isDurationLoaded: boolean;
    seek: (time: number) => void;
  }) => void;
}

const AudioPlayer = ({ bookKey, bookId, onAudioStateChange }: AudioPlayerProps) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasTrackedPlay = useRef<boolean>(false);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isDurationLoaded, setIsDurationLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize audio element and set up event listeners
  useEffect(() => {
    let isActive = true;
    const audio = new Audio();
    audioRef.current = audio;
    
    // Basic audio settings
    audio.preload = 'metadata';
    
    const updateTime = () => {
      const current = audio.currentTime;
      const total = audio.duration;
      
      if (!isNaN(current) && !isNaN(total) && total > 0) {
        setCurrentTime(current);
        setProgress((current / total) * 100);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(audio.duration);
      setProgress(100);
    };

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
        setIsDurationLoaded(true);
        setIsLoading(false);
      }
    };

    const handleError = (e: Event) => {
      console.error('Audio error:', e);
      const target = e.target as HTMLAudioElement;
      console.error('Audio error details:', {
        error: target.error,
        networkState: target.networkState,
        readyState: target.readyState,
        src: target.src
      });
      
      let errorMessage = 'Error loading audio. Please try again later.';
      
      if (target.error) {
        switch (target.error.code) {
          case MediaError.MEDIA_ERR_ABORTED:
            errorMessage = 'Audio loading was aborted. Please try again.';
            break;
          case MediaError.MEDIA_ERR_NETWORK:
            errorMessage = 'Network error while loading audio. Please check your connection.';
            break;
          case MediaError.MEDIA_ERR_DECODE:
            errorMessage = 'Audio format not supported. Please try a different audio file.';
            break;
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            errorMessage = 'Audio source not supported. Please try again.';
            break;
          default:
            errorMessage = 'Audio loading failed. Please try again.';
        }
      }
      
      setError(errorMessage);
      setIsLoading(false);
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('error', handleError);

    async function initializeAudio() {
      try {
        setIsLoading(true);
        setIsDurationLoaded(false);
        setError(null);
        
        const response = await fetch(`/api/get-signed-url?key=${encodeURIComponent(bookKey)}`);
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.error || 'Failed to get audio URL');
        }

        if (!isActive) return;

        // Set audio source
        audio.src = data.url;
        
        // Force load the audio
        try {
          await audio.load();
        } catch (loadErr) {
          console.warn('Audio load warning:', loadErr);
          // Continue anyway - the audio might still work
        }
        
        // Check if duration is immediately available
        if (audio.duration && !isNaN(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
          setIsDurationLoaded(true);
          setIsLoading(false);
        }
        // Otherwise wait for loadedmetadata event
      } catch (err) {
        console.error('Error initializing audio:', err instanceof Error ? err.message : err);
        if (isActive) {
          setError('Error loading audio. Please try again later.');
          setIsLoading(false);
        }
      }
    }

    initializeAudio();

    return () => {
      isActive = false;
      if (audioRef.current) {
        audioRef.current.removeEventListener('timeupdate', updateTime);
        audioRef.current.removeEventListener('ended', handleEnded);
        audioRef.current.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audioRef.current.removeEventListener('error', handleError);
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, [bookKey]);

  const trackPlay = async () => {
    if (hasTrackedPlay.current) return;
    
    try {
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          event: 'audio_played',
          properties: {
            bookId,
          },
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to track play');
      }

      hasTrackedPlay.current = true;
    } catch (error) {
      console.error('Failed to track play:', error);
    }
  };

  const togglePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio || !isDurationLoaded) return;

    try {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        // Simple play without complex loading checks
        await audio.play();
        await trackPlay();
        setIsPlaying(true);
      }
    } catch (err) {
      console.error('Playback error:', err instanceof Error ? err.message : err);
      setError('Error playing audio. Please try again.');
      setIsPlaying(false);
    }
  };

  // Call the callback whenever audio state changes
  useEffect(() => {
    onAudioStateChange?.({
      isPlaying,
      currentTime,
      duration,
      progress,
      isLoading,
      isDurationLoaded,
      seek: (time: number) => {
        const audio = audioRef.current;
        if (audio && isDurationLoaded) {
          audio.currentTime = time;
          setCurrentTime(time);
          if (duration > 0) {
            setProgress((time / duration) * 100);
          }
        }
      }
    });
  }, [isPlaying, currentTime, duration, progress, isLoading, isDurationLoaded, onAudioStateChange]);

  // Reset hasTrackedPlay when bookKey changes
  useEffect(() => {
    hasTrackedPlay.current = false;
  }, [bookKey]);

  if (error) {
    return (
      <div className="flex-shrink-0">
        <button
          disabled
          className="flex-shrink-0 w-12 h-12 flex items-center justify-center text-white rounded-full bg-red-500 cursor-not-allowed"
          aria-label="Error loading audio"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="flex-shrink-0">
      <button
        onClick={togglePlayPause}
        disabled={!isDurationLoaded}
        className={`flex-shrink-0 w-12 h-12 flex items-center justify-center text-white rounded-full focus:outline-none transition-all duration-200 shadow-lg ${
          !isDurationLoaded
            ? 'bg-primary/60 cursor-not-allowed shadow-none'
            : 'bg-primary hover:bg-primary-hover hover:scale-105 active:scale-95 shadow-md'
        }`}
        aria-label={isPlaying ? 'Pauzeren' : 'Afspelen'}
      >
        {isPlaying ? (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
          </svg>
        ) : (
          <svg className="h-6 w-6 ml-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347c-.75.412-1.667-.13-1.667-.986V5.653Z" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default AudioPlayer;
