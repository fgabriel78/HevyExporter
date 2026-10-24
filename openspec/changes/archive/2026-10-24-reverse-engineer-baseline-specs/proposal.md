# Proposal: Reverse-Engineer Baseline Specifications

## Why

The Hevy Exporter project was built without formal OpenSpec specifications. Reverse-engineering the existing implementation establishes durable, documented baseline capabilities to guide future features, testing, and maintenance.

## What Changes

Document the existing behaviors and requirements across the codebase into OpenSpec baseline capability specifications without modifying any source code:
- Document the Hevy API integration proxy and pagination flow.
- Document the flexible client-side CSV parsing and normalization engine.
- Document the workout analytics dashboard and interactive preview interface.
- Document the multi-sheet Excel export generator and formatting logic.

## Capabilities

### New Capabilities
- `hevy-api-integration`: Local proxy route handling developer API authentication, pagination calculation, parallel retrieval, and chronological sorting.
- `csv-workout-parser`: Client-side CSV parser supporting flexible header matching, workout/exercise grouping, and metric normalization.
- `workout-dashboard`: High-level fitness metrics calculation, live console logs, and collapsible workout inspection interface.
- `excel-export`: Multi-sheet Excel workbook builder (`Workouts Summary` and `Workout Details`) with dynamic column auto-fitting and browser download trigger.

### Modified Capabilities
None.

## Impact

- Existing code and endpoints remain unchanged.
- Establishes formal baseline specifications in OpenSpec for `HevyExporter`.
