## ADDED Requirements

### Requirement: Authenticated enrolled students dashboard
The system SHALL display a main dashboard to authenticated users listing all enrolled students, their confirmation number, academic load (UC), and enrolled subjects.

#### Scenario: Viewing enrolled students after login
- **WHEN** an authenticated user accesses the main dashboard
- **THEN** the system SHALL fetch and display summary metrics (total enrolled students, total seats occupied) and the list of enrollments

#### Scenario: Filtering enrolled students by subject or search query
- **WHEN** an authenticated user filters by student name, ID (cédula), or subject code
- **THEN** the dashboard SHALL filter the displayed enrollments in real time

#### Scenario: Unauthenticated access to enrollment list blocked
- **WHEN** an unauthenticated client requests the full enrollment list endpoint
- **THEN** the API SHALL respond with HTTP 401 Unauthorized
