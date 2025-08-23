'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';
import { Book } from '@/types/book';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';

// Dynamically import AudioPlayer with no SSR
const AudioPlayer = dynamic(
  () => import('@/components/AudioPlayer').then((mod) => mod.default),
  { ssr: false }
);

const FEEDBACK_COOKIE_NAME = 'book_feedback';

// Add analytics helper
const trackEvent = async (eventName: string, properties?: Record<string, unknown>) => {
  try {
    await fetch('/api/analytics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event: eventName,
        properties,
        timestamp: new Date().toISOString(),
      }),
    });
  } catch (error) {
    console.error('Failed to track event:', error);
  }
};

export default function Home() {
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [descriptions, setDescriptions] = useState<Record<string, string>>({});
  const [transcripts, setTranscripts] = useState<Record<string, string>>({});
  const [userFeedback, setUserFeedback] = useState<Record<string, string>>({});
  const [expandedDescriptions, setExpandedDescriptions] = useState<Record<string, boolean>>({});
  const [audioState, setAudioState] = useState<{
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    progress: number;
    isLoading: boolean;
    isDurationLoaded: boolean;
    seek: (time: number) => void;
  } | null>(null);

  const formatTime = (time: number) => {
    if (!isFinite(time) || isNaN(time)) return '0:00';
    
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Filter books based on search query
  const filteredBooks = books.filter((book) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      (book.title?.toLowerCase() || '').includes(searchLower) ||
      (book.author?.toLowerCase() || '').includes(searchLower) ||
      ((descriptions[book.id] || book.description || '').toLowerCase()).includes(searchLower) ||
      (transcripts[book.id] || '').toLowerCase().includes(searchLower)
    );
  });

  useEffect(() => {
    // Load user feedback from cookie
    const loadUserFeedback = () => {
      const cookies = document.cookie.split(';').reduce((acc, cookie) => {
        const [key, value] = cookie.trim().split('=');
        try {
          acc[key] = decodeURIComponent(value);
        } catch {
          acc[key] = value;
        }
        return acc;
      }, {} as Record<string, string>);

      if (cookies[FEEDBACK_COOKIE_NAME]) {
        try {
          setUserFeedback(JSON.parse(cookies[FEEDBACK_COOKIE_NAME]));
        } catch (e) {
          console.error('Error parsing feedback cookie:', e);
        }
      }
    };

    loadUserFeedback();
  }, []);

  // Handle book query parameter from URL
  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') return;
    
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get('book');
    
    if (bookId && books.length > 0) {
      const book = books.find(b => b.id === bookId);
      if (book) {
        setSelectedBook(book);
        // Scroll to top to show the selected book
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        // If bookId exists but no book is found, clear the parameter
        clearBookSelection();
      }
    } else if (bookId && books.length === 0) {
      // If we have a bookId but no books loaded yet, wait for books to load
      // This will be handled when books are loaded
    } else {
      // If no bookId, ensure selectedBook is null
      clearBookSelection();
    }
  }, [books]);

  // Track search interactions
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery) {
        trackEvent('search', {
          query: searchQuery,
          resultCount: filteredBooks.length,
        });
      }
    }, 1000); // Debounce search tracking

    return () => clearTimeout(timeoutId);
  }, [searchQuery, filteredBooks.length]);

  useEffect(() => {
    async function fetchBooks() {
      try {
        setIsLoading(true);
        const response = await fetch('/api/books');
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to load books');
        }

        // Process books and fetch cover images in parallel
        const booksWithCovers = await Promise.all(
          data.books.map(async (book: Book) => {
            if (book.coverImage) {
              try {
                const response = await fetch(`/api/get-signed-url?key=${encodeURIComponent(book.coverImage)}`);
                const data = await response.json();
                if (response.ok) {
                  return { ...book, coverUrl: data.url };
                }
              } catch (err) {
                console.error('Error fetching cover URL:', err);
              }
            }
            return book;
          })
        );

        setBooks(booksWithCovers);
        const urls: Record<string, string> = {};
        booksWithCovers.forEach((book: Book & { coverUrl?: string }) => {
          if (book.coverUrl) {
            urls[book.id] = book.coverUrl;
          }
        });
        setCoverUrls(urls);
      } catch (err) {
        console.error('Error loading books:', err);
        setError('Error loading books. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    }

    fetchBooks();
  }, []);

  // New function to fetch description and transcript on demand
  const fetchBookDetails = async (bookId: string) => {
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    // Set loading state for description
    setAudioState(prev => prev ? { ...prev, isLoading: true } : null);
    
    try {
      // Fetch description and transcript in parallel if they exist
      const fetchPromises: Promise<{ type: 'description' | 'transcript'; text: string; }>[] = [];
      
      if (book.description?.endsWith('.txt')) {
        fetchPromises.push(
          fetch(`/api/get-signed-url?key=${encodeURIComponent(book.description)}`)
            .then(response => response.json())
            .then(data => fetch(data.url))
            .then(response => response.text())
            .then(text => ({ type: 'description' as const, text }))
        );
      }

      if (book.audioTranscript) {
        fetchPromises.push(
          fetch(`/api/get-signed-url?key=${encodeURIComponent(book.audioTranscript)}`)
            .then(response => response.json())
            .then(data => fetch(data.url))
            .then(response => response.text())
            .then(text => ({ type: 'transcript' as const, text }))
        );
      }

      const results = await Promise.all(fetchPromises);
      
      results.forEach(result => {
        if (result.type === 'description') {
          setDescriptions(prev => ({ ...prev, [bookId]: result.text }));
        } else if (result.type === 'transcript') {
          setTranscripts(prev => ({ ...prev, [bookId]: result.text }));
        }
      });
    } catch (err) {
      console.error('Error fetching book details:', err);
    } finally {
      // Set loading state to false after fetching is complete
      setAudioState(prev => prev ? { ...prev, isLoading: false } : null);
    }
  };

  const handleBookClick = (book: Book) => {
    // If selecting a different book, update the selection
    if (selectedBook?.id !== book.id) {
      setSelectedBook(book);
      
      // Only update URL on client side
      if (typeof window !== 'undefined') {
        // Update URL to reflect selected book
        const url = new URL(window.location.href);
        url.searchParams.set('book', book.id);
        window.history.pushState({}, '', url.toString());
      }
      
      // Automatically fetch book details
      fetchBookDetails(book.id);
    }
    
    // Track book selection
    trackEvent('book_selected', {
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author
    });
  };

  const handleFeedback = async (bookId: string, feedbackType: 'positive' | 'negative') => {
    try {
      // Track feedback
      trackEvent('feedback_submitted', {
        bookId,
        feedbackType,
        isUnsetting: userFeedback[bookId] === feedbackType,
        title: books.find(b => b.id === bookId)?.title,
      });

      // If clicking the same feedback type again, we'll remove it
      const isUnsetting = userFeedback[bookId] === feedbackType;
      
      const response = await fetch('/api/books/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookId,
          feedback: feedbackType,
          unset: isUnsetting
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to submit feedback');
      }

      // Update local state to reflect the feedback
      setUserFeedback(prev => {
        const newFeedback = { ...prev };
        if (isUnsetting) {
          delete newFeedback[bookId];
        } else {
          newFeedback[bookId] = feedbackType;
        }
        return newFeedback;
      });
    } catch (error) {
      console.error('Error submitting feedback:', error);
      
      // Track error
      trackEvent('feedback_error', {
        bookId,
        feedbackType,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  };

  const clearBookSelection = () => {
    setSelectedBook(null);
    
    // Only update URL on client side
    if (typeof window !== 'undefined') {
      // Clear book parameter from URL
      const url = new URL(window.location.href);
      url.searchParams.delete('book');
      window.history.pushState({}, '', url.toString());
    }
  };

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-error">{error}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <p className="text-primary-text-color">Boeken laden...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Combined Audio Player and Book Information Section */}
      {selectedBook && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ 
            duration: 0.4,
            ease: "easeOut"
          }}
          className="bg-background-paper border-b border-background-muted shadow-sm"
        >
          <div className="max-w-7xl mx-auto">
            {/* Audio Player Section */}
            <div className="px-4 sm:px-6 lg:px-8 py-4 border-b border-background-muted">
              <div className="flex items-center gap-3 sm:gap-4">
                {/* Play Button - iOS style */}
                <div className="flex-shrink-0">
                  <AudioPlayer
                    bookKey={selectedBook.audioLink}
                    bookId={selectedBook.id}
                    onAudioStateChange={setAudioState}
                  />
                </div>
                
                {/* Title and Author - iOS style typography */}
                <div className="min-w-0 flex-1">
                  <h2 className="text-base sm:text-lg font-semibold text-primary-text-color mb-0.5 line-clamp-1">
                    {selectedBook.title}
                  </h2>
                  <p className="text-sm text-primary-text-color/70 line-clamp-1">
                    {selectedBook.author}
                  </p>
                </div>
                
                {/* Play Bar - iOS style progress bar */}
                <div className="hidden sm:flex flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="flex-grow relative h-3">
                      {/* iOS style progress bar background */}
                      <div className="absolute inset-0 bg-background-muted/40 rounded-full overflow-hidden">
                        {/* iOS style progress fill with subtle gradient */}
                        <div 
                          className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full transition-all duration-200 ease-out"
                          style={{ width: `${audioState?.progress || 0}%` }}
                        />
                      </div>
                      
                      {/* iOS style seek bar input */}
                      <input
                        type="range"
                        min="0"
                        max={audioState?.duration || 0}
                        value={audioState?.currentTime || 0}
                        disabled={!audioState?.isDurationLoaded}
                        onChange={(e) => {
                          if (audioState?.seek) {
                            const newTime = Number(e.target.value);
                            audioState.seek(newTime);
                          }
                        }}
                        className="w-full h-full opacity-0 cursor-pointer relative z-10 hover:opacity-100 transition-opacity"
                        style={{
                          background: 'transparent',
                          WebkitAppearance: 'none',
                          appearance: 'none'
                        }}
                      />
                    </div>
                    
                    {/* iOS style time display */}
                    <div className="flex-shrink-0 text-xs text-primary-text-color/60 min-w-[65px] text-right font-medium">
                      {audioState?.isLoading || !audioState?.isDurationLoaded ? (
                        "Laden..."
                      ) : (
                        `${formatTime(audioState?.currentTime || 0)} / ${formatTime(audioState?.duration || 0)}`
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Feedback Buttons - iOS style */}
                <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleFeedback(selectedBook.id, 'positive')}
                    disabled={userFeedback[selectedBook.id] !== undefined && userFeedback[selectedBook.id] !== 'positive'}
                    className={`p-2.5 rounded-full transition-all duration-200 ${
                      userFeedback[selectedBook.id] === 'positive'
                        ? 'bg-success/20 text-success'
                        : userFeedback[selectedBook.id]
                        ? 'bg-background-muted/50 text-background-muted cursor-not-allowed'
                        : 'bg-background-muted/30 text-primary-text-color/70 hover:bg-background-muted/50 hover:text-primary-text-color'
                    }`}
                    aria-label="Positieve feedback"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                    </svg>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleFeedback(selectedBook.id, 'negative')}
                    disabled={userFeedback[selectedBook.id] !== undefined && userFeedback[selectedBook.id] !== 'negative'}
                    className={`p-2.5 rounded-full transition-all duration-200 ${
                      userFeedback[selectedBook.id] === 'negative'
                        ? 'bg-error/20 text-error'
                        : userFeedback[selectedBook.id]
                        ? 'bg-background-muted/50 text-background-muted cursor-not-allowed'
                        : 'bg-background-muted/30 text-primary-text-color/70 hover:bg-background-muted/50 hover:text-primary-text-color'
                    }`}
                    aria-label="Negatieve feedback"
                  >
                    <svg className="w-5 h-5 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                    </svg>
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Book Information Section */}
            <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
              {/* Description */}
              <div className="mb-4 sm:mb-6">
                {audioState?.isLoading ? (
                  <motion.div 
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="text-primary-text-color/60 text-sm sm:text-base"
                  >
                    Beschrijving laden...
                  </motion.div>
                ) : (
                  <div>
                    {descriptions[selectedBook.id] || selectedBook.description ? (
                      <div>
                        {!descriptions[selectedBook.id] && !selectedBook.description?.endsWith('.txt') ? (
                          <div className="prose prose-sm sm:prose-base max-w-none">
                            <p className="text-primary-text-color/80 whitespace-pre-line text-sm sm:text-base leading-relaxed">
                              {selectedBook.description}
                            </p>
                          </div>
                        ) : (
                          <div>
                            {descriptions[selectedBook.id] ? (
                              <div>
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: expandedDescriptions[selectedBook.id] ? "auto" : 0, opacity: expandedDescriptions[selectedBook.id] ? 1 : 0 }}
                                  transition={{ duration: 0.3, ease: "easeOut" }}
                                  className="overflow-hidden"
                                >
                                  <div className="prose prose-sm sm:prose-base max-w-none mb-3">
                                    <p className="text-primary-text-color/80 whitespace-pre-line text-sm sm:text-base leading-relaxed">
                                      {descriptions[selectedBook.id]}
                                    </p>
                                  </div>
                                </motion.div>
                                <motion.button
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => setExpandedDescriptions(prev => ({ ...prev, [selectedBook.id]: !prev[selectedBook.id] }))}
                                  className="inline-flex items-center text-primary hover:text-primary-hover font-medium text-sm sm:text-base transition-colors"
                                >
                                  <span>{expandedDescriptions[selectedBook.id] ? 'Lees minder' : 'Lees meer'}</span>
                                  <svg 
                                    className={`w-4 h-4 ml-1 transition-transform duration-200 ${expandedDescriptions[selectedBook.id] ? 'rotate-180' : ''}`} 
                                    fill="none" 
                                    viewBox="0 0 24 24" 
                                    stroke="currentColor"
                                  >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </motion.button>
                              </div>
                            ) : (
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => fetchBookDetails(selectedBook.id)}
                                className="inline-flex items-center text-primary hover:text-primary-hover font-medium text-sm sm:text-base transition-colors"
                              >
                                <span>Lees meer</span>
                                <svg className="w-4 h-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </motion.button>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-primary-text-color/60 text-sm sm:text-base">
                        Geen beschrijving beschikbaar.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Library Link */}
              {selectedBook.libraryLink && (
                <div className="mb-4 sm:mb-6">
                  <a
                    href={selectedBook.libraryLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-primary hover:text-primary-hover font-medium text-sm sm:text-base"
                  >
                    Bekijk in de bibliotheek →
                  </a>
                </div>
              )}

              {/* Social Sharing */}
              <div className="pt-4">
                <div className="flex gap-2 sm:gap-3">
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => {
                      const text = `Luister naar ${selectedBook.title} van ${selectedBook.author} op Lucas Leest`;
                      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                    }}
                    className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-success text-background-paper hover:bg-opacity-90"
                    aria-label="Deel via WhatsApp"
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.86 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                    </svg>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => {
                      const text = `Luister naar ${selectedBook.title} van ${selectedBook.author} op Lucas Leest`;
                      window.open(`mailto:?subject=${encodeURIComponent(selectedBook.title)}&body=${encodeURIComponent(text)}`, '_blank');
                    }}
                    className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary text-background-paper hover:bg-primary-hover"
                    aria-label="Deel via email"
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => {
                      const titleSlug = selectedBook.title.toLowerCase()
                        .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
                        .replace(/\s+/g, '-') // Replace spaces with hyphens
                        .replace(/-+/g, '-') // Replace multiple hyphens with single
                        .trim();
                      const authorSlug = selectedBook.author.toLowerCase()
                        .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
                        .replace(/\s+/g, '-') // Replace spaces with hyphens
                        .replace(/-+/g, '-') // Replace multiple hyphens with single
                        .trim();
                      const bookUrl = `${window.location.origin}/${titleSlug}-${authorSlug}`;
                      navigator.clipboard.writeText(bookUrl).then(() => {
                        alert('Link gekopieerd!');
                      }).catch(() => {
                        // Fallback for older browsers
                        const textArea = document.createElement('textarea');
                        textArea.value = bookUrl;
                        document.body.appendChild(textArea);
                        textArea.select();
                        document.execCommand('copy');
                        document.body.removeChild(textArea);
                        alert('Link gekopieerd!');
                      });
                    }}
                    className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary text-background-paper hover:bg-primary-hover"
                    aria-label="Kopieer link"
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </motion.button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      <motion.div 
        animate={{ 
          marginTop: '0rem'
        }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6"
      >
        <div className="mb-8">
          <motion.div 
            whileHover={{ scale: 1.01 }}
            whileFocus={{ 
              scale: 1.01,
              boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
            }}
            className="relative"
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <svg className="h-5 w-5 text-primary-text-color/60" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
              </svg>
            </div>
            <motion.input
              whileFocus={{ 
                boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
              }}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Zoek op titel, auteur of beschrijving..."
              className="block w-full rounded-xl border-0 py-4 pl-10 pr-4 text-primary-text-color ring-1 ring-inset ring-background-muted placeholder:text-primary-text-color/60 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6 shadow-sm bg-background-paper"
            />
          </motion.div>
        </div>

        <motion.div 
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                staggerChildren: 0.1
              }
            }
          }}
          className="grid grid-cols-2 gap-4 sm:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
        >
          {filteredBooks.map((book, index) => (
            <motion.div
              key={book.id}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0 }
              }}
              whileHover={{ 
                y: -8,
                scale: 1.02,
                transition: { type: "spring", stiffness: 400, damping: 25 }
              }}
              whileTap={{ scale: 0.98 }}
              className="group relative flex flex-col space-y-3 rounded-xl border border-background-muted bg-background-paper px-3 py-3 sm:px-4 sm:py-4 shadow-sm hover:shadow-lg cursor-pointer"
              onClick={() => handleBookClick(book)}
            >
              {coverUrls[book.id] && (
                <div className="relative w-full aspect-[3/4] mb-3 sm:mb-4 rounded-lg overflow-hidden">
                  <Image
                    src={coverUrls[book.id]}
                    alt={`Omslag van ${book.title}`}
                    fill
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-primary-text-color group-hover:text-primary-hover line-clamp-2">{book.title}</h3>
                <p className="text-xs sm:text-sm text-primary-text-color/80">{book.author}</p>
              </div>
              {book.libraryLink && (
                <motion.a
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  href={book.libraryLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:text-primary-hover"
                  onClick={(e) => e.stopPropagation()}
                >
                  Bekijk in de bibliotheek →
                </motion.a>
              )}
            </motion.div>
          ))}
        </motion.div>

        {filteredBooks.length === 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center py-12"
          >
            <p className="text-primary-text-color">Geen boeken gevonden.</p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
