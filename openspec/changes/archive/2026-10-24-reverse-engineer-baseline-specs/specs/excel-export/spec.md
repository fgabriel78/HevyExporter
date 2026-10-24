# Spec Delta: excel-export

## Purpose

Generates a structured, multi-sheet Microsoft Excel spreadsheet from loaded workout data and triggers an automated file download in the browser.

## ADDED Requirements

### Requirement: Multi-Sheet Workbook Generation
The export engine SHALL create an Excel workbook containing two distinct sheets: "Workouts Summary" for high-level workout session metrics and "Workout Details (Sets)" for set-by-set entries.

#### Scenario: Worksheets created
- **WHEN** user initiates the Excel export action
- **THEN** the generated workbook includes both "Workouts Summary" and "Workout Details (Sets)" sheets

### Requirement: Dynamic Column Width Auto-Fitting
The export engine SHALL compute column widths based on maximum cell content length plus cell padding to ensure legible presentation without clipped text.

#### Scenario: Column widths calculated
- **WHEN** worksheets are populated with workout data
- **THEN** column width properties (`!cols`) are calculated from cell content lengths to prevent truncation

### Requirement: Timestamped Export Filename
The export engine SHALL trigger a browser download of the workbook with a filename formatted as `Hevy_Workout_Export_YYYY-MM-DD.xlsx` reflecting the export date.

#### Scenario: File download initiated
- **WHEN** export generation completes
- **THEN** a download is triggered with the current date in the filename
