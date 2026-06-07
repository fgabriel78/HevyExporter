const fs = require('fs');
const path = require('path');
const Papa = require('papaparse');

// 1. Read mock CSV
const csvPath = path.join(__dirname, 'sample_hevy.csv');
const csvContent = fs.readFileSync(csvPath, 'utf8');

// 2. Parse using PapaParse
const results = Papa.parse(csvContent, {
  header: true,
  skipEmptyLines: true,
});

const rows = results.data;
console.log(`Loaded ${rows.length} rows from CSV.`);

// 3. Normalizer Logic (copied from page.tsx)
const normalizeCsvData = (rows) => {
  const findKey = (row, candidates) => {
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

  const workoutsMap = {};

  rows.forEach((row, i) => {
    const rawDate = row[kDate];
    if (!rawDate) return;

    let dateObj;
    try {
      dateObj = new Date(rawDate);
      if (isNaN(dateObj.getTime())) return;
    } catch {
      return;
    }

    const startTimeStr = dateObj.toISOString();
    const workoutName = row[kWorkoutName] || "Workout";
    const workoutNotes = kWorkoutNotes ? row[kWorkoutNotes] : "";
    
    const workoutKey = `${startTimeStr}_${workoutName}`;

    if (!workoutsMap[workoutKey]) {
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
            durationSeconds = num > 500 ? num : num * 60;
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

    const exerciseName = row[kExerciseName];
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

  return Object.values(workoutsMap).map((w, wIdx) => {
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
};

// 4. Run normalizer
const parsedWorkouts = normalizeCsvData(rows);
console.log(`Parsed ${parsedWorkouts.length} unique workouts.`);

// 5. Verification asserts
if (parsedWorkouts.length !== 2) {
  console.error("FAIL: Expected 2 workouts, got", parsedWorkouts.length);
  process.exit(1);
}

const legDay = parsedWorkouts.find(w => w.title === "Leg Day 🔥");
const upperBody = parsedWorkouts.find(w => w.title === "Upper Body Pump");

if (!legDay || legDay.exercises.length !== 2) {
  console.error("FAIL: Leg Day exercises parsed incorrectly:", legDay ? legDay.exercises.length : "null");
  process.exit(1);
}

const squat = legDay.exercises.find(e => e.title === "Squat (Barbell)");
if (!squat || squat.sets.length !== 3) {
  console.error("FAIL: Squat sets parsed incorrectly:", squat ? squat.sets.length : "null");
  process.exit(1);
}

if (squat.sets[2].weight_kg !== 100 || squat.sets[2].reps !== 4 || squat.sets[2].rpe !== 9) {
  console.error("FAIL: Squat set 3 details mismatch:", squat.sets[2]);
  process.exit(1);
}

if (!upperBody || upperBody.exercises.length !== 2) {
  console.error("FAIL: Upper Body exercises parsed incorrectly:", upperBody ? upperBody.exercises.length : "null");
  process.exit(1);
}

console.log("SUCCESS: Parser verification passed perfectly! All assertions succeeded.");
process.exit(0);
