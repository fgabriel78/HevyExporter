# Spec Delta: workout-dashboard

## Purpose

Provides a responsive web interface to select workout data sources, preview aggregate workout statistics, inspect workout details, and monitor operation progress via live logs.

## ADDED Requirements

### Requirement: Aggregate Metrics Display
The system SHALL compute and display overall metrics across loaded workouts, including total workout count, active hours, total weight volume lifted, and maximum single-set weight.

#### Scenario: Aggregate summary calculation
- **WHEN** one or more workouts are loaded into state
- **THEN** the dashboard displays total count, total duration in hours, cumulative volume in kg, and heaviest weight lifted

### Requirement: Collapsible Workout Inspection
The interface SHALL render an interactive list of loaded workouts, allowing users to expand any workout to inspect exercises, notes, and a granular table of sets.

#### Scenario: Expanding workout details
- **WHEN** a user clicks on a workout summary card
- **THEN** the card expands to show the constituent exercises, set types, weights, reps, RPE, and distance or duration values

### Requirement: Real-Time Process Feedback
The interface SHALL display timestamped progress logs and status banners during API requests or CSV parsing operations.

#### Scenario: Operation logging
- **WHEN** an import or parsing task starts, progresses, or encounters an error
- **THEN** an entry is appended to the terminal console panel and an alert banner displays the outcome
