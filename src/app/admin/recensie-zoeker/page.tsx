'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface BookSummary {
  content: string;
}

export default function ExperimentalRecensieZoeker() {
  const pathname = usePathname();
  // State management
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<BookSummary | null>(null);

  // Function to generate book summary using Perplexity API
  const handleGenerateSummary = async () => {
    if (!title || !author) {
      setError('Please enter both title and author');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSummary(null);

    try {
      const response = await fetch('/api/books/perplexity-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title, author }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate summary');
      }

      const data = await response.json();
      setSummary(data);
    } catch (error) {
      console.error('Summary generation error:', error);
      setError(error instanceof Error ? error.message : 'Failed to generate summary');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f2f0e9] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-primary-text-color mb-2">
            Experimentele RecensieZoeker
          </h1>
          <p className="text-primary-text-color/80">
            Zoek en genereer boekrecensies met behulp van de Perplexity API
          </p>
        </div>

        {/* Admin Navigation */}
        <div className="mb-8">
          <nav className="flex space-x-1 bg-white p-1 rounded-lg shadow-sm border border-gray-200">
            <Link
              href="/admin"
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                pathname === '/admin' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/admin/feedback"
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                pathname === '/admin/feedback' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Feedback
            </Link>
            <Link
              href="/admin/recensie-zoeker"
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                pathname === '/admin/recensie-zoeker' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Recensie Zoeker
            </Link>
            <Link
              href="/admin/analytics"
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                pathname === '/admin/analytics' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Analytics
            </Link>
          </nav>
        </div>

        <div className="bg-background-paper rounded-xl shadow-lg border border-background-muted p-6">

      {error && (
        <div className="p-4 mb-6 rounded-md bg-error-light text-error border border-error/20">
          {error}
        </div>
      )}

      <div className="space-y-6">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-900">
            Titel
          </label>
          <input
            type="text"
            id="title"
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-white text-gray-900 px-4 py-3"
            placeholder="Voer de titel in"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="author" className="block text-sm font-medium text-gray-900">
            Auteur
          </label>
          <input
            type="text"
            id="author"
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-white text-gray-900 px-4 py-3"
            placeholder="Voer de auteur in"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
        </div>

        <button
          onClick={handleGenerateSummary}
          disabled={isLoading}
          className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${
            isLoading
              ? 'bg-primary/60 cursor-not-allowed'
              : 'bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary'
          }`}
        >
          {isLoading ? 'Samenvatting Genereren...' : 'Genereer Samenvatting'}
        </button>

        {summary && (
          <div className="mt-8">
            <div className="p-6 bg-primary-light rounded-lg border border-background-muted">
              <div className="prose max-w-none">
                <p className="text-primary whitespace-pre-wrap">{summary.content}</p>
              </div>
            </div>
          </div>
        )}
      </div>
        </div>
      </div>
    </div>
  );
} 