# Lucas Leest - AI-Powered Reading Promotion Platform

> **"Uit de boekenkast van meester Lucas"** - Een Amsterdams leesbevorderingsproject

## 🎯 Project Mission

Lucas Leest is an innovative reading promotion platform that makes literature accessible to students who struggle with reading. By combining AI-generated book reviews with natural-sounding audio narration, we create an engaging bridge between reluctant readers and great books.

### The Problem We Solve
Many students can read but lack motivation or find the step to picking up a book too daunting. Our platform offers a low-threshold introduction through AI-generated audio book reviews, helping students discover stories they'll love and motivating them to read the actual books.

## 🏗️ Architecture & Technology Stack

### Frontend
- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first CSS framework
- **AWS Amplify UI React** - Authentication and UI components

### Backend & AI Services
- **Claude AI (Anthropic)** - Book summary generation and script writing
- **ElevenLabs** - High-quality text-to-speech with character voices
- **AWS DynamoDB** - Book and user data storage
- **AWS S3** - Audio file and cover image storage
- **AWS Cognito** - User authentication and management

### Key Features
- **AI-Generated Content**: Claude creates engaging book summaries and conversational scripts
- **Multi-Voice Audio**: ElevenLabs generates natural-sounding audio with distinct character voices
- **Interactive Audio Player**: Custom-built player with visualizations and analytics
- **Admin Dashboard**: Content management and analytics for administrators
- **Responsive Design**: Mobile-first approach for accessibility

## 🚀 Getting Started

### Prerequisites
- **Node.js** >= 20.0.0
- **npm** or **yarn**
- **AWS Account** with appropriate permissions
- **Anthropic API Key** for Claude AI
- **ElevenLabs API Key** for text-to-speech

### Environment Variables
Create a `.env.local` file with the following variables:

```bash

# AI Services
ANTHROPIC_API_KEY=your_anthropic_key
ELEVENLABS_API_KEY=your_elevenlabs_key

### Installation & Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000 in your browser
```

### Available Scripts

```bash
# Development
npm run dev              # Start development server
npm run build           # Build for production
npm run start           # Start production server

# Code Quality
npm run lint            # Run ESLint
npm run lint:strict     # Run ESLint with zero warnings
npm run lint:fix        # Auto-fix linting issues
npm run type-check      # Run TypeScript type checking
npm run check:all       # Run all quality checks

# Maintenance
npm run clean           # Clear build cache
```

## 📚 How It Works

### 1. Content Creation (Admin)
1. **Book Input**: Admins provide book title, author, and optional library link
2. **AI Summary**: Claude generates a comprehensive book summary using Perplexity data
3. **Script Generation**: Claude creates conversational scripts between "Lucas" (teacher) and "Betsie" (student)
4. **Audio Generation**: ElevenLabs converts scripts to natural-sounding audio with character voices
5. **Content Storage**: Books are stored in DynamoDB with S3 links for audio and covers

### 2. User Experience
1. **Browse Library**: Users explore the book collection with search and filtering
2. **Listen to Reviews**: Interactive audio player with book descriptions and transcripts
3. **Discover Books**: Find new titles through AI-generated summaries and recommendations
4. **Provide Feedback**: Rate and comment on book reviews to improve the system

### 3. AI-Powered Features
- **Smart Summaries**: Claude analyzes book content and creates engaging descriptions
- **Conversational Scripts**: Natural dialogue between teacher and student characters
- **Voice Characterization**: ElevenLabs provides distinct voices for Lucas and Betsie
- **Content Optimization**: AI-generated content optimized for young adult audiences

## 🎨 User Interface

### Main Features
- **Book Grid**: Visual book collection with cover images and metadata
- **Search & Filter**: Find books by title, author, or content
- **Audio Player**: Custom player with visualizations and playback controls
- **Responsive Design**: Mobile-optimized interface for all devices
- **Dutch Language**: Primary interface in Dutch for local accessibility

### Admin Dashboard
- **Content Management**: Add, edit, and manage book entries
- **AI Generation**: Generate summaries and scripts for new books
- **Analytics**: Track user engagement and feedback
- **Audio Processing**: Monitor and manage audio generation workflows

## 🚀 Deployment

### AWS Amplify (Recommended)
This project is optimized for AWS Amplify deployment with automatic builds and deployments.

1. **Connect Repository**: Link your GitHub repository to AWS Amplify
2. **Environment Variables**: Set all required environment variables in Amplify console
3. **Build Settings**: Use the provided `amplify.yml` configuration
4. **Deploy**: Amplify automatically builds and deploys on every push

### Manual AWS Deployment
For manual deployment, ensure you have:
- **S3 Bucket** for static assets and audio files
- **DynamoDB Table** for book data
- **Cognito User Pool** for authentication
- **IAM Roles** with appropriate permissions

## 🔧 Development

### Project Structure
```
src/
├── app/                    # Next.js App Router
│   ├── admin/             # Admin dashboard and tools
│   ├── api/               # API routes for backend functionality
│   ├── feedback/          # User feedback system
│   └── over/              # About page
├── components/             # Reusable React components
├── config/                 # AWS and service configuration
├── lib/                    # Utility functions and database operations
└── types/                  # TypeScript type definitions
```

### Key Components
- **AudioPlayer**: Custom audio player with visualizations
- **FileUpload**: Drag-and-drop file upload component
- **AuthContext**: Authentication state management
- **DynamoDB Client**: Database operations and queries

### API Endpoints
- **`/api/books`**: Book CRUD operations
- **`/api/podcasts/script`**: AI script generation
- **`/api/podcasts/audio`**: Audio file generation
- **`/api/analytics`**: User engagement tracking
- **`/api/feedback`**: User feedback collection

## 🤝 Contributing

We welcome contributions! This project is designed to make literature more accessible to students, and any improvements help achieve that goal.

### Development Guidelines
1. **Follow TypeScript** best practices
2. **Use Tailwind CSS** for styling
3. **Test thoroughly** before submitting changes
4. **Maintain Dutch language** support for local users
5. **Consider accessibility** in all UI changes

### Code Quality
Before submitting changes, ensure:
- ✅ All TypeScript checks pass (`npm run type-check`)
- ✅ Linting passes (`npm run lint:strict`)
- ✅ Build succeeds (`npm run build`)
- ✅ No console errors or warnings

## 📖 About the Team

### Lucas Westerbeek
**Teacher, Mentor & Book Enthusiast**
Lucas is the voice behind the podcasts and brings his educational experience to make stories engaging and accessible to students.

### Renzo Westerbeek  
**Architect & Software Developer**
Renzo is the technical architect behind the project, ensuring the technology works seamlessly to deliver stories to listeners.

## 🌟 The Role of AI

This project wouldn't be possible without recent advances in AI technology. The combination of two powerful AI tools enables us to create high-quality book reviews at scale:

- **Claude (Anthropic)**: Helps write engaging book reviews and scripts
- **ElevenLabs**: Converts text to natural-sounding audio

For students who struggle with reading or find the step to picking up a book too daunting, our podcasts provide a low-threshold introduction. They can first listen to a book review, get excited about the story, and then be motivated to read the book themselves. This approach would be impossible without AI - it would be too time-consuming and expensive to manually produce a podcast for each book.

## 📄 License

This project is private and proprietary. All rights reserved.

## 🆘 Support

For technical support or questions about the project:
- Check the [Issues](../../issues) section for known problems
- Review the AWS Amplify deployment logs for build issues
- Ensure all environment variables are properly configured

---

**Lucas Leest** - Making literature accessible, one story at a time. 📚✨