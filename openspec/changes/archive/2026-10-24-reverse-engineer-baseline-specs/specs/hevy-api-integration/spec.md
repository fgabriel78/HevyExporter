# Spec Delta: hevy-api-integration

## Purpose

Provides a secure local API proxy endpoint to retrieve a user's complete Hevy workout history with automatic multi-page pagination and chronological sorting.

## ADDED Requirements

### Requirement: Authentication Header Validation
The proxy endpoint SHALL require an `api-key` header on incoming requests, returning an HTTP 400 Bad Request error if missing, and an HTTP 401 Unauthorized if the upstream service rejects the credential.

#### Scenario: Missing API key header
- **WHEN** client sends a GET request to `/api/workouts` without an `api-key` header
- **THEN** server returns HTTP status 400 with an error indicating the key is missing

#### Scenario: Rejected API key
- **WHEN** client sends a GET request to `/api/workouts` with an invalid `api-key` header
- **THEN** server returns HTTP status 401 indicating the key is invalid

### Requirement: Automatic Multi-Page Pagination
The endpoint SHALL inspect the first page response to determine total pages, and concurrently fetch all remaining pages in parallel.

#### Scenario: Multi-page retrieval
- **WHEN** the first page response indicates `page_count` is greater than 1
- **THEN** all subsequent pages are requested in parallel and aggregated into a single list

### Requirement: Chronological Sorting
The endpoint SHALL sort the combined workouts array in descending chronological order according to each workout's start time.

#### Scenario: Newest workouts first
- **WHEN** multiple workouts are aggregated across pages
- **THEN** the returned workouts array is ordered from most recent to oldest
