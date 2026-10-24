# Spec Delta: csv-workout-parser

## Purpose

Parses and normalizes Hevy workout CSV export files entirely in the client browser, mapping heterogeneous column headers and grouping set records into workouts and exercises.

## ADDED Requirements

### Requirement: Flexible Header Mapping
The parser SHALL match required and optional workout columns using case-insensitive and whitespace-trimmed alias lookups for date, workout title, exercise name, set order, weight, reps, RPE, distance, duration, and notes.

#### Scenario: Header aliases recognized
- **WHEN** a CSV file with non-standard capitalization or alias column headers is parsed
- **THEN** required columns for date, workout name, and exercise title are correctly identified

#### Scenario: Missing critical columns
- **WHEN** an uploaded CSV lacks one or more required columns (date, workout title, exercise title)
- **THEN** parsing fails with an informative error message

### Requirement: Workout and Exercise Grouping
The parser SHALL group individual set rows into discrete workouts based on unique start time and workout title combinations, and nest sets under their corresponding exercise title ordered by set index.

#### Scenario: Multi-set grouping
- **WHEN** multiple rows share the same start time, workout title, and exercise name
- **THEN** rows are aggregated into a single workout containing an exercise with ordered sets

### Requirement: Workout Duration and Metric Normalization
The parser SHALL parse workout duration strings containing hour and minute notations (e.g. "1h 15m") or numeric timestamps, and compute workout end times.

#### Scenario: Human-readable duration parsed
- **WHEN** a workout row contains a duration string with hour and minute units
- **THEN** duration is converted into seconds and used to compute the workout end time
