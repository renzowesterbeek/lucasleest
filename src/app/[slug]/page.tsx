'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { use } from 'react';
import { Book } from '@/types/book';

export default function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);
  
  // Unwrap params using React.use() for Next.js 15
  const { slug } = use(params);

  // Ensure we're on the client side
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    // Only run on client side
    if (!isClient) return;
    
    const findBookBySlug = async () => {
      try {
        setIsLoading(true);
        
        // Fetch all books to find the one matching the slug
        const response = await fetch('/api/books');
        if (!response.ok) {
          throw new Error('Failed to fetch books');
        }
        
        const data = await response.json();
        
        // Handle different possible response structures
        const books: Book[] = Array.isArray(data) ? data : (data.books || data.data || []);
        
        if (!Array.isArray(books) || books.length === 0) {
          throw new Error('No books found');
        }
        
        // Find book that matches the slug
        const book = books.find(book => {
          const titleSlug = book.title.toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .trim();
          const authorSlug = book.author.toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .trim();
          const expectedSlug = `${titleSlug}-${authorSlug}`;
          
          return expectedSlug === slug;
        });
        
        if (book) {
          // Redirect to homepage with book selected
          router.replace(`/?book=${book.id}`);
        } else {
          setError('Boek niet gevonden');
          // Redirect to homepage after a short delay
          setTimeout(() => {
            router.replace('/');
          }, 2000);
        }
      } catch (err) {
        console.error('Error finding book:', err);
        setError('Er is een fout opgetreden');
        // Redirect to homepage after a short delay
        setTimeout(() => {
          router.replace('/');
        }, 2000);
      } finally {
        setIsLoading(false);
      }
    };

    findBookBySlug();
  }, [slug, router, isClient]);

  // Don't render anything until we're on the client
  if (!isClient) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-primary-text-color">Boek laden...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h1 className="text-xl font-semibold text-primary-text-color mb-2">Boek niet gevonden</h1>
          <p className="text-primary-text-color/70 mb-4">{error}</p>
          <p className="text-sm text-primary-text-color/50">Je wordt doorgestuurd naar de homepage...</p>
        </div>
      </div>
    );
  }

  return null;
}
