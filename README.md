# 🏋️‍♂️ Hevy Exporter

A modern, responsive, and high-performance Next.js application designed to export your **Hevy** workout history into a beautifully formatted, multi-sheet Excel spreadsheet (`.xlsx`). 

Whether you're looking to back up your data, perform custom analysis in Excel/Google Sheets, or track long-term fitness trends, **Hevy Exporter** provides a seamless interface to visualize and extract your workout metrics.

---

## 🚀 Purpose

The Hevy mobile app is a premier workout tracker, but exporting data in a highly structured, analytical format is often difficult or restricted to raw CSV files. Hevy Exporter solves this by offering:
1. **Hevy API (Pro) Integration**: Connect directly to Hevy's developer API to retrieve your entire workout history in real-time.
2. **CSV Upload (Free) Parser**: Import the standard Hevy CSV export file locally without requiring a Pro developer subscription.
3. **Analytical Excel Sheets**: Generates a custom workbook containing two clean sheets:
   - **Workouts Summary**: Aggregated metrics per workout (Date, Start Time, Duration, Total Volume, Max Weight, Sets, and Reps).
   - **Workout Details (Sets)**: A granular, row-by-row log of every single set, weight, rep, RPE, distance, duration, and personal set notes.
4. **Visual Dashboard**: Displays high-level stats (Total Workouts, Active Hours, Total Volume, and Max Weight) with an expandable, collapsible history preview of all loaded workouts.

---

## 🏗️ Architecture

Hevy Exporter leverages a modern React/Next.js stack to handle pagination, parsing, and file generation entirely client-side when possible, or via a localized proxy route.

```mermaid
graph TD
    A[User Browser] -->|Enter API Key| B[Local API Proxy Route]
    A -->|Upload CSV| C[PapaParse Client Parser]
    B -->|Parallelized GET Requests| D[Hevy Developer API]
    D -->|Returns Workouts JSON| B
    B -->|Aggregated Workouts| A
    C -->|Normalized Workouts JSON| A
    A -->|Build & Auto-fit Cols| E[SheetJS Excel Generator]
    E -->|Download .xlsx| A
```

### Key Technical Components

1. **Frontend Dashboard ([src/app/page.tsx](file:///c:/Users/fgabr/Dev/HevyExporter/src/app/page.tsx))**:
   - Manages interactive states: tabs (API Key vs CSV Drag-and-Drop), collapsible workout lists, stats calculations, and live process logs.
   - Utilizes [Lucide React](https://lucide.dev) for interface iconography.
   - Designed using a sleek, customized CSS system in [src/app/globals.css](file:///c:/Users/fgabr/Dev/HevyExporter/src/app/globals.css).

2. **API Proxy Endpoint ([src/app/api/workouts/route.ts](file:///c:/Users/fgabr/Dev/HevyExporter/src/app/api/workouts/route.ts))**:
   - The Hevy API limits request sizes to 10 workouts per page and requires an `api-key` header.
   - The Next.js API route acts as a local proxy to securely forward requests and avoid CORS limitations.
   - It fetches the first page to determine the total `page_count` and then fires parallel page requests using `Promise.all` for high-speed data retrieval.

3. **CSV Normalization**:
   - CSV data is parsed using `papaparse`.
   - The application dynamically identifies columns (case-insensitive and trimmed) to support various versions of Hevy CSV templates (e.g., matching `Date`, `Workout Name`, `Exercise Name`, `Set Order`, `Weight`, `Reps`, `RPE`, `Distance`, etc.).

4. **Spreadsheet Compilation**:
   - Powered by `xlsx` (SheetJS), the application translates workout arrays into structured tables.
   - It implements a dynamic column width calculator (`fitToColumn`) which iterates over row values to automatically size spreadsheet columns for optimal readability.

---

## 🛠️ How to Run

Follow these steps to set up and run the application locally on your machine.

### Prerequisites
- [Node.js](https://nodejs.org) (v18.x or later recommended)
- `npm`, `yarn`, `pnpm`, or `bun` package manager

### 1. Clone & Install Dependencies
Navigate to the project directory and run:
```bash
npm install
```

### 2. Run the Development Server
Launch the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser to view the application.

### 3. Build for Production
To build the application for production deployment:
```bash
npm run build
```
Once the build completes, start the production server:
```bash
npm run start
```

---

## 📋 Data Export Structure

The exported `.xlsx` workbook contains:

### Sheet 1: `Workouts Summary`
| Column | Description |
| :--- | :--- |
| **Date** | Date the workout took place (`YYYY-MM-DD`). |
| **Start Time** | Time the workout began (`HH:MM`). |
| **Workout Title** | Custom or auto-generated name of the workout routine. |
| **Description/Notes** | General notes logged for the entire workout session. |
| **Duration (minutes)** | Total duration calculated from the start and end times. |
| **Total Volume (kg)** | Sum of (Weight × Reps) for all sets in the workout. |
| **Max Weight (kg)** | The heaviest weight lifted during that workout. |
| **Total Sets** | Total number of sets completed. |
| **Total Reps** | Total number of repetitions completed. |

### Sheet 2: `Workout Details (Sets)`
- Row-by-row mapping of every individual set completed.
- Includes key details such as **Set Number**, **Set Type** (Normal, Warmup, Dropset, Failure), **Weight (kg)**, **Reps**, calculated **Volume (kg)**, **RPE** (Rate of Perceived Exertion), **Distance (m)**, **Duration (s)**, and specific **Set Notes**.
