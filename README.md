# SFTP File Manager 🚀

A secure, high-performance, browser-based SFTP file manager built with **Next.js 16**, **React 19**, and **Tailwind CSS v4**.

![Main Interface Mockup](https://raw.githubusercontent.com/lucide-dev/lucide/main/icons/file-code.svg) <!-- Placeholder for actual screenshot if available -->

## ✨ Key Features

- **🚀 High-Performance Streaming**: Large file uploads and downloads are handled using direct SFTP streams (via `busboy` and `ssh2`), ensuring minimal memory footprint.
- **💎 Premium Design**: A modern "Glassmorphism" UI with responsive layouts, smooth animations, and skeleton loaders for directory navigation.
- **🛡️ Security First**: Robust path validation to prevent traversal attacks and secure handling of SFTP credentials.
- **📁 Full Directory Management**: Support for listing, creating, renaming, and deleting both files and folders.
- **🔍 File Previews**: Real-time previews for images and text-based files (code, logs, config) without full downloads.
- **🐳 Docker Ready**: Fully containerized environment using Docker Compose, including a built-in SFTP server for testing.

## 🛠️ Technology Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Library**: [React 19](https://react.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Backend**: Node.js (Next.js Node runtime)
- **SFTP Engine**: [ssh2-sftp-client](https://www.npmjs.com/package/ssh2-sftp-client)
- **Streaming**: [busboy](https://www.npmjs.com/package/busboy)
- **Containerization**: Docker & Docker Compose

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (optional but recommended)

### Environment Setup

Create a `.env` file in the root directory (refer to `.env.example`):

```bash
SFTP_HOST=localhost
SFTP_PORT=2222
SFTP_USER=testuser
SFTP_PASSWORD=testpass
```

### Running with Docker (Recommended)

The easiest way to start both the application and a local SFTP server:

```bash
docker-compose up --build
```

The app will be available at `http://localhost:3000`.

### Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```

## 📂 Project Structure

- `src/app/` - Next.js App Router (Routes & Components)
- `src/app/api/sftp/` - Backend API endpoints for file operations
- `src/lib/` - Shared utility functions (SFTP connection, Path validation)
- `public/` - Static assets

## 🛡️ Path Validation

The backend uses a strict validation layer:
- Ensures all operations are scoped to the `/upload` directory.
- Blocks any attempts at directory traversal (`..`).

## 📜 License

MIT
