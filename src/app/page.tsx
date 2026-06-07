"use client";

import { useState, useRef, DragEvent } from "react";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import { 
  Activity, 
  Upload, 
  FileSpreadsheet, 
  Sparkles, 
  Clock, 
  Weight, 
  Calendar, 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  Download, 
  Dumbbell, 
  Lock, 
  CheckCircle, 
  ExternalLink,
  Eye,
  EyeOff
} from "lucide-react";

interface Set {
  index: number;
  type: string;
  weight_kg: number | null;
  reps: number | null;
  distance_meters: number | null;
  duration_seconds: number | null;
  rpe: number | null;
  custom_metric?: number | null;
}

interface Exercise {
  index: number;
  title: string;
  notes: string | null;
  sets: Set[];
  exercise_template_id?: string;
  supersets_id?: number | null;
}

interface Workout {
  id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  exercises: Exercise[];
  routine_id?: string;
}

export default function Home() {
  // Tab Management
  const [activeTab, setActiveTab] = useState<"api" | "csv">("api");
  
  // API Key State
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  
  // App States
  const [isLoading, setIsLoading] = useState(false);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [status, setStatus] = useState<{
    message: string;
    type: "success" | "error" | "info" | null;
  }>({ message: "", type: null });

  // UI Interactive States
  const [expandedWorkouts, setExpandedWorkouts] = useState<Record<string, boolean>>({});
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper: Add live feedback logs
  const addLog = (message: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${time}] ${message}`]);
  };

  const showStatus = (message: string, type: "success" | "error" | "info") => {
    setStatus({ message, type });
  };

  const clearStatus = () => {
    setStatus({ message: "", type: null });
  };

  // Toggle workout row expansion
  const toggleWorkout = (id: string) => {
    setExpandedWorkouts((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // API Integration: Fetch all workouts
  const handleFetchFromApi = async () => {
    if (!apiKey.trim()) {
      showStatus("Please enter your Hevy developer API Key.", "error");
      return;
    }

    setIsLoading(true);
    setWorkouts([]);
    setLogs([]);
    clearStatus();
    addLog("Starting workout fetch via Hevy API...");
    addLog("Sending request to local proxy API route...");

    try {
      const response = await fetch("/api/workouts", {
        method: "GET",
        headers: {
          "api-key": apiKey.trim(),
        },
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const fetchedWorkouts: Workout[] = data.workouts || [];
      
      if (fetchedWorkouts.length === 0) {
        addLog("Hevy API returned 0 workouts.");
        showStatus("No workouts found on your account.", "info");
      } else {
        setWorkouts(fetchedWorkouts);
        addLog(`Successfully retrieved ${fetchedWorkouts.length} workouts!`);
        showStatus(`Successfully fetched ${fetchedWorkouts.length} workouts.`, "success");
      }
    } catch (error: any) {
      console.error(error);
      addLog(`Error: ${error.message}`);
      showStatus(error.message || "Failed to retrieve workouts from Hevy API.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // CSV Integration: Parse CSV File
  const parseCsvFile = (file: File) => {
    setIsLoading(true);
    setWorkouts([]);
    setLogs([]);
    clearStatus();
    addLog(`Reading file: ${file.name} (${Math.round(file.size / 1024)} KB)...`);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const rows = results.data as any[];
          addLog(`Parsing ${rows.length} rows of set data...`);
          
          if (rows.length === 0) {
            throw new Error("The CSV file is empty.");
          }

          const parsedWorkouts = normalizeCsvData(rows);

          if (parsedWorkouts.length === 0) {
            throw new Error("No workouts could be parsed. Check that the CSV is an exported file from Hevy.");
          }

          setWorkouts(parsedWorkouts);
          addLog(`Successfully parsed ${parsedWorkouts.length} workouts!`);
          showStatus(`Imported ${parsedWorkouts.length} workouts from CSV.`, "success");
        } catch (error: any) {
          console.error(error);
          addLog(`Parsing error: ${error.message}`);
          showStatus(error.message || "Failed to parse CSV file.", "error");
        } finally {
          setIsLoading(false);
        }
      },
      error: (err) => {
        addLog(`PapaParse error: ${err.message}`);
        showStatus(`Error reading CSV: ${err.message}`, "error");
        setIsLoading(false);
      }
    });
  };

  // Normalize different CSV formats (Hevy App Export vs Strong Import compatible)
  const normalizeCsvData = (rows: any[]): Workout[] => {
    // Find key mappings dynamically (case-insensitive and trimmed)
    const findKey = (row: any, candidates: string[]): string | null => {
      const keys = Object.keys(row);
      for (const cand of candidates) {
        const matched = keys.find(k => k.toLowerCase().trim() === cand.toLowerCase());
        if (matched) return matched;
      }
      return null;
    };

    const sample = rows[0];
    const kDate = findKey(sample, ["date", "start_time", "start time", "start-time"]);
    const kWorkoutName = findKey(sample, ["workout name", "workout_name", "title", "workout-name"]);
    const kExerciseName = findKey(sample, ["exercise name", "exercise_title", "exercise_name", "exercise", "exercise-name"]);
    const kSetOrder = findKey(sample, ["set order", "set_index", "set_order", "set number", "set", "set-order"]);
    const kWeight = findKey(sample, ["weight", "weight_kg", "weight_lbs"]);
    const kReps = findKey(sample, ["reps", "repetitions", "rep count"]);
    const kRpe = findKey(sample, ["rpe", "rate of perceived exertion"]);
    const kDistance = findKey(sample, ["distance", "distance_meters", "distance_miles"]);
    const kSeconds = findKey(sample, ["seconds", "duration_seconds", "duration"]);
    const kNotes = findKey(sample, ["notes", "exercise_notes", "exercise notes", "comment"]);
    const kWorkoutNotes = findKey(sample, ["workout notes", "workout_notes", "description", "workout description"]);
    const kWorkoutDuration = findKey(sample, ["workout duration", "workout_duration", "duration-workout"]);

    if (!kDate || !kWorkoutName || !kExerciseName) {
      addLog(`Warning: Missing critical headers. Detected columns: ${Object.keys(sample).join(", ")}`);
      throw new Error("Could not find required columns (Date, Workout Title, Exercise Title) in CSV.");
    }

    addLog("Identified CSV column mapping successfully.");

    // Map unique workouts: date + name
    const workoutsMap: Record<string, {
      title: string;
      start_time: string;
      end_time: string;
      description: string;
      exercises: Record<string, {
        title: string;
        notes: string;
        sets: any[];
      }>;
    }> = {};

    rows.forEach((row, i) => {
      const rawDate = row[kDate!];
      if (!rawDate) return;

      // Parse date robustness
      let dateObj: Date;
      try {
        dateObj = new Date(rawDate);
        if (isNaN(dateObj.getTime())) {
          return; // Skip invalid dates
        }
      } catch {
        return;
      }

      const startTimeStr = dateObj.toISOString();
      const workoutName = row[kWorkoutName!] || "Workout";
      const workoutNotes = kWorkoutNotes ? row[kWorkoutNotes] : "";
      
      const workoutKey = `${startTimeStr}_${workoutName}`;

      if (!workoutsMap[workoutKey]) {
        // Calculate duration if available
        let durationSeconds = 0;
        const rawDur = kWorkoutDuration ? row[kWorkoutDuration] : "";
        
        if (rawDur) {
          if (rawDur.includes("h") || rawDur.includes("m")) {
            const hMatch = rawDur.match(/(\d+)\s*h/);
            const mMatch = rawDur.match(/(\d+)\s*m/);
            const h = hMatch ? parseInt(hMatch[1]) : 0;
            const m = mMatch ? parseInt(mMatch[1]) : 0;
            durationSeconds = (h * 3600) + (m * 60);
          } else {
            const num = parseFloat(rawDur);
            if (!isNaN(num)) {
              durationSeconds = num > 500 ? num : num * 60; // if it is a large number assume seconds, else minutes
            }
          }
        }

        const endTimeObj = new Date(dateObj.getTime() + (durationSeconds * 1000));

        workoutsMap[workoutKey] = {
          title: workoutName,
          start_time: startTimeStr,
          end_time: endTimeObj.toISOString(),
          description: workoutNotes || "",
          exercises: {}
        };
      }

      const exerciseName = row[kExerciseName!];
      if (!exerciseName) return;

      if (!workoutsMap[workoutKey].exercises[exerciseName]) {
        workoutsMap[workoutKey].exercises[exerciseName] = {
          title: exerciseName,
          notes: kNotes ? row[kNotes] : "",
          sets: []
        };
      }

      const rawSetOrder = kSetOrder ? row[kSetOrder] : "0";
      const setIdx = parseInt(rawSetOrder) - 1 >= 0 ? parseInt(rawSetOrder) - 1 : 0;

      const rawWeight = kWeight ? row[kWeight] : "";
      const weight = rawWeight ? parseFloat(rawWeight) : null;

      const rawReps = kReps ? row[kReps] : "";
      const reps = rawReps ? parseInt(rawReps) : null;

      const rawRpe = kRpe ? row[kRpe] : "";
      const rpe = rawRpe ? parseFloat(rawRpe) : null;

      const rawDistance = kDistance ? row[kDistance] : "";
      const distance = rawDistance ? parseFloat(rawDistance) : null;

      const rawSeconds = kSeconds ? row[kSeconds] : "";
      const seconds = rawSeconds ? parseInt(rawSeconds) : null;

      const setType = row["set_type"] || row["set-type"] || row["Type"] || "normal";

      workoutsMap[workoutKey].exercises[exerciseName].sets.push({
        index: setIdx,
        type: setType.toString().toLowerCase().trim(),
        weight_kg: weight,
        reps: reps,
        distance_meters: distance,
        duration_seconds: seconds,
        rpe: rpe
      });
    });

    // Map workoutsMap back to Workout[] array
    const sortedWorkouts = Object.values(workoutsMap).map((w, wIdx) => {
      const exercisesList = Object.values(w.exercises).map((ex, exIdx) => {
        ex.sets.sort((a, b) => a.index - b.index);
        
        return {
          index: exIdx,
          title: ex.title,
          notes: ex.notes || null,
          sets: ex.sets
        };
      });

      return {
        id: `csv_workout_${wIdx}`,
        title: w.title,
        description: w.description || null,
        start_time: w.start_time,
        end_time: w.end_time,
        exercises: exercisesList
      };
    });

    // Sort chronologically (newest first)
    return sortedWorkouts.sort((a, b) => {
      return new Date(b.start_time).getTime() - new Date(a.start_time).getTime();
    });
  };

  // Drag & Drop Upload Zone Handlers
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith(".csv")) {
        parseCsvFile(file);
      } else {
        showStatus("Please upload a valid CSV file.", "error");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      parseCsvFile(e.target.files[0]);
    }
  };

  // Excel File Generator using xlsx (SheetJS)
  const handleExportExcel = () => {
    if (workouts.length === 0) return;

    addLog("Constructing Excel sheets...");
    
    // 1. Create Workout Summary sheet
    const summaryData = workouts.map((w) => {
      const durationMs = new Date(w.end_time).getTime() - new Date(w.start_time).getTime();
      const durationMin = durationMs > 0 ? Math.round(durationMs / 60000) : 0;

      let totalVolume = 0;
      let maxWeight = 0;
      let totalSets = 0;
      let totalReps = 0;

      w.exercises.forEach((ex) => {
        ex.sets.forEach((set) => {
          totalSets++;
          if (set.reps) totalReps += set.reps;
          if (set.weight_kg && set.reps) {
            totalVolume += set.weight_kg * set.reps;
          }
          if (set.weight_kg && set.weight_kg > maxWeight) {
            maxWeight = set.weight_kg;
          }
        });
      });

      const workoutDate = new Date(w.start_time);

      return {
        "Date": workoutDate.toLocaleDateString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit' }),
        "Start Time": workoutDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
        "Workout Title": w.title,
        "Description/Notes": w.description || "",
        "Duration (minutes)": durationMin,
        "Total Volume (kg)": Math.round(totalVolume * 100) / 100,
        "Max Weight (kg)": maxWeight,
        "Total Sets": totalSets,
        "Total Reps": totalReps
      };
    });

    // 2. Create Detailed Sets sheet
    const detailsData: any[] = [];
    workouts.forEach((w) => {
      const workoutDate = new Date(w.start_time);
      const dateStr = workoutDate.toLocaleDateString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit' });
      
      w.exercises.forEach((ex) => {
        ex.sets.forEach((set) => {
          detailsData.push({
            "Workout Date": dateStr,
            "Workout Title": w.title,
            "Exercise Name": ex.title,
            "Set Number": set.index + 1,
            "Set Type": set.type,
            "Weight (kg)": set.weight_kg || "",
            "Reps": set.reps || "",
            "Volume (kg)": (set.weight_kg && set.reps) ? Math.round(set.weight_kg * set.reps * 100) / 100 : 0,
            "RPE": set.rpe || "",
            "Distance (m)": set.distance_meters || "",
            "Duration (s)": set.duration_seconds || "",
            "Set Notes": ex.notes || ""
          });
        });
      });
    });

    // 3. Build Workbook
    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    const wsDetails = XLSX.utils.json_to_sheet(detailsData);

    // Auto-fit Columns width helper
    const fitToColumn = (data: any[]) => {
      if (data.length === 0) return [];
      const keys = Object.keys(data[0]);
      return keys.map((key) => {
        let maxLen = key.length;
        data.forEach((row) => {
          const val = row[key];
          if (val !== null && val !== undefined) {
            const len = val.toString().length;
            if (len > maxLen) maxLen = len;
          }
        });
        return { wch: maxLen + 3 }; // Add small cell padding
      });
    };

    wsSummary["!cols"] = fitToColumn(summaryData);
    wsDetails["!cols"] = fitToColumn(detailsData);

    XLSX.utils.book_append_sheet(wb, wsSummary, "Workouts Summary");
    XLSX.utils.book_append_sheet(wb, wsDetails, "Workout Details (Sets)");

    // Write file to download
    const filename = `Hevy_Workout_Export_${new Date().toISOString().split("T")[0]}.xlsx`;
    addLog(`Downloading Excel file: ${filename}`);
    XLSX.writeFile(wb, filename);
    showStatus("Excel file exported successfully!", "success");
  };

  // High level Stats calculations
  const getStats = () => {
    let totalVolume = 0;
    let maxWeight = 0;
    let totalMs = 0;

    workouts.forEach((w) => {
      const durationMs = new Date(w.end_time).getTime() - new Date(w.start_time).getTime();
      if (durationMs > 0) totalMs += durationMs;

      w.exercises.forEach((ex) => {
        ex.sets.forEach((set) => {
          if (set.weight_kg && set.reps) {
            totalVolume += set.weight_kg * set.reps;
          }
          if (set.weight_kg && set.weight_kg > maxWeight) {
            maxWeight = set.weight_kg;
          }
        });
      });
    });

    const totalHours = totalMs > 0 ? (totalMs / (1000 * 60 * 60)).toFixed(1) : "0";
    const volumeStr = totalVolume > 1000 
      ? `${(totalVolume / 1000).toFixed(1)}k` 
      : Math.round(totalVolume).toString();

    return {
      count: workouts.length,
      volume: volumeStr,
      duration: totalHours,
      max: maxWeight
    };
  };

  const stats = getStats();

  return (
    <div className="app-container animate-fade-in">
      {/* Header */}
      <header className="header">
        <h1>Hevy Exporter</h1>
        <p>Convert and download your workout history into a beautifully structured Excel file.</p>
      </header>

      <div className="dashboard-grid">
        {/* Left Column: Input Panel */}
        <div className="card">
          <h2 className="card-title">
            <Activity size={20} />
            Import Workouts
          </h2>

          {/* Source Tabs */}
          <div className="tabs-nav">
            <button
              className={`tab-btn ${activeTab === "api" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("api");
                clearStatus();
              }}
            >
              <Lock size={15} />
              Hevy API (Pro)
            </button>
            <button
              className={`tab-btn ${activeTab === "csv" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("csv");
                clearStatus();
              }}
            >
              <Upload size={15} />
              CSV Upload (Free)
            </button>
          </div>

          {/* Status Alert Box */}
          {status.type && (
            <div className={`status-box status-${status.type}`}>
              {status.type === "error" && <AlertTriangle size={18} />}
              {status.type === "success" && <CheckCircle size={18} />}
              <div>{status.message}</div>
            </div>
          )}

          {/* API Tab Content */}
          {activeTab === "api" && (
            <div className="tab-content">
              <div className="form-group">
                <label className="form-label" htmlFor="api-key-input">
                  Hevy API Key
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    id="api-key-input"
                    type={showApiKey ? "text" : "password"}
                    className="form-input"
                    placeholder="Enter your UUID Hevy key..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    disabled={isLoading}
                    style={{ paddingRight: "2.75rem" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    style={{
                      position: "absolute",
                      right: "0.875rem",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "var(--text-secondary)",
                      cursor: "pointer",
                    }}
                  >
                    {showApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="form-help">
                  You can generate your personal API Key in the developer settings on Hevy Web App:{" "}
                  <a
                    href="https://hevy.com/settings?developer"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    hevy.com/settings?developer <ExternalLink size={10} style={{ display: "inline" }} />
                  </a>. Requires Hevy Pro subscription.
                </p>
              </div>

              <button
                className="btn btn-primary"
                onClick={handleFetchFromApi}
                disabled={isLoading}
              >
                <Sparkles size={18} />
                {isLoading ? "Fetching Workouts..." : "Connect & Fetch Workouts"}
              </button>
            </div>
          )}

          {/* CSV Tab Content */}
          {activeTab === "csv" && (
            <div className="tab-content">
              <div
                className={`upload-zone ${isDragging ? "dragging" : ""}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="upload-icon">
                  <Upload size={24} />
                </div>
                <span className="upload-text-main">
                  Drag and drop your Hevy CSV here
                </span>
                <span className="upload-text-sub">
                  or click to browse local files
                </span>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".csv"
                  style={{ display: "none" }}
                />
              </div>

              <div className="instruction-box">
                <span className="instruction-title">
                  <Dumbbell size={14} />
                  How to get your CSV file:
                </span>
                <ol className="instruction-list">
                  <li>Open the <strong>Hevy app</strong> on your phone.</li>
                  <li>Navigate to your <strong>Profile</strong> tab.</li>
                  <li>Tap the <strong>Settings</strong> cog in the top-right.</li>
                  <li>Select <strong>Export & Import Data</strong>.</li>
                  <li>Tap <strong>Export Data</strong> and select <strong>Export Workouts</strong>.</li>
                  <li>Transfer the downloaded CSV to your computer and upload it here.</li>
                </ol>
              </div>
            </div>
          )}

          {/* Loading Indicator & Console Logs */}
          {(isLoading || logs.length > 0) && (
            <div style={{ marginTop: "2rem" }}>
              <span className="form-label">Process Terminal Console Logs</span>
              <div className="logs-container">
                {logs.map((log, index) => (
                  <div key={index} className="log-entry">
                    <span className="log-entry-time">&gt;</span> {log}
                  </div>
                ))}
              </div>
              {isLoading && (
                <div className="progress-container">
                  <div className="progress-bar" style={{ width: "65%", animation: "pulse 1.5s infinite" }}></div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Preview and Export Panel */}
        <div className="card" style={{ display: "flex", flexDirection: "column", minHeight: "500px" }}>
          {workouts.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", height: "100%", flex: 1 }}>
              {/* Stats Ribbon */}
              <div className="stats-container animate-fade-in">
                <div className="stat-card">
                  <span className="stat-label">Total Workouts</span>
                  <span className="stat-value">{stats.count}</span>
                  <div className="stat-icon"><Calendar size={20} /></div>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Active Hours</span>
                  <span className="stat-value">{stats.duration}h</span>
                  <div className="stat-icon"><Clock size={20} /></div>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Total Volume</span>
                  <span className="stat-value">{stats.volume} kg</span>
                  <div className="stat-icon"><Weight size={20} /></div>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Max Weight</span>
                  <span className="stat-value">{stats.max} kg</span>
                  <div className="stat-icon"><Dumbbell size={20} /></div>
                </div>
              </div>

              {/* Workout List Section */}
              <div style={{ flex: 1, marginBottom: "1.5rem" }}>
                <h3 className="form-label" style={{ marginBottom: "1rem" }}>
                  Workouts History Preview ({workouts.length} Loaded)
                </h3>
                <div className="workout-list">
                  {workouts.map((workout) => {
                    const durationMs = new Date(workout.end_time).getTime() - new Date(workout.start_time).getTime();
                    const durationMin = durationMs > 0 ? Math.round(durationMs / 60000) : 0;
                    
                    let workoutVolume = 0;
                    workout.exercises.forEach(ex => {
                      ex.sets.forEach(set => {
                        if (set.weight_kg && set.reps) workoutVolume += set.weight_kg * set.reps;
                      });
                    });

                    const isExpanded = !!expandedWorkouts[workout.id];

                    return (
                      <div key={workout.id} className="workout-item">
                        <div className="workout-summary" onClick={() => toggleWorkout(workout.id)}>
                          <div className="workout-info">
                            <span className="workout-title-text">{workout.title}</span>
                            <div className="workout-meta">
                              <span>
                                <Calendar size={12} />
                                {new Date(workout.start_time).toLocaleDateString()}
                              </span>
                              <span>
                                <Clock size={12} />
                                {durationMin} min
                              </span>
                              <span>
                                <Dumbbell size={12} />
                                {workout.exercises.length} exercises
                              </span>
                            </div>
                          </div>
                          <div className="workout-summary-right" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                            <div className="workout-badges">
                              <span className="badge badge-volume">{Math.round(workoutVolume)} kg</span>
                            </div>
                            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </div>
                        </div>

                        {/* Workout Granular Details (Exercises & Sets) */}
                        {isExpanded && (
                          <div className="workout-detail">
                            {workout.exercises.length === 0 ? (
                              <div style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontStyle: "italic" }}>
                                No exercise details logged for this workout.
                              </div>
                            ) : (
                              workout.exercises.map((ex, exIdx) => (
                                <div key={exIdx} className="exercise-group">
                                  <span className="exercise-title-text">
                                    <Activity size={12} />
                                    {ex.title}
                                    {ex.notes && (
                                      <span style={{ fontSize: "0.75rem", fontWeight: "normal", color: "var(--text-muted)", marginLeft: "0.5rem" }}>
                                        ({ex.notes})
                                      </span>
                                    )}
                                  </span>
                                  <table className="sets-table">
                                    <thead>
                                      <tr>
                                        <th style={{ width: "40px" }}>Set</th>
                                        <th>Type</th>
                                        <th>Weight (kg)</th>
                                        <th>Reps</th>
                                        <th>RPE</th>
                                        <th>Distance / Time</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {ex.sets.map((set, sIdx) => (
                                        <tr key={sIdx}>
                                          <td>{sIdx + 1}</td>
                                          <td style={{ textTransform: "capitalize" }}>{set.type}</td>
                                          <td>{set.weight_kg !== null ? `${set.weight_kg} kg` : "-"}</td>
                                          <td>{set.reps !== null ? set.reps : "-"}</td>
                                          <td>{set.rpe !== null ? set.rpe : "-"}</td>
                                          <td>
                                            {set.distance_meters !== null && `${set.distance_meters}m`}
                                            {set.distance_meters !== null && set.duration_seconds !== null && " / "}
                                            {set.duration_seconds !== null && `${set.duration_seconds}s`}
                                            {set.distance_meters === null && set.duration_seconds === null && "-"}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Excel Download Panel */}
              <div className="export-panel" style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1.5rem" }}>
                <button
                  className="btn btn-primary"
                  onClick={handleExportExcel}
                  style={{ background: "var(--gradient-teal)", boxShadow: "0 4px 14px rgba(16, 185, 129, 0.3)" }}
                >
                  <FileSpreadsheet size={20} />
                  Export to Excel (.xlsx)
                </button>
              </div>
            </div>
          ) : (
            /* Welcome / Empty State */
            <div className="empty-state" style={{ flex: 1 }}>
              <FileSpreadsheet size={48} />
              <h3>No Workout Data Loaded</h3>
              <p style={{ maxWidth: "340px", fontSize: "0.9rem", lineHeight: "1.5" }}>
                Load workouts using your Hevy API Key on the left panel, or drop a CSV export file to preview and convert your data.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
