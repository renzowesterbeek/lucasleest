'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';


interface FeedbackItem {
  id: string;
  type: 'feedback' | 'book_suggestion' | 'other';
  name: string;
  email: string;
  message: string;
  bookTitle?: string;
  bookAuthor?: string;
  createdAt: string;
  status: 'new' | 'read' | 'archived';
}

export default function FeedbackAdminPage() {
  const pathname = usePathname();
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'new' | 'read' | 'archived'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchFeedback();
  }, []);

  const fetchFeedback = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/feedback');
      if (response.ok) {
        const data = await response.json();
        setFeedback(data.feedback || []);
      } else {
        throw new Error('Failed to fetch feedback');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const updateStatus = async (id: string, newStatus: 'new' | 'read' | 'archived') => {
    try {
      const response = await fetch('/api/feedback', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, status: newStatus }),
      });

      if (response.ok) {
        // Update local state
        setFeedback(prev => 
          prev.map(item => 
            item.id === id ? { ...item, status: newStatus } : item
          )
        );
      } else {
        throw new Error('Failed to update status');
      }
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Failed to update status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'read':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'archived':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'feedback':
        return 'Feedback';
      case 'book_suggestion':
        return 'Boeksuggestie';
      case 'other':
        return 'Anders';
      default:
        return type;
    }
  };

  const filteredFeedback = feedback.filter(item => {
    const matchesFilter = filter === 'all' || item.status === filter;
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.bookTitle && item.bookTitle.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.bookAuthor && item.bookAuthor.toLowerCase().includes(searchTerm.toLowerCase()));
    
    return matchesFilter && matchesSearch;
  });



  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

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
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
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

        {/* Filters and Search */}
        <div className="bg-background-paper rounded-xl shadow-lg border border-background-muted p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label htmlFor="search" className="block text-sm font-medium text-primary-text-color mb-2">
                Zoeken
              </label>
              <input
                type="text"
                id="search"
                placeholder="Zoek op naam, email, bericht..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border-background-muted shadow-sm focus:border-primary focus:ring-1 focus:ring-primary bg-background-paper px-4 py-3 text-primary-text-color"
              />
            </div>
            <div>
              <label htmlFor="filter" className="block text-sm font-medium text-primary-text-color mb-2">
                Status Filter
              </label>
              <select
                id="filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value as 'all' | 'new' | 'read' | 'archived')}
                className="rounded-xl border-background-muted shadow-sm focus:border-primary focus:ring-1 focus:ring-primary bg-background-paper px-4 py-3 text-primary-text-color"
              >
                <option value="all">Alle</option>
                <option value="new">Nieuw</option>
                <option value="read">Gelezen</option>
                <option value="archived">Gearchiveerd</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-background-paper rounded-xl shadow-lg border border-background-muted p-4">
            <div className="text-2xl font-bold text-primary-text-color">
              {feedback.length}
            </div>
            <div className="text-sm text-primary-text-color/80">Totaal</div>
          </div>
          <div className="bg-blue-50 rounded-xl shadow-lg border border-blue-200 p-4">
            <div className="text-2xl font-bold text-blue-600">
              {feedback.filter(f => f.status === 'new').length}
            </div>
            <div className="text-sm text-blue-600/80">Nieuw</div>
          </div>
          <div className="bg-green-50 rounded-xl shadow-lg border border-green-200 p-4">
            <div className="text-2xl font-bold text-green-600">
              {feedback.filter(f => f.status === 'read').length}
            </div>
            <div className="text-sm text-green-600/80">Gelezen</div>
          </div>
          <div className="bg-gray-50 rounded-xl shadow-lg border border-gray-200 p-4">
            <div className="text-2xl font-bold text-gray-600">
              {feedback.filter(f => f.status === 'archived').length}
            </div>
            <div className="text-sm text-gray-600/80">Gearchiveerd</div>
          </div>
        </div>

        {/* Feedback List */}
        {isLoading ? (
          <div className="bg-background-paper rounded-xl shadow-lg border border-background-muted p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-primary-text-color">Feedback laden...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 rounded-xl shadow-lg border border-red-200 p-8 text-center">
            <p className="text-red-600">{error}</p>
            <button
              onClick={fetchFeedback}
              className="mt-4 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
            >
              Opnieuw proberen
            </button>
          </div>
        ) : filteredFeedback.length === 0 ? (
          <div className="bg-background-paper rounded-xl shadow-lg border border-background-muted p-8 text-center">
            <p className="text-primary-text-color/80">
              {searchTerm || filter !== 'all' 
                ? 'Geen feedback gevonden met de huidige filters'
                : 'Nog geen feedback ontvangen'
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFeedback.map((item) => (
              <div
                key={item.id}
                className="bg-background-paper rounded-xl shadow-lg border border-background-muted p-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(item.status)}`}>
                        {item.status === 'new' ? 'Nieuw' : item.status === 'read' ? 'Gelezen' : 'Gearchiveerd'}
                      </span>
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                        {getTypeLabel(item.type)}
                      </span>
                      <span className="text-sm text-primary-text-color/60">
                        {new Date(item.createdAt).toLocaleDateString('nl-NL', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>

                    <div className="mb-3">
                      <h3 className="font-semibold text-primary-text-color">{item.name}</h3>
                      <p className="text-sm text-primary-text-color/80">{item.email}</p>
                    </div>

                    {item.type === 'book_suggestion' && (
                      <div className="mb-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm font-medium text-blue-800 mb-1">Boeksuggestie:</p>
                        <p className="text-sm text-blue-700">
                          <strong>{item.bookTitle}</strong>
                          {item.bookAuthor && ` door ${item.bookAuthor}`}
                        </p>
                      </div>
                    )}

                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <p className="text-primary-text-color whitespace-pre-wrap">{item.message}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 min-w-[120px]">
                    <select
                      value={item.status}
                      onChange={(e) => updateStatus(item.id, e.target.value as 'new' | 'read' | 'archived')}
                      className="rounded-lg border-background-muted shadow-sm focus:border-primary focus:ring-1 focus:ring-primary bg-background-paper px-3 py-2 text-sm text-primary-text-color"
                    >
                      <option value="new">Nieuw</option>
                      <option value="read">Gelezen</option>
                      <option value="archived">Gearchiveerd</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
