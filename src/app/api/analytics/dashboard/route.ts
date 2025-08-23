import { NextResponse } from 'next/server';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({
  region: process.env.REGION,
  credentials: {
    accessKeyId: process.env.ACCESS_KEY_ID || '',
    secretAccessKey: process.env.SECRET_ACCESS_KEY || '',
  },
});

const docClient = DynamoDBDocumentClient.from(client);

export async function POST(request: Request) {
  try {
    const { dateRange } = await request.json();

    if (!dateRange) {
      return NextResponse.json({ error: 'Date range is required' }, { status: 400 });
    }

    // Calculate date filter based on range
    const now = new Date();
    let startDate: Date | null = null;
    
    switch (dateRange) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'all':
        startDate = null;
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Scan the analytics table
    const command = new ScanCommand({
      TableName: 'LucasLeestAnalytics',
    });

    try {
      const response = await docClient.send(command);
      const items = response.Items || [];

      // Filter items by date if needed
      let filteredItems = items;
      if (startDate) {
        filteredItems = items.filter(item => {
          if (!item.timestamp) return false;
          const itemDate = new Date(item.timestamp);
          return itemDate >= startDate!;
        });
      }

      // Aggregate data
      const totalEvents = filteredItems.length;
      const eventsByType: { [key: string]: number } = {};
      const bookPerformance: { [key: string]: any } = {};
      const dailyStats: { [key: string]: any } = {};
      const recentEvents: any[] = [];

      // Process each item
      filteredItems.forEach(item => {
        // Count events by type
        const eventType = item.event || 'unknown';
        eventsByType[eventType] = (eventsByType[eventType] || 0) + 1;

        // Track book performance
        const bookId = item.bookId || item.properties?.bookId;
        if (bookId) {
          if (!bookPerformance[bookId]) {
            bookPerformance[bookId] = {
              title: item.properties?.title || 'Unknown Title',
              author: item.properties?.author || 'Unknown Author',
              playCount: 0,
              positiveFeedback: 0,
              negativeFeedback: 0,
            };
          }

                            if (eventType === 'audio_played') {
            bookPerformance[bookId].playCount++;
          } else if (eventType === 'feedback_given') {
            if (item.properties?.feedback === 'positive') {
              bookPerformance[bookId].positiveFeedback++;
            } else if (item.properties?.feedback === 'negative') {
              bookPerformance[bookId].negativeFeedback++;
            }
          } else if (eventType === 'website_visited') {
            // Track page visits for website analytics
            if (item.properties?.page) {
              if (!bookPerformance[bookId]) {
                bookPerformance[bookId] = {
                  title: item.properties.page,
                  author: 'Website Page',
                  playCount: 0,
                  positiveFeedback: 0,
                  negativeFeedback: 0,
                  pageVisits: 0,
                };
              }
              bookPerformance[bookId].pageVisits = (bookPerformance[bookId].pageVisits || 0) + 1;
            }
          }
        }

        // Track daily statistics
        if (item.date) {
          if (!dailyStats[item.date]) {
            dailyStats[item.date] = {
              totalEvents: 0,
              eventsByType: {},
            };
          }
          dailyStats[item.date].totalEvents++;
          dailyStats[item.date].eventsByType[eventType] = 
            (dailyStats[item.date].eventsByType[eventType] || 0) + 1;
        }

              // Track recent events (last 50)
      if (recentEvents.length < 50) {
        recentEvents.push({
          event: eventType,
          timestamp: item.timestamp,
          bookId: bookId, // Use the extracted bookId
          properties: item.properties,
          // Add book information if available
          bookTitle: item.properties?.title || item.properties?.bookTitle,
          bookAuthor: item.properties?.author || item.properties?.bookAuthor,
        });
      }
      });

      // Sort recent events by timestamp (newest first)
      recentEvents.sort((a, b) => {
        if (!a.timestamp || !b.timestamp) return 0;
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });

      // Fetch book titles and authors for book performance and recent events
      try {
        const booksResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/books`, {
          headers: {
            'Cache-Control': 'no-cache',
          }
        });
        
        if (booksResponse.ok) {
          const booksData = await booksResponse.json();
          if (Array.isArray(booksData.books)) {
            // Create a lookup map for book details
            const bookLookup = booksData.books.reduce((acc: any, book: any) => {
              acc[book.id] = { title: book.title, author: book.author };
              return acc;
            }, {});

            // Update book performance data
            booksData.books.forEach((book: any) => {
              if (bookPerformance[book.id]) {
                bookPerformance[book.id].title = book.title;
                bookPerformance[book.id].author = book.author;
              }
            });

            // Update recent events with book details
            recentEvents.forEach((event) => {
              if (event.bookId && bookLookup[event.bookId]) {
                event.bookTitle = bookLookup[event.bookId].title;
                event.bookAuthor = bookLookup[event.bookId].author;
              }
            });
          }
        }
      } catch (error) {
        console.warn('Failed to fetch book details for analytics:', error);
      }

      return NextResponse.json({
        totalEvents,
        eventsByType,
        bookPerformance,
        dailyStats,
        recentEvents: recentEvents.slice(0, 50), // Limit to 50 most recent
      });
    } catch (dbError) {
      console.error('DynamoDB query error:', dbError);
      return NextResponse.json({ 
        error: 'Failed to query analytics data',
        details: dbError instanceof Error ? dbError.message : 'Unknown database error'
      }, { status: 500 });
    }
  } catch (error) {
    console.error('Error in analytics dashboard endpoint:', error);
    return NextResponse.json({ 
      error: 'Failed to process analytics request',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
