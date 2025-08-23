# Analytics Dashboard

The Analytics Dashboard provides comprehensive insights into user behavior and content performance by analyzing data from the `LucasLeestAnalytics` DynamoDB table.

## Features

### Key Metrics
- **Total Events**: Count of all analytics events within the selected time range
- **Audio Plays**: Number of audio playback events
- **Feedback Given**: Number of feedback submissions (positive/negative)
- **Website Visits**: Number of page visits across the website
- **Searches**: Number of search queries performed

### Interactive Charts & Visualizations
- **Line Charts**: Daily activity trends showing event patterns over time
- **Pie Charts**: Event type distribution with percentage breakdowns
- **Bar Charts**: Event counts by type and top books by performance
- **Area Charts**: Cumulative events over time with stacked visualization
- **Responsive Design**: All charts adapt to different screen sizes

### Event Type Breakdown
- Visual breakdown of all event types tracked in the system
- Icons and counts for each event category
- Events include: `audio_played`, `feedback_given`, `search_performed`, `website_visited`, etc.

### Book Performance
- Individual book analytics showing play counts and feedback
- Positive vs. negative feedback ratios
- Book titles and authors fetched from the books API
- Top 10 books ranked by play count

### Daily Trends
- Interactive line charts showing event patterns over time
- Daily breakdown by event type with smooth curves
- Chronological sorting with enhanced tooltips

### Recent Events
- Last 50 events with timestamps
- Event details including book titles and authors (instead of just IDs)
- Page information for website visits
- Real-time event tracking with enhanced context

## Data Sources

### Primary Data
- **LucasLeestAnalytics DynamoDB Table**: Raw event data
- **Books API**: Book metadata (titles, authors)

### Event Structure
Each analytics event contains:
- `event`: Event type identifier
- `timestamp`: When the event occurred
- `bookId`: Associated book (if applicable)
- `properties`: Event-specific data
- `date`: Date for daily aggregation
- `context`: User agent, referer, IP, environment

## Time Ranges

- **7 days**: Last week of data
- **30 days**: Last month of data  
- **90 days**: Last quarter of data
- **All time**: Complete historical data

## API Endpoints

### `/api/analytics/dashboard`
- **Method**: POST
- **Body**: `{ dateRange: string }`
- **Response**: Comprehensive analytics data object

### `/api/analytics/stats`
- **Method**: POST
- **Body**: `{ event: string }`
- **Response**: Event-specific statistics

## Data Processing

1. **Date Filtering**: Events filtered by selected time range
2. **Aggregation**: Events grouped by type, book, and date
3. **Enrichment**: Book metadata fetched and merged
4. **Sorting**: Recent events sorted by timestamp
5. **Limiting**: Results capped for performance

## Performance Considerations

- DynamoDB scan operations for comprehensive data
- Client-side filtering and pagination
- Caching of book metadata
- Efficient date range calculations

## Charting Library

The analytics dashboard uses **Recharts**, a composable charting library built on React components:
- **Responsive Design**: All charts automatically adapt to container sizes
- **Interactive Elements**: Hover tooltips, legends, and smooth animations
- **TypeScript Support**: Full type safety for chart data and configurations
- **Customizable**: Easy to modify colors, styles, and chart types
- **Performance**: Optimized rendering for large datasets

## Future Enhancements

- Real-time data updates with WebSocket integration
- Export functionality (CSV/JSON/PNG)
- Advanced filtering options and custom date ranges
- Additional chart types (heatmaps, scatter plots)
- User behavior analytics and segmentation
- Automated insights and recommendations
- Mobile-optimized chart interactions
